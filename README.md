# Andiamo Bet — Full-Stack TCG & Croupier IA

> **Aucun argent réel n'intervient dans cette application.** Les Jetons de Savoir sont
> entièrement virtuels : non achetables, non échangeables, et sans aucun lien avec un
> moyen de paiement réel ou une plateforme de jeu d'argent. C'est une contrainte
> explicite du sujet du défi CGI — Nuit de l'Info, respectée à tous les niveaux
> (frontend, backend, base de données).

Application full-stack et module intégrable inspiré de l’univers du casino (**Trading Card Game adaptatif, Jetons de Savoir sans argent réel, Duel de Bluff, Synergies Poker**) conçu pour le défi **CGI — Nuit de l’Info** (thème *Ergonomie et accessibilité*).

## Démo en ligne

**http://54.189.107.82/** — instance déployée sur AWS (EC2 + Nginx + FastAPI).

> ⚠️ Déployée depuis un environnement AWS Academy Learner Lab à durée de session
> limitée : le lien peut devenir inaccessible si la session expire. Voir
> [`deploy/README.md`](deploy/README.md) pour redéployer en quelques minutes.

**Rapport de projet complet (PDF)** : [`deploy/rapport_final.pdf`](deploy/rapport_final.pdf)
— architecture, diagrammes (séquence, pipeline IA, modèle de données),
captures d'écran de l'application et du déploiement AWS.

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

   PowerShell (Windows) :
   ```powershell
   cd backend
   .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
   ```

   macOS / Linux :
   ```bash
   cd backend
   ./.venv/bin/uvicorn app.main:app --reload --port 8000
   ```

   Documentation Swagger : http://127.0.0.1:8000/docs

2. **Démarrer le frontend React + Vite** (dans un second terminal, PowerShell comme macOS/Linux) :
   ```bash
   npm run dev
   ```
   Application : http://localhost:5173/

## Lancer avec PostgreSQL + Keycloak (Docker Compose)

Identique sous Windows, macOS et Linux :
```bash
docker compose up --build
```
Services exposés :
- PostgreSQL 16 : `localhost:5432`
- Keycloak 26 : `http://localhost:8080`
- Backend FastAPI : `http://localhost:8000`

## Tests & Build

PowerShell (Windows) :
```powershell
# Tests backend (FastAPI + Scikit-learn + JWT + SQLAlchemy)
backend\.venv\Scripts\pytest.exe backend\tests

# Tests frontend (Vitest) + compilation TypeScript & Vite
npm test
npm run build
```

macOS / Linux :
```bash
# Tests backend (FastAPI + Scikit-learn + JWT + SQLAlchemy)
backend/.venv/bin/pytest backend/tests

# Tests frontend (Vitest) + compilation TypeScript & Vite
npm test
npm run build
```

## Clé API du Croupier IA (OpenAI / Gemini)

Le Croupier IA fonctionne sans aucune clé (repli local Scikit-learn). Pour activer les
réponses en langage naturel (LLM), la clé API est saisie directement dans l'interface
(champ masqué, `type="password"`, visible dans `CroupierPanel.tsx`), uniquement gardée
en mémoire côté navigateur (état React) pendant la session en cours.

C'est un choix de sécurité assumé : cette clé n'est **jamais persistée** (ni
`localStorage`, ni cookie) et **jamais versionnée** dans le code ou un fichier de
configuration. Elle n'est transmise au backend que dans le corps de la requête HTTP au
moment de l'appel, pour cette seule requête.
