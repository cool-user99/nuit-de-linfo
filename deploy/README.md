# Déploiement (AWS EC2 — Ubuntu + Nginx + FastAPI)

Déploiement simple à une seule instance, pensé pour être rapide à relancer sur un
environnement temporaire (ex. AWS Academy Learner Lab) : pas de Postgres ni de
Keycloak, le backend utilise son repli SQLite automatique.

## 1. Lancer l'instance

```bash
aws ec2 run-instances \
  --image-id <ami-ubuntu-22.04> \
  --instance-type t3.medium \
  --key-name <votre-cle> \
  --security-group-ids <sg-avec-ports-22-80-ouverts> \
  --subnet-id <subnet-public> \
  --associate-public-ip-address \
  --user-data file://deploy/user-data.sh \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=andiamo-bet}]'
```

`user-data.sh` clone ce dépôt sur l'instance, installe le backend Python dans un
`venv`, génère un secret JWT aléatoire localement (jamais commité) et démarre :
- `andiamo-backend` (service systemd, Uvicorn sur `127.0.0.1:8000`)
- Nginx sur le port 80, qui sert les fichiers statiques et proxy `/api/` vers le backend

## 2. Déployer le frontend

Le frontend est buildé localement puis envoyé par `scp` (plus rapide que
d'installer Node sur l'instance) :

```bash
npm run build
scp -i <votre-cle.pem> -r dist/. ubuntu@<ip-publique>:/tmp/frontend-dist
ssh -i <votre-cle.pem> ubuntu@<ip-publique> \
  "sudo rm -rf /opt/frontend-dist/* && sudo cp -r /tmp/frontend-dist/. /opt/frontend-dist/ && sudo systemctl restart nginx"
```

## 3. Vérifier

```bash
curl http://<ip-publique>/api/health
curl -I http://<ip-publique>/
```

## Redéploiement après expiration de session (Learner Lab)

1. Récupérer de nouveaux identifiants AWS temporaires et configurer l'AWS CLI.
2. Relancer l'étape 1 (nouvelle instance, nouvelle IP).
3. Relancer l'étape 2 (le frontend ne change pas sauf nouveau `npm run build`).
4. Mettre à jour le lien dans `README.md`.
