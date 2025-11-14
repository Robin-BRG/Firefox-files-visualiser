# 🚀 Guide de démarrage rapide

## Installation en 5 minutes

### 1. Serveur Cloud (2 minutes)

```bash
cd server
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python generate_token.py  # Génère un token sécurisé
mkdir files
# Placez vos fichiers (CV.pdf, RIB.pdf, etc.) dans le dossier files/
python app.py
```

Le serveur démarre sur `http://localhost:5000`

**Notez le token affiché** - vous en aurez besoin pour l'extension !

### 2. Extension Firefox (2 minutes)

1. Ouvrir Firefox
2. Aller sur `about:debugging`
3. Cliquer sur "Ce Firefox" → "Charger un module complémentaire temporaire"
4. Sélectionner `extension/manifest.json`
5. Cliquer sur l'icône de l'extension dans la barre d'outils
6. Configurer :
   - URL : `http://localhost:5000` (ou votre URL Cloudflare Tunnel)
   - Token : Le token généré à l'étape 1
7. Cliquer sur "Enregistrer"

### 3. Test (1 minute)

1. Aller sur un site avec un formulaire de fichier (ex: https://www.w3schools.com/tags/tryit.asp?filename=tryhtml5_input_type_file)
2. Cliquer sur l'icône de l'extension
3. Cliquer sur "Insérer" à côté d'un fichier
4. Le fichier devrait apparaître dans le champ !

## Déploiement en production

### Option 1: Cloudflare Tunnel (Gratuit, Recommandé)

1. Installer cloudflared : https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/

2. Créer un tunnel :
```bash
cloudflared tunnel create cloud-personnel
```

3. Configurer dans `~/.cloudflared/config.yml` :
```yaml
tunnel: <tunnel-id>
credentials-file: /path/to/credentials.json

ingress:
  - hostname: votre-cloud.example.com
    service: http://localhost:5000
  - service: http_status:404
```

4. Démarrer :
```bash
cloudflared tunnel run cloud-personnel
```

5. Dans l'extension, utiliser l'URL : `https://votre-cloud.example.com`

### Option 2: Serveur avec IP publique

Utiliser nginx avec SSL/TLS (Let's Encrypt) pour exposer votre serveur.

## Créer les icônes de l'extension

Les icônes sont nécessaires mais optionnelles pour le fonctionnement. Vous pouvez :

1. **Option rapide** : Créer des fichiers PNG simples (16x16, 32x32, 48x48, 128x128) avec un fond coloré et le symbole ☁️

2. **Option en ligne** : Utiliser https://www.favicon-generator.org/ ou https://realfavicongenerator.net/

3. **Option GIMP/Photoshop** : Créer des icônes personnalisées

Placez les fichiers dans `extension/icons/` :
- `icon16.png`
- `icon32.png`
- `icon48.png`
- `icon128.png`

**Note** : L'extension fonctionnera même sans icônes, mais Firefox affichera une icône par défaut.

## Dépannage

### L'extension ne se connecte pas
- Vérifiez que le serveur tourne (`curl http://localhost:5000/api/health`)
- Vérifiez l'URL (sans slash final)
- Vérifiez le token

### Les fichiers ne s'injectent pas
- Ouvrez la console (F12) pour voir les erreurs
- Vérifiez que la page contient un `input[type="file"]`
- Certains sites peuvent bloquer l'injection (sécurité)

### Erreur CORS
- Le serveur gère CORS automatiquement
- Si problème, vérifiez que `flask-cors` est installé

## Support

Consultez le `README.md` principal pour plus de détails.

