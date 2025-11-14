# Extension Firefox - Cloud Personnel

## Structure

- `manifest.json` - Configuration de l'extension (Manifest V3)
- `popup.html` - Interface du popup
- `popup.css` - Styles du popup
- `popup.js` - Logique du popup (authentification, liste fichiers, injection)
- `content.js` - Script injecté dans les pages web pour l'injection de fichiers
- `background.js` - Service worker (pour fonctionnalités futures)
- `icons/` - Icônes de l'extension

## Installation

1. Ouvrir Firefox
2. Aller sur `about:debugging`
3. Cliquer sur "Ce Firefox" → "Charger un module complémentaire temporaire"
4. Sélectionner `manifest.json`

## Configuration

1. Cliquer sur l'icône de l'extension
2. Entrer l'URL du serveur cloud
3. Entrer le token d'authentification
4. Cliquer sur "Enregistrer"

## Fonctionnement

1. L'utilisateur clique sur un fichier dans le popup
2. Le popup télécharge le fichier depuis le serveur
3. Le popup envoie le fichier (en base64) au content script via `browser.tabs.sendMessage`
4. Le content script trouve les champs `input[type="file"]` sur la page
5. Le content script injecte le fichier et déclenche les événements nécessaires

## Compatibilité

- Firefox 109+ (support Manifest V3)
- Toutes les pages web avec des formulaires de fichiers
- Compatible avec la plupart des frameworks (React, Vue, Angular) grâce aux événements déclenchés

## Développement

Pour tester les modifications :
1. Modifier les fichiers
2. Dans `about:debugging`, cliquer sur "Recharger" sur l'extension
3. Tester

## Notes techniques

- L'API `browser` est native à Firefox (pas besoin de polyfill)
- Les fichiers sont convertis en base64 pour le passage entre popup et content script
- Le content script détecte automatiquement les champs de fichiers visibles
- Les événements `change`, `input` et un événement personnalisé sont déclenchés pour maximiser la compatibilité

