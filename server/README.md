# Serveur Cloud Personnel

Serveur Flask léger pour héberger vos fichiers et les rendre accessibles via l'extension Firefox.

## Installation

1. Installer Python 3.8+ et pip

2. Créer un environnement virtuel (recommandé) :
```bash
python -m venv venv
source venv/bin/activate  # Sur Windows: venv\Scripts\activate
```

3. Installer les dépendances :
```bash
pip install -r requirements.txt
```

## Configuration

1. Modifier `config.json` :
   - Changez `auth_token` par un token secret long et aléatoire
   - Vous pouvez générer un token avec : `python -c "import secrets; print(secrets.token_urlsafe(32))"`

2. Créer le dossier pour les fichiers :
```bash
mkdir files
```

3. Placer vos fichiers dans le dossier `files/`

## Démarrage

```bash
python app.py
```

Le serveur démarre sur `http://localhost:5000`

## API Endpoints

- `GET /api/health` - Vérifier l'état du serveur
- `GET /api/files` - Lister les fichiers (nécessite authentification)
- `GET /api/download/<filename>` - Télécharger un fichier (nécessite authentification)
- `POST /api/upload` - Uploader un fichier (nécessite authentification)

Toutes les routes protégées nécessitent un header :
```
Authorization: Bearer <votre-token>
```

## Déploiement

### Option 1: Cloudflare Tunnel (Recommandé)

1. Installer cloudflared : https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/

2. Créer un tunnel :
```bash
cloudflared tunnel create cloud-personnel
```

3. Configurer le tunnel dans `~/.cloudflared/config.yml` :
```yaml
tunnel: <tunnel-id>
credentials-file: /path/to/credentials.json

ingress:
  - hostname: votre-cloud.example.com
    service: http://localhost:5000
  - service: http_status:404
```

4. Démarrer le tunnel :
```bash
cloudflared tunnel run cloud-personnel
```

### Option 2: Serveur avec IP publique

Utiliser un reverse proxy (nginx) avec SSL/TLS :

```nginx
server {
    listen 443 ssl;
    server_name votre-cloud.example.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Option 3: Production avec Gunicorn

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## Sécurité

- ⚠️ Changez le token par défaut !
- Utilisez HTTPS en production
- Limitez l'accès au serveur si possible (firewall)
- Considérez l'ajout de rate limiting pour éviter les abus

