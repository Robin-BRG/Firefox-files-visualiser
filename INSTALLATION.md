# 🚀 Guide d'Installation - Cloud Personnel

## ✅ Package créé !

Le fichier `cloud-personnel.xpi` a été créé dans le dossier `extension/`.

## 📥 Installation sur Firefox

### Méthode rapide (Installation temporaire)

1. **Ouvrez Firefox**
2. **Allez sur** `about:debugging`
3. **Cliquez sur** "Ce Firefox" dans le menu de gauche
4. **Cliquez sur** "Charger un module complémentaire temporaire"
5. **Sélectionnez** le fichier `cloud-personnel.xpi` dans le dossier `extension/`

⚠️ **Note** : L'extension sera désactivée au redémarrage de Firefox. Pour une installation permanente, voir ci-dessous.

### Installation permanente (Optionnel)

Pour que l'extension persiste après redémarrage :

1. Créez un compte sur [addons.mozilla.org/developers](https://addons.mozilla.org/developers/)
2. Soumettez votre extension (choisissez "Sur ce site uniquement" pour usage personnel)
3. Installez depuis le store ou téléchargez le `.xpi` signé

## 🔧 Configuration

### 1. Configurer le serveur

```bash
cd server

# Installer les dépendances
pip install -r requirements.txt

# Générer un token sécurisé
python generate_token.py

# Démarrer le serveur
python app.py
```

### 2. Configurer l'extension

1. Ouvrez l'extension dans Firefox
2. Dans "Configuration", entrez :
   - **URL du serveur** : `http://localhost:5000` (local) ou votre URL publique
   - **Token** : Le token dans `server/config.json`
3. Cliquez sur "Enregistrer"

## 🌐 Accès depuis l'extérieur

### Option 1 : Cloudflare Tunnel (Recommandé - Gratuit)

1. Téléchargez `cloudflared` depuis [github.com/cloudflare/cloudflared/releases](https://github.com/cloudflare/cloudflared/releases)
2. Créez un tunnel :
   ```bash
   cloudflared tunnel login
   cloudflared tunnel create cloud-personnel
   cloudflared tunnel run cloud-personnel
   ```
3. Utilisez l'URL fournie (ex: `https://xxxxx.trycloudflare.com`) dans l'extension

### Option 2 : Nginx + SSL (Pour un domaine)

Configurez Nginx comme reverse proxy avec SSL pour votre domaine.

## 📱 Déployer sur d'autres appareils

1. **Copiez** `cloud-personnel.xpi` sur chaque appareil
2. **Installez** l'extension (même méthode que ci-dessus)
3. **Configurez** avec la même URL et token

## 🎉 C'est prêt !

Votre extension est maintenant installée et configurée !

