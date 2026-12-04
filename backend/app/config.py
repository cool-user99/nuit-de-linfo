import os
from dataclasses import dataclass


@dataclass
class Settings:
    app_name: str = "Andiamo Bet — FastAPI + Scikit-learn + JWT/Keycloak"
    # Nom de fichier SQLite et secret JWT volontairement laissés sous l'ancien nom
    # ("all_in_ux") : les changer renommerait la base de données locale et invaliderait
    # tous les jetons JWT déjà émis, sans aucun bénéfice (identifiants internes, jamais
    # affichés à l'utilisateur).
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./all_in_ux.db")
    jwt_secret: str = os.getenv("JWT_SECRET", "nuit-info-cgi-all-in-ux-dev-secret-change-me")
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))
    keycloak_issuer_url: str = os.getenv("KEYCLOAK_ISSUER_URL", "")
    keycloak_client_id: str = os.getenv("KEYCLOAK_CLIENT_ID", "all-in-ux-frontend")
    openai_api_key: str = os.getenv("OPENAI_API_KEY", "")
    openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    cors_origins: str = os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"
    )
    # Rate limiting des endpoints IA (/api/ai/*) : limite de base par IP, et limite plus
    # stricte quand la requête déclenche réellement un appel LLM facturé (clé serveur ou
    # clé client fournie).
    ai_rate_limit_per_minute: int = int(os.getenv("AI_RATE_LIMIT_PER_MINUTE", "20"))
    ai_llm_rate_limit_per_minute: int = int(os.getenv("AI_LLM_RATE_LIMIT_PER_MINUTE", "5"))


settings = Settings()
