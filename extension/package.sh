#!/bin/bash
# Script pour créer le package .xpi de l'extension

echo "📦 Création du package cloud-personnel.xpi..."

# Supprimer l'ancien package s'il existe
rm -f cloud-personnel.xpi

# Créer le nouveau package
zip -r cloud-personnel.xpi manifest.json popup.html popup.css popup.js content.js background.js

echo "✅ Package créé : cloud-personnel.xpi"
echo "📥 Vous pouvez maintenant installer ce fichier dans Firefox via about:debugging"

