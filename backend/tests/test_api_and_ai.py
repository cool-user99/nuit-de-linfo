import json
from pathlib import Path
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app, _ai_base_limiter

client = TestClient(app)

PACK_PATH = (
    Path(__file__).resolve().parents[2]
    / "src"
    / "data"
    / "decks"
    / "numeriqueResponsable.json"
)
PACK = json.loads(PACK_PATH.read_text(encoding="utf-8"))


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["backend"] == "FastAPI"
    assert "Scikit-learn" in data["ai_engine"]


def _register_and_auth() -> tuple[dict, str]:
    """Inscrit un joueur de test unique et retourne (en-têtes JWT, nom d'utilisateur)."""
    import uuid

    uname = f"joueur_{uuid.uuid4().hex[:8]}"
    reg = client.post(
        "/api/auth/register",
        json={
            "username": uname,
            "email": f"{uname}@nuitinfo.fr",
            "password": "secret-password-123",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, uname


def _sync_payload(**overrides) -> dict:
    """Payload de base pour PUT /api/profile/{pack_id}, surchargeable par test."""
    base = {
        "pack_id": PACK["id"],
        "tokens": 120,
        "xp": 0,
        "level": 1,
        "total_earned": 120,
        "total_staked": 0,
        "pity_counter": 0,
        "draw_count": 0,
        "preferred_level": "auto",
        "avatar_id": "croupier",
        "mastery": {},
        "flipped_card_ids": [],
        "collected_card_ids": [],
        "claimed_synergies": [],
    }
    base.update(overrides)
    return base


def test_profile_sync_legitimate_progression_accumulates():
    headers, _ = _register_and_auth()

    first = client.put(
        f"/api/profile/{PACK['id']}",
        headers=headers,
        json=_sync_payload(tokens=145, total_earned=145, total_staked=0, xp=50),
    )
    assert first.status_code == 200

    # Deuxième synchronisation : +75 jetons gagnés, 20 misés, +80 XP, toujours dans les plafonds.
    second = client.put(
        f"/api/profile/{PACK['id']}",
        headers=headers,
        json=_sync_payload(tokens=200, total_earned=220, total_staked=20, xp=130),
    )
    assert second.status_code == 200

    loaded = client.get(f"/api/profile/{PACK['id']}", headers=headers)
    assert loaded.json()["tokens"] == 200
    assert loaded.json()["level"] == 1


def test_profile_sync_rejects_xp_inflation():
    headers, _ = _register_and_auth()

    res = client.put(
        f"/api/profile/{PACK['id']}",
        headers=headers,
        json=_sync_payload(tokens=120, total_earned=120, total_staked=0, xp=999999),
    )
    assert res.status_code == 409


def test_profile_sync_rejects_inconsistent_token_balance():
    headers, _ = _register_and_auth()

    # 80 jetons gagnés, aucune mise : le solde attendu est 120 + 80 = 200, pas 500.
    res = client.put(
        f"/api/profile/{PACK['id']}",
        headers=headers,
        json=_sync_payload(tokens=500, total_earned=200, total_staked=0, xp=50),
    )
    assert res.status_code == 409


def test_profile_sync_rejects_progression_regression():
    headers, _ = _register_and_auth()

    first = client.put(
        f"/api/profile/{PACK['id']}",
        headers=headers,
        json=_sync_payload(tokens=200, total_earned=200, total_staked=0, xp=80),
    )
    assert first.status_code == 200

    # total_earned ne peut pas redescendre sous la valeur déjà enregistrée en base.
    regressed = client.put(
        f"/api/profile/{PACK['id']}",
        headers=headers,
        json=_sync_payload(tokens=150, total_earned=150, total_staked=0, xp=80),
    )
    assert regressed.status_code == 409


def test_jwt_register_login_and_profile_persistence():
    headers, uname = _register_and_auth()

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == uname

    # Progression légitime depuis l'état initial (120 jetons, 0 misé) : +45 jetons gagnés,
    # aucune mise, cohérent avec tokens == total_earned - total_staked.
    sync = client.put(
        f"/api/profile/{PACK['id']}",
        headers=headers,
        json={
            "pack_id": PACK["id"],
            "tokens": 165,
            "total_earned": 165,
            "total_staked": 0,
            "pity_counter": 2,
            "draw_count": 3,
            "preferred_level": "auto",
            "avatar_id": "stratege",
            "mastery": {"Accessibilité": {"category": "Accessibilité", "mastery": 0.61, "exposures": 2}},
            "flipped_card_ids": ["nr-contrast"],
            "collected_card_ids": ["nr-contrast"],
            "claimed_synergies": [],
        },
    )
    assert sync.status_code == 200

    loaded = client.get(f"/api/profile/{PACK['id']}", headers=headers)
    assert loaded.status_code == 200
    assert loaded.json()["tokens"] == 165
    assert loaded.json()["avatar_id"] == "stratege"


def test_sklearn_deal_bluff_and_forge():
    deal = client.post(
        "/api/ai/deal",
        json={
            "pack_id": PACK["id"],
            "cards": PACK["cards"],
            "mastery": {"Accessibilité": {"mastery": 0.25, "exposures": 0}},
            "flipped_card_ids": [],
            "collected_card_ids": [],
            "pity_counter": 5,
            "avatar_id": "croupier",
            "random_mode": False,
            "hand_size": 3,
        },
    )
    assert deal.status_code == 200
    payload = deal.json()
    assert payload["engine"] == "python-scikit-learn"
    assert payload["pity_triggered"] is True
    assert len(payload["hand"]) == 3
    assert payload["hand"][0]["rarity"] in ("epique", "legendaire")

    bluff = client.post(
        "/api/ai/bluff",
        json={
            "pack_id": PACK["id"],
            "card": PACK["cards"][0],
            "stake": 20,
            "guessed_true": PACK["cards"][0]["bluff"]["isTrue"],
            "current_mastery": 0.25,
        },
    )
    assert bluff.status_code == 200
    assert bluff.json()["is_correct"] is True
    assert bluff.json()["next_mastery"] > 0.25

    forge = client.post(
        "/api/ai/forge-card",
        json={
            "pack_id": PACK["id"],
            "pack_name": PACK["name"],
            "pack_description": PACK["description"],
            "cards": PACK["cards"],
            "mastery": {"Accessibilité": {"mastery": 0.2}},
        },
    )
    assert forge.status_code == 200
    assert forge.json()["card"]["isAiGenerated"] is True

    chat = client.post(
        "/api/ai/chat",
        json={
            "message": "Explique mes récompenses et la roulette",
            "pack_id": PACK["id"],
            "pack_name": PACK["name"],
            "cards": PACK["cards"],
            "mastery": {"Accessibilité": {"mastery": 0.3}},
            "tokens": 120,
            "xp": 250,
            "level": 2,
            "badges_count": 2,
            "language": "fr",
        },
    )
    assert chat.status_code == 200
    assert "reply" in chat.json()
    assert chat.json()["suggested_tab"] in ("profile", "roulette", "cards", "leaderboard", "assistant")

    lb = client.get("/api/leaderboard")
    assert lb.status_code == 200
    assert len(lb.json()["entries"]) >= 5


def test_ai_endpoints_rate_limited_returns_429():
    # Isole ce test de l'état partagé du limiteur (même process, même instance d'app pour
    # toute la session de tests) pour ne pas polluer les autres tests qui appellent /api/ai/deal.
    _ai_base_limiter._hits.clear()
    try:
        limit = settings.ai_rate_limit_per_minute
        payload = {"pack_id": "rate-limit-test", "cards": []}

        statuses = [client.post("/api/ai/deal", json=payload).status_code for _ in range(limit)]
        assert statuses == [200] * limit

        over_limit = client.post("/api/ai/deal", json=payload)
        assert over_limit.status_code == 429
    finally:
        _ai_base_limiter._hits.clear()
