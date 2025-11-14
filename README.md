# ☁️ Cloud Personnel - Extension Firefox

Extension Firefox pour accéder à vos fichiers depuis votre cloud auto-hébergé.

## 📦 Installation rapide

### 1. Créer le package

**Windows** :
```powershell
cd extension
.\package.bat
```

**Linux/Mac** :
```bash
cd extension
./package.sh
```

Un fichier `cloud-personnel.xpi` sera créé.

### 2. Installer dans Firefox

1. Ouvrez Firefox → `about:debugging`
2. Cliquez sur "Ce Firefox"
3. Cliquez sur "Charger un module complémentaire temporaire"
4. Sélectionnez `cloud-personnel.xpi`

### 3. Configurer

1. Ouvrez l'extension
2. Entrez l'URL de votre serveur et le token
3. C'est prêt !

📖 **Guide complet** : Voir [INSTALLATION.md](INSTALLATION.md) et [GUIDE_DEPLOIEMENT.md](GUIDE_DEPLOIEMENT.md)

## 🚀 Installation détaillée

### Sur votre premier appareil (développement)

1. Ouvrez Firefox
2. Allez dans `about:debugging`
3. Cliquez sur "Ce Firefox" dans le menu de gauche
4. Cliquez sur "Charger un module complémentaire temporaire"
5. Sélectionnez le fichier `manifest.json` dans le dossier `extension/`

### Sur vos autres appareils (déploiement)

#### Option 1 : Installation depuis un fichier .xpi (recommandé)

1. **Créer le package .xpi** :
   ```bash
   # Dans le dossier extension/
   zip -r cloud-personnel.xpi manifest.json popup.html popup.css popup.js content.js background.js
   ```

2. **Installer l'extension** :
   - Ouvrez Firefox
   - Allez dans `about:debugging`
   - Cliquez sur "Ce Firefox"
   - Cliquez sur "Charger un module complémentaire temporaire"
   - Sélectionnez le fichier `cloud-personnel.xpi`

#### Option 2 : Installation permanente (signée)

Pour une installation permanente, vous devez :
1. Créer un compte développeur Mozilla
2. Signer l'extension sur [addons.mozilla.org](https://addons.mozilla.org/developers/)
3. L'installer depuis le store ou via le fichier .xpi signé

## ⚙️ Configuration

### 1. Configuration du serveur cloud

1. **Générer un token d'authentification** :
   ```bash
   cd server
   python generate_token.py
   ```
   Cela crée un fichier `config.json` avec un token sécurisé.

2. **Démarrer le serveur** :
   ```bash
   python app.py
   ```
   Le serveur démarre sur `http://localhost:5000`

### 2. Configuration de l'extension

1. Ouvrez l'extension dans Firefox
2. Dans la section "Configuration", entrez :
   - **URL du serveur cloud** : `http://localhost:5000` (local) ou votre URL publique
   - **Token d'authentification** : Le token généré par `generate_token.py`
3. Cliquez sur "Enregistrer"

## 🌐 Accès depuis l'extérieur

Pour accéder à votre cloud depuis n'importe où :

### Option 1 : Cloudflare Tunnel (recommandé - gratuit)

1. Installez `cloudflared` sur votre serveur
2. Créez un tunnel :
   ```bash
   cloudflared tunnel create cloud-personnel
   cloudflared tunnel route dns cloud-personnel votre-domaine.com
   ```
3. Configurez le tunnel pour pointer vers `localhost:5000`
4. Utilisez `https://votre-domaine.com` dans l'extension

### Option 2 : DynDNS + Port forwarding

1. Configurez un service DynDNS (No-IP, DuckDNS, etc.)
2. Ouvrez le port 5000 sur votre routeur
3. Utilisez votre URL DynDNS dans l'extension

## 📦 Structure du projet

```
FirefoxWidget/
├── extension/          # Code de l'extension Firefox
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.css
│   ├── popup.js
│   ├── content.js
│   └── background.js
├── server/             # Serveur cloud Flask
│   ├── app.py
│   ├── generate_token.py
│   ├── config.json
│   ├── requirements.txt
│   └── files/         # Dossier de stockage des fichiers
└── README.md
```

## 🔒 Sécurité

- **Changez le token par défaut** : Utilisez `generate_token.py` pour générer un token sécurisé
- **Utilisez HTTPS** : Configurez un reverse proxy (Nginx/Caddy) avec SSL pour l'accès externe
- **Restreignez l'accès** : Configurez un firewall pour limiter l'accès au serveur

## 🛠️ Développement

### Modifier l'extension

1. Modifiez les fichiers dans `extension/`
2. Dans Firefox, allez dans `about:debugging`
3. Cliquez sur "Recharger" à côté de votre extension

### Tester le serveur

```bash
cd server
python app.py
```

Le serveur démarre sur `http://localhost:5000`

## 📝 Fonctionnalités

- ✅ Navigation dans les dossiers
- ✅ Recherche de fichiers
- ✅ Prévisualisation (images, PDF, texte)
- ✅ Compression d'images
- ✅ Suppression et renommage de fichiers
- ✅ Vue grille et liste
- ✅ Mode sombre
- ✅ Injection de fichiers dans les formulaires web
- ✅ Barre de progression d'espace disque
- ✅ Indicateur de synchronisation

## 🐛 Dépannage

### L'extension ne se charge pas
- Vérifiez que tous les fichiers sont présents dans `extension/`
- Vérifiez les erreurs dans la console (`about:debugging`)

### Le serveur ne répond pas
- Vérifiez que Python et Flask sont installés
- Vérifiez que le port 5000 n'est pas utilisé
- Vérifiez les logs du serveur

### Erreur d'authentification
- Vérifiez que le token dans l'extension correspond à celui dans `server/config.json`
- Régénérez un token si nécessaire

## 📄 Licence

Ce projet est open source et libre d'utilisation.
