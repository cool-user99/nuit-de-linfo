# Rapport de déploiement — Andiamo Bet sur AWS

## Résumé

| | |
|---|---|
| **Lien de démo** | http://54.189.107.82/ |
| **Fournisseur** | AWS (via AWS Academy Learner Lab) |
| **Région** | `us-west-2` |
| **Compte AWS** | Compte AWS Academy Learner Lab (rôle assumé `voclabs`) |
| **Date de déploiement** | 2026-12-04 |
| **Statut au moment du rapport** | ✅ Frontend et API tous deux répondent en HTTP 200 |

## 0. Captures de la console AWS

**Instance EC2 en cours d'exécution** (`andiamo-bet`, `t3.medium`, `us-west-2c`, 3/3 checks passés) :

![Instance EC2 Running](screenshots/01-ec2-instance.png)

**Groupe de sécurité `andiamo-bet-sg`** :

![Détails du groupe de sécurité](screenshots/02-security-group-details.png)

**Règles entrantes du groupe de sécurité** (22 SSH, 80 HTTP, 8000 API) :

![Règles entrantes](screenshots/03-security-group-rules.png)

**Supervision CloudWatch** (CPU, réseau entrant/sortant — pic visible correspondant au déploiement du frontend) :

![Monitoring CloudWatch](screenshots/04-cloudwatch-monitoring.png)

## 1. Identité et compte AWS utilisés

```
$ aws sts get-caller-identity
Arn : arn:aws:sts::<compte-learner-lab>:assumed-role/voclabs/<session-utilisateur>
```

(Identifiants de compte et d'utilisateur volontairement masqués dans ce rapport
public — environnement AWS Academy Learner Lab personnel.)

## 2. Instance EC2 provisionnée

```
$ aws ec2 describe-instances --instance-ids i-078c45f9f1d324959
InstanceId  : i-078c45f9f1d324959
Type        : t3.medium
AMI         : ami-0de35caf5d94db6e7 (Ubuntu 22.04 LTS "jammy")
AZ          : us-west-2c
PublicIp    : 54.189.107.82
PrivateIp   : 172.31.15.123
State       : running
LaunchTime  : 2026-12-04T02:03:38+00:00
```

## 3. Groupe de sécurité (Security Group)

```
$ aws ec2 describe-security-groups --group-ids sg-01c05ba2446299e68
Protocole | Port | Source
----------|------|------------
tcp       | 22   | 0.0.0.0/0   (SSH — administration)
tcp       | 80   | 0.0.0.0/0   (HTTP — site + API via Nginx)
tcp       | 8000 | 0.0.0.0/0   (accès direct API FastAPI, optionnel/debug)
```

## 4. Services sur l'instance

```
$ systemctl is-active andiamo-backend   -> active
$ systemctl is-enabled andiamo-backend  -> enabled (redémarre automatiquement au reboot)
$ systemctl is-active nginx             -> active
$ systemctl is-enabled nginx            -> enabled
```

Architecture logicielle sur l'instance :
- **Nginx** (port 80) : sert les fichiers statiques du frontend compilé (`npm run build`)
  et proxy `/api/*` vers le backend local.
- **FastAPI / Uvicorn** (`127.0.0.1:8000`, service systemd `andiamo-backend`) :
  base SQLite (repli automatique, pas de Postgres sur cette instance de démo),
  secret JWT généré aléatoirement à l'installation (jamais commité dans le dépôt).

## 5. Vérification publique (depuis l'extérieur de l'instance)

```
$ curl http://54.189.107.82/
HTTP 200

$ curl http://54.189.107.82/api/health
HTTP 200
{
  "status": "ok",
  "backend": "FastAPI",
  "database_dialect": "sqlite",
  "ai_engine": "Python + Scikit-learn + OpenAI/LLM",
  "auth": ["JWT", "Keycloak OIDC (optionnel)"],
  "keycloak_configured": false,
  "openai_server_key_configured": false
}

$ curl http://54.189.107.82/api/leaderboard
HTTP 200  (classement réel renvoyé par le backend)
```

## 6. Ressources instance (confort / marge)

```
Disque : 2.8G utilisés / 7.6G (37%)
RAM    : 336Mi utilisés / 3.7Gi
```

## 7. Procédure de déploiement utilisée

Script reproductible committé dans le dépôt : [`deploy/user-data.sh`](user-data.sh)
(provisioning automatique à la création de l'instance) et
[`deploy/README.md`](README.md) (procédure complète + redéploiement).

Étapes réalisées :
1. Création d'une paire de clés EC2 (`andiamo-bet-key`) et d'un groupe de sécurité dédié.
2. Lancement de l'instance avec `user-data.sh` en bootstrap (clone du dépôt,
   installation Python/venv, configuration systemd + Nginx).
3. Build du frontend en local (`npm run build`) puis envoi de `dist/` par `scp`.
4. Vérifications HTTP ci-dessus.

## 8. Limite connue (environnement Learner Lab)

Les identifiants AWS Academy Learner Lab sont temporaires et la session a une durée
limitée. Si la session expire, l'instance peut devenir inaccessible ou être
réclamée par la plateforme. Le redéploiement complet (nouvelle instance + nouveau
build) prend quelques minutes en suivant `deploy/README.md`.
