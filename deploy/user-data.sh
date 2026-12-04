#!/bin/bash
set -ex
exec > /var/log/user-data.log 2>&1

apt-get update -y
apt-get install -y python3-venv python3-pip nginx git

# --- Backend : clone + venv + install ---
cd /opt
git clone https://github.com/cool-user99/nuit-de-linfo.git app
cd app/backend
python3 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -r requirements.txt

# Secret JWT généré localement sur l'instance au premier démarrage (jamais commité,
# jamais transmis) : chaque déploiement a donc son propre secret.
JWT_SECRET=$(.venv/bin/python -c "import secrets; print(secrets.token_urlsafe(32))")

cat > /etc/systemd/system/andiamo-backend.service <<EOF
[Unit]
Description=Andiamo Bet FastAPI backend
After=network.target

[Service]
WorkingDirectory=/opt/app/backend
Environment=JWT_SECRET=${JWT_SECRET}
Environment=CORS_ORIGINS=*
ExecStart=/opt/app/backend/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable andiamo-backend
systemctl start andiamo-backend

# --- Frontend : fichiers dist/ déposés par scp dans /opt/frontend-dist ---
mkdir -p /opt/frontend-dist
rm -f /etc/nginx/sites-enabled/default
cat > /etc/nginx/sites-available/andiamo-bet <<'EOF'
server {
    listen 80;
    server_name _;

    root /opt/frontend-dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        try_files $uri /index.html;
    }
}
EOF
ln -sf /etc/nginx/sites-available/andiamo-bet /etc/nginx/sites-enabled/andiamo-bet
systemctl restart nginx
