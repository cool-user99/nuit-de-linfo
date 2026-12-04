import json
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from .ai_engine import (
    answer_assistant_chat,
    compute_sklearn_recommendations,
    forge_card_with_openai_or_local,
    update_mastery_bkt,
)
from .auth import (
    create_access_token,
    get_current_user,
    get_optional_user,
    hash_password,
    verify_password,
)
from .config import settings
from .database import Base, engine, get_db, is_sqlite
from .models import CustomGeneratedCard, GameEventLog, PlayerPackState, User
from .rate_limit import RateLimiter, rate_limit_dependency
from .schemas import (
    BluffResolveRequest,
    ChatRequest,
    DealRequest,
    EventLogRequest,
    ForgeCardRequest,
    LoginRequest,
    ProfileSyncRequest,
    RegisterRequest,
    TokenResponse,
    UserPublic,
)

# Plafonds anti-triche pour la synchronisation de profil (PUT /api/profile/{pack_id}) :
# sans ces garde-fous, un client malveillant pourrait envoyer n'importe quelle valeur de
# jetons/XP et fausser le classement (/api/leaderboard).
MAX_TOKENS_DELTA_PER_SYNC = 500  # jetons gagnés OU misés autorisés en une seule synchronisation
MAX_XP_DELTA_PER_SYNC = 1000  # XP gagnée autorisée en une seule synchronisation

# Valeurs de départ du jeu (doivent rester alignées avec les defaults de PlayerPackState
# et l'état initial du frontend dans adaptiveEngine.ts) : servent de référence pour la
# toute première synchronisation d'un joueur, quand aucun état n'existe encore en base.
INITIAL_TOKENS = 120
INITIAL_TOTAL_EARNED = 120
INITIAL_TOTAL_STAKED = 0
INITIAL_XP = 0

# Doit rester aligné avec le calcul de niveau du frontend (CasinoDeckHub.tsx) :
# `Math.max(1, Math.floor(xp / 2000) + 1)`. Le niveau n'est jamais pris depuis le client.
XP_PER_LEVEL = 2000


def _level_from_xp(xp: int) -> int:
    return max(1, xp // XP_PER_LEVEL + 1)


Base.metadata.create_all(bind=engine)


def _ensure_sqlite_migrations():
    if not is_sqlite:
        return
    with engine.begin() as conn:
        cols = {
            row[1]
            for row in conn.execute(text("PRAGMA table_info(player_pack_states)")).fetchall()
        }
        if "xp" not in cols:
            conn.execute(text("ALTER TABLE player_pack_states ADD COLUMN xp INTEGER DEFAULT 0 NOT NULL"))
        if "level" not in cols:
            conn.execute(text("ALTER TABLE player_pack_states ADD COLUMN level INTEGER DEFAULT 1 NOT NULL"))


_ensure_sqlite_migrations()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="API FastAPI + Scikit-learn + OpenAI/LLM + PostgreSQL/SQLite + JWT/Keycloak pour le TCG Casino All-In UX.",
)

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Limite de base pour les 3 endpoints IA, et limite plus stricte pour ceux qui déclenchent
# réellement un appel LLM (clé OpenAI du serveur ou fournie par le client) : voir rate_limit.py.
_ai_base_limiter = RateLimiter(settings.ai_rate_limit_per_minute, window_seconds=60)
_ai_llm_limiter = RateLimiter(settings.ai_llm_rate_limit_per_minute, window_seconds=60)
_ai_base_rate_limit = Depends(rate_limit_dependency(_ai_base_limiter))


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "backend": "FastAPI",
        "database_dialect": "sqlite" if is_sqlite else "postgresql",
        "ai_engine": "Python + Scikit-learn + OpenAI/LLM",
        "auth": ["JWT", "Keycloak OIDC (optionnel)"],
        "keycloak_configured": bool(settings.keycloak_issuer_url),
        "openai_server_key_configured": bool(settings.openai_api_key),
    }


@app.get("/api/auth/keycloak-config")
def keycloak_config():
    return {
        "enabled": bool(settings.keycloak_issuer_url),
        "issuer_url": settings.keycloak_issuer_url,
        "client_id": settings.keycloak_client_id,
    }


@app.post("/api/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    existing = (
        db.query(User)
        .filter((User.username == req.username) | (User.email == req.email))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce nom d'utilisateur ou cet email existe déjà.",
        )

    user = User(
        username=req.username.strip(),
        email=req.email.strip().lower(),
        hashed_password=hash_password(req.password),
        auth_provider="jwt",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        auth_provider=user.auth_provider,
        username=user.username,
        email=user.email,
        avatar_id=user.avatar_id,
    )


@app.post("/api/auth/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == req.username.strip()).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Identifiants invalides.",
        )

    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        auth_provider=user.auth_provider,
        username=user.username,
        email=user.email,
        avatar_id=user.avatar_id,
    )


@app.get("/api/auth/me", response_model=UserPublic)
def me(user: User = Depends(get_current_user)):
    return UserPublic(
        id=user.id,
        username=user.username,
        email=user.email,
        auth_provider=user.auth_provider,
        avatar_id=user.avatar_id,
    )


@app.get("/api/profile/{pack_id}")
def get_profile(
    pack_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    state = (
        db.query(PlayerPackState)
        .filter(PlayerPackState.user_id == user.id, PlayerPackState.pack_id == pack_id)
        .first()
    )
    if not state:
        return {"exists": False, "pack_id": pack_id}

    return {
        "exists": True,
        "pack_id": state.pack_id,
        "tokens": state.tokens,
        "xp": state.xp,
        "level": state.level,
        "total_earned": state.total_earned,
        "total_staked": state.total_staked,
        "pity_counter": state.pity_counter,
        "draw_count": state.draw_count,
        "preferred_level": state.preferred_level,
        "avatar_id": user.avatar_id,
        "mastery": json.loads(state.mastery_json),
        "flipped_card_ids": json.loads(state.flipped_ids_json),
        "collected_card_ids": json.loads(state.collected_ids_json),
        "claimed_synergies": json.loads(state.claimed_synergies_json),
    }


@app.put("/api/profile/{pack_id}")
def sync_profile(
    pack_id: str,
    req: ProfileSyncRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    state = (
        db.query(PlayerPackState)
        .filter(PlayerPackState.user_id == user.id, PlayerPackState.pack_id == pack_id)
        .first()
    )
    is_new_state = state is None

    # Référence de départ : l'état déjà en base, ou les valeurs initiales du jeu si le
    # joueur n'a encore jamais synchronisé ce pack. On ne fait jamais confiance aux champs
    # tokens/xp/level envoyés par le client sans les comparer à cette référence.
    baseline_tokens = state.tokens if state else INITIAL_TOKENS
    baseline_xp = state.xp if state else INITIAL_XP
    baseline_total_earned = state.total_earned if state else INITIAL_TOTAL_EARNED
    baseline_total_staked = state.total_staked if state else INITIAL_TOTAL_STAKED

    delta_earned = req.total_earned - baseline_total_earned
    delta_staked = req.total_staked - baseline_total_staked
    delta_xp = req.xp - baseline_xp

    if delta_earned < 0 or delta_staked < 0 or delta_xp < 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Progression invalide : les jetons gagnés, les jetons misés et l'XP sont "
                "cumulatifs et ne peuvent pas régresser entre deux synchronisations."
            ),
        )

    if delta_earned > MAX_TOKENS_DELTA_PER_SYNC or delta_staked > MAX_TOKENS_DELTA_PER_SYNC:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Progression de jetons incohérente : plus de {MAX_TOKENS_DELTA_PER_SYNC} "
                "jetons gagnés ou misés en une seule synchronisation."
            ),
        )

    if delta_xp > MAX_XP_DELTA_PER_SYNC:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Progression d'XP incohérente : plus de {MAX_XP_DELTA_PER_SYNC} XP gagnée "
                "en une seule synchronisation."
            ),
        )

    expected_tokens = baseline_tokens + delta_earned - delta_staked
    if req.tokens != expected_tokens:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Solde de jetons incohérent avec l'historique des gains et des mises "
                "envoyé par le client."
            ),
        )

    if is_new_state:
        state = PlayerPackState(user_id=user.id, pack_id=pack_id)
        db.add(state)

    user.avatar_id = req.avatar_id
    state.tokens = req.tokens
    state.xp = req.xp
    state.level = _level_from_xp(req.xp)
    state.total_earned = req.total_earned
    state.total_staked = req.total_staked
    state.pity_counter = req.pity_counter
    state.draw_count = req.draw_count
    state.preferred_level = req.preferred_level
    state.mastery_json = json.dumps(req.mastery)
    state.flipped_ids_json = json.dumps(req.flipped_card_ids)
    state.collected_ids_json = json.dumps(req.collected_card_ids)
    state.claimed_synergies_json = json.dumps(req.claimed_synergies)
    db.commit()
    return {"saved": True, "pack_id": pack_id}


@app.post("/api/ai/deal", dependencies=[_ai_base_rate_limit])
def ai_deal(req: DealRequest):
    return compute_sklearn_recommendations(req)


@app.post("/api/ai/bluff")
def ai_bluff(req: BluffResolveRequest):
    is_true = bool(req.card.bluff.get("isTrue", True))
    is_correct = req.guessed_true == is_true
    rarity_mult = {"commune": 1.6, "rare": 2.0, "epique": 2.4, "legendaire": 3.0}.get(
        req.card.rarity, 1.8
    )
    reward_tokens = round(req.stake * rarity_mult) if is_correct else 0
    net_delta = (reward_tokens - req.stake) if is_correct else -req.stake
    next_mastery = update_mastery_bkt(req.current_mastery, is_correct)

    return {
        "is_correct": is_correct,
        "reward_tokens": reward_tokens,
        "net_delta": net_delta,
        "multiplier": rarity_mult,
        "next_mastery": next_mastery,
        "explanation": req.card.bluff.get("explanation", ""),
    }


@app.post("/api/ai/forge-card", dependencies=[_ai_base_rate_limit])
def ai_forge_card(
    req: ForgeCardRequest,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    # forge-card appelle réellement un LLM dès qu'une clé OpenAI est disponible (serveur ou
    # fournie par le client) : on applique alors une limite bien plus stricte que la limite
    # de base, pour éviter d'en faire un relais LLM gratuit.
    if (req.openai_api_key or settings.openai_api_key or "").strip():
        _ai_llm_limiter.check(request)

    card_dict, source = forge_card_with_openai_or_local(
        pack_name=req.pack_name,
        pack_description=req.pack_description,
        cards=req.cards,
        mastery=req.mastery,
        openai_api_key=req.openai_api_key,
    )
    record = CustomGeneratedCard(
        user_id=user.id if user else None,
        pack_id=req.pack_id,
        card_id=card_dict["id"],
        source=source,
        card_json=json.dumps(card_dict),
    )
    db.add(record)
    db.commit()
    return {"card": card_dict, "source": source}


@app.post("/api/ai/chat", dependencies=[_ai_base_rate_limit])
def ai_chat(req: ChatRequest, request: Request):
    # Même logique que forge-card : limite stricte uniquement quand un appel LLM est
    # réellement déclenché (clé serveur ou clé client présente).
    if (req.openai_api_key or settings.openai_api_key or "").strip():
        _ai_llm_limiter.check(request)

    return answer_assistant_chat(
        message=req.message,
        pack_name=req.pack_name,
        cards=req.cards,
        mastery=req.mastery,
        tokens=req.tokens,
        xp=req.xp,
        level=req.level,
        badges_count=req.badges_count,
        language=req.language,
        openai_api_key=req.openai_api_key,
    )


@app.get("/api/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    rows = (
        db.query(User, PlayerPackState)
        .join(PlayerPackState, User.id == PlayerPackState.user_id)
        .all()
    )
    user_totals: dict[str, dict] = {}
    for u, st in rows:
        entry = user_totals.setdefault(
            u.username,
            {
                "username": u.username,
                "xp": 0,
                "tokens": 0,
                "level": 1,
                "avatar_id": u.avatar_id,
                "badges": 0,
                "is_real_user": True,
            },
        )
        entry["xp"] += st.xp
        entry["tokens"] = max(entry["tokens"], st.tokens)
        entry["level"] = max(entry["level"], st.level)
        collected = len(json.loads(st.collected_ids_json or "[]"))
        entry["badges"] = max(entry["badges"], min(6, collected // 2 + 1))

    seeded = [
        {"username": "AdaLovelace_FR", "xp": 1480, "tokens": 390, "level": 5, "avatar_id": "stratege", "badges": 6, "is_real_user": False},
        {"username": "Karan_UX", "xp": 1120, "tokens": 275, "level": 4, "avatar_id": "explorateur", "badges": 5, "is_real_user": False},
        {"username": "Sacha_Strasbourg", "xp": 890, "tokens": 240, "level": 3, "avatar_id": "flamboyant", "badges": 4, "is_real_user": False},
        {"username": "Camille_RGAA", "xp": 620, "tokens": 185, "level": 3, "avatar_id": "croupier", "badges": 3, "is_real_user": False},
        {"username": "Lucas_EcoWeb", "xp": 340, "tokens": 145, "level": 2, "avatar_id": "explorateur", "badges": 2, "is_real_user": False},
    ]

    combined = [*user_totals.values(), *seeded]
    combined.sort(key=lambda item: (item["xp"], item["tokens"]), reverse=True)
    return {"entries": combined[:10]}


@app.post("/api/events")
def log_event(
    req: EventLogRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    entry = GameEventLog(
        user_id=user.id if user else None,
        pack_id=req.pack_id,
        event_type=req.event_type,
        payload_json=json.dumps(req.payload),
    )
    db.add(entry)
    db.commit()
    return {"logged": True, "event_type": req.event_type}
