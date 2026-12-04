# Andiamo Bet — Full-Stack TCG & Croupier IA

Application full-stack et module intégrable inspiré de l’univers du casino (**Trading Card Game adaptatif, Jetons de Savoir sans argent réel, Duel de Bluff, Synergies Poker**) conçu pour le défi **CGI — Nuit de l’Info** (thème *Ergonomie et accessibilité*).

## Architecture Technique

| Composant | Technologies implémentées | Emplacement |
|---|---|---|
| **Frontend** | **React 19**, TypeScript, Vite | `src/` et `src/cgi-casino/` |
| **Animations** | **Framer Motion** (`MotionConfig`, `AnimatePresence`, `motion`) + **CSS3** | `src/cgi-casino/components/` & `src/cgi-casino/styles/casino.css` |
| **Backend** | **FastAPI** (Python) + Uvicorn + Pydantic v2 | `backend/app/main.py` |
| **Base de données** | **PostgreSQL** (`psycopg` + SQLAlchemy 2 + `docker-compose.yml`) avec repli auto **SQLite** en dev local | `backend/app/database.py`, `backend/app/models.py` |
| **IA** | **Python + Scikit-learn** (`TfidfVectorizer`, `cosine_similarity`, `Ridge` + UCB1 + BKT) + **API OpenAI** (LLM) & Gemini | `backend/app/ai_engine.py` |
| **Authentification** | **JWT** (`PyJWT` + `pbkdf2_sha256`) + support **Keycloak OIDC (JWKS)** | `backend/app/auth.py` & `AuthBanner.tsx` |

## Lancer la stack en local (sans Docker)

1. **Démarrer le backend FastAPI** :
   ```powershell
   cd backend
   .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
   ```
   Documentation Swagger : http://127.0.0.1:8000/docs

2. **Démarrer le frontend React + Vite** (dans un second terminal) :
   ```powershell
   npm run dev
   ```
   Application : http://localhost:5173/

## Lancer avec PostgreSQL + Keycloak (Docker Compose)

```powershell
docker compose up --build
```
Services exposés :
- PostgreSQL 16 : `localhost:5432`
- Keycloak 26 : `http://localhost:8080`
- Backend FastAPI : `http://localhost:8000`

## Tests & Build

```powershell
# Tests backend (FastAPI + Scikit-learn + JWT + SQLAlchemy)
backend\.venv\Scripts\pytest.exe backend\tests

# Tests frontend (Vitest) + compilation TypeScript & Vite
npm test
npm run build
```
