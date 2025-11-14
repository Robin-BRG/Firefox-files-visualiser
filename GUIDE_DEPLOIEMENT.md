# 📦 Guide de Déploiement - Cloud Personnel

## 🎯 Objectif

Ce guide vous explique comment packager et déployer l'extension sur tous vos appareils.

## 📋 Étape 1 : Créer le package .xpi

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

✅ **Résultat** : Un fichier `cloud-personnel.xpi` est créé dans le dossier `extension/`

## 📥 Étape 2 : Installer l'extension sur Firefox

### Méthode recommandée : Installation temporaire

1. **Ouvrez Firefox**
2. **Allez sur** `about:debugging`
3. **Cliquez sur** "Ce Firefox" dans le menu de gauche
4. **Cliquez sur** "Charger un module complémentaire temporaire"
5. **Sélectionnez** le fichier `cloud-personnel.xpi`

⚠️ **Note** : L'extension sera désactivée au redémarrage de Firefox. Pour une installation permanente, voir ci-dessous.

### Installation permanente (optionnel)

Pour que l'extension persiste après redémarrage :

1. **Créer un compte développeur** sur [addons.mozilla.org](https://addons.mozilla.org/developers/)
2. **Soumettre l'extension** :
   - Allez dans "Soumettre un nouveau module"
   - Uploadez votre fichier `.xpi`
   - Choisissez "Sur ce site uniquement" (pour usage personnel)
3. **Installer** depuis le store ou télécharger le `.xpi` signé

## 🔧 Étape 3 : Configurer le serveur cloud

### Sur votre serveur (Raspberry Pi, VPS, etc.)

```bash
cd server

# Installer les dépendances
pip install -r requirements.txt

# Générer un token sécurisé
python generate_token.py

# Démarrer le serveur
python app.py
```

Le serveur démarre sur `http://localhost:5000`

### Accès depuis l'extérieur

#### Option 1 : Cloudflare Tunnel (Recommandé - Gratuit)

1. **Installer cloudflared** :
   ```bash
   # Télécharger depuis https://github.com/cloudflare/cloudflared/releases
   ```

2. **Créer un tunnel** :
   ```bash
   cloudflared tunnel login
   cloudflared tunnel create cloud-personnel
   ```

3. **Configurer** : Le tunnel crée automatiquement une URL `https://xxxxx.trycloudflare.com`

4. **Utiliser cette URL** dans l'extension

#### Option 2 : Nginx + SSL (Pour un domaine)

1. Configurez Nginx comme reverse proxy
2. Utilisez Certbot pour SSL
3. Utilisez votre domaine dans l'extension

## 📱 Étape 4 : Déployer sur vos autres appareils

1. **Copiez** le fichier `cloud-personnel.xpi` sur chaque appareil
   - Via clé USB
   - Via cloud (Google Drive, etc.)
   - Via email

2. **Installez** l'extension sur chaque appareil :
   - Firefox → `about:debugging` → "Ce Firefox"
   - "Charger un module complémentaire temporaire"
   - Sélectionnez `cloud-personnel.xpi`

3. **Configurez** l'extension :
   - **URL du serveur** : Votre URL publique (ex: `https://xxxxx.trycloudflare.com`)
   - **Token** : Le token dans `server/config.json`

## ✅ Checklist de déploiement

- [ ] Package `.xpi` créé avec succès
- [ ] Serveur cloud configuré et démarré
- [ ] Token généré et sécurisé
- [ ] Accès externe configuré (Cloudflare Tunnel ou autre)
- [ ] Extension installée sur le premier appareil
- [ ] Configuration testée (connexion réussie)
- [ ] Extension copiée sur les autres appareils
- [ ] Extension installée et configurée sur tous les appareils
- [ ] Test final : Upload/téléchargement fonctionne

## 🔐 Sécurité

1. **Token fort** : Utilisez toujours `generate_token.py` pour générer un token sécurisé
2. **HTTPS uniquement** : Ne jamais utiliser HTTP pour l'accès externe
3. **Firewall** : Limitez l'accès au serveur si possible

## 🐛 Dépannage

### L'extension ne se charge pas
- Vérifiez que tous les fichiers sont dans le `.xpi`
- Ouvrez le `.xpi` avec un décompresseur pour vérifier

### Erreur de connexion
- Vérifiez que le serveur est démarré
- Vérifiez l'URL dans l'extension
- Testez l'URL dans un navigateur : `https://votre-url/api/health`

### L'extension se désactive au redémarrage
- C'est normal pour une extension non signée
- Réinstallez-la ou utilisez la signature pour une installation permanente

## 🎉 C'est prêt !

Votre extension est maintenant déployée et prête à être utilisée !

