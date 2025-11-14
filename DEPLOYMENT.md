# 🚀 Guide de Déploiement - Cloud Personnel

## 📦 Créer le package de l'extension

### Sur Windows

1. Ouvrez PowerShell dans le dossier `extension/`
2. Exécutez :
   ```powershell
   .\package.bat
   ```
   Ou manuellement :
   ```powershell
   Compress-Archive -Path manifest.json,popup.html,popup.css,popup.js,content.js,background.js -DestinationPath cloud-personnel.xpi -Force
   ```

### Sur Linux/Mac

1. Ouvrez un terminal dans le dossier `extension/`
2. Exécutez :
   ```bash
   chmod +x package.sh
   ./package.sh
   ```
   Ou manuellement :
   ```bash
   zip -r cloud-personnel.xpi manifest.json popup.html popup.css popup.js content.js background.js
   ```

## 📥 Installer l'extension sur Firefox

### Méthode 1 : Installation temporaire (développement)

1. Ouvrez Firefox
2. Allez sur `about:debugging`
3. Cliquez sur **"Ce Firefox"** dans le menu de gauche
4. Cliquez sur **"Charger un module complémentaire temporaire"**
5. Sélectionnez le fichier `cloud-personnel.xpi` (ou `manifest.json` pour le développement)

⚠️ **Note** : L'extension sera désactivée au redémarrage de Firefox

### Méthode 2 : Installation permanente (signée)

Pour une installation permanente qui persiste après redémarrage :

1. **Créer un compte développeur** sur [addons.mozilla.org](https://addons.mozilla.org/developers/)
2. **Soumettre l'extension** :
   - Allez dans "Soumettre un nouveau module"
   - Uploadez votre fichier `.xpi`
   - Choisissez "Sur ce site uniquement" (pour usage personnel)
   - Complétez les informations
3. **Installer depuis le store** ou télécharger le `.xpi` signé

### Méthode 3 : Installation via about:addons (fichier local)

1. Ouvrez Firefox
2. Allez sur `about:addons`
3. Cliquez sur l'icône d'engrenage ⚙️ en haut à droite
4. Sélectionnez **"Installer un module depuis un fichier"**
5. Choisissez votre fichier `cloud-personnel.xpi`

⚠️ **Note** : Firefox peut afficher un avertissement. C'est normal pour une extension non signée.

## 🔧 Configuration du serveur cloud

### 1. Sur votre serveur (Raspberry Pi, VPS, etc.)

```bash
cd server

# Installer les dépendances
pip install -r requirements.txt

# Générer un token sécurisé
python generate_token.py

# Démarrer le serveur
python app.py
```

### 2. Configuration pour accès externe

#### Option A : Cloudflare Tunnel (Recommandé - Gratuit et sécurisé)

1. **Installer cloudflared** :
   ```bash
   # Sur Linux
   wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
   chmod +x cloudflared-linux-amd64
   sudo mv cloudflared-linux-amd64 /usr/local/bin/cloudflared
   ```

2. **Créer un tunnel** :
   ```bash
   cloudflared tunnel login
   cloudflared tunnel create cloud-personnel
   ```

3. **Configurer le tunnel** :
   Créez un fichier `~/.cloudflared/config.yml` :
   ```yaml
   tunnel: <tunnel-id>
   credentials-file: /home/user/.cloudflared/<tunnel-id>.json
   
   ingress:
     - hostname: votre-domaine.com
       service: http://localhost:5000
     - service: http_status:404
   ```

4. **Démarrer le tunnel** :
   ```bash
   cloudflared tunnel run cloud-personnel
   ```

5. **Utiliser l'URL** : `https://votre-domaine.com` dans l'extension

#### Option B : Nginx Reverse Proxy + SSL

1. **Installer Nginx et Certbot** :
   ```bash
   sudo apt install nginx certbot python3-certbot-nginx
   ```

2. **Configurer Nginx** :
   Créez `/etc/nginx/sites-available/cloud-personnel` :
   ```nginx
   server {
       listen 80;
       server_name votre-domaine.com;
       
       location / {
           proxy_pass http://localhost:5000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }
   }
   ```

3. **Activer le site** :
   ```bash
   sudo ln -s /etc/nginx/sites-available/cloud-personnel /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

4. **Obtenir un certificat SSL** :
   ```bash
   sudo certbot --nginx -d votre-domaine.com
   ```

## 📱 Déployer sur plusieurs appareils

### Étape 1 : Transférer le fichier .xpi

Copiez le fichier `cloud-personnel.xpi` sur chaque appareil :
- Via clé USB
- Via cloud (Google Drive, Dropbox, etc.)
- Via réseau local (Samba, SFTP, etc.)

### Étape 2 : Installer sur chaque appareil

1. Ouvrez Firefox sur l'appareil
2. Allez sur `about:debugging` → "Ce Firefox"
3. Cliquez sur "Charger un module complémentaire temporaire"
4. Sélectionnez `cloud-personnel.xpi`

### Étape 3 : Configurer l'extension

Sur chaque appareil, configurez :
- **URL du serveur** : Votre URL publique (ex: `https://votre-domaine.com`)
- **Token** : Le même token que sur le serveur (dans `server/config.json`)

## 🔐 Sécurité

### Recommandations importantes

1. **Changez le token par défaut** :
   ```bash
   python server/generate_token.py
   ```

2. **Utilisez HTTPS** : Ne jamais utiliser HTTP pour l'accès externe

3. **Firewall** : Limitez l'accès au port 5000 en local uniquement si vous utilisez un tunnel

4. **Token fort** : Le script `generate_token.py` génère un token sécurisé automatiquement

## 🐛 Dépannage

### L'extension ne se charge pas
- Vérifiez que tous les fichiers sont dans le `.xpi`
- Ouvrez le `.xpi` avec un décompresseur pour vérifier
- Vérifiez les erreurs dans `about:debugging`

### Erreur de connexion au serveur
- Vérifiez que le serveur est démarré
- Vérifiez l'URL dans l'extension
- Vérifiez que le token correspond
- Testez l'URL dans un navigateur : `https://votre-domaine.com/api/health`

### L'extension se désactive au redémarrage
- C'est normal pour une extension non signée
- Utilisez la méthode 2 (signature) pour une installation permanente

## 📝 Checklist de déploiement

- [ ] Package `.xpi` créé
- [ ] Serveur configuré et démarré
- [ ] Token généré et sécurisé
- [ ] Accès externe configuré (Cloudflare Tunnel ou Nginx)
- [ ] Extension installée sur tous les appareils
- [ ] Configuration testée (URL + Token)
- [ ] Test de connexion réussi
- [ ] Test d'upload/téléchargement réussi

## 🎉 C'est prêt !

Votre extension est maintenant déployée et prête à être utilisée sur tous vos appareils !

