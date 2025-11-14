#!/bin/bash
# Script de démarrage rapide pour le serveur cloud

echo "☁️  Démarrage du serveur Cloud Personnel..."
echo ""

# Vérifier si l'environnement virtuel existe
if [ ! -d "venv" ]; then
    echo "📦 Création de l'environnement virtuel..."
    python3 -m venv venv
fi

# Activer l'environnement virtuel
echo "🔌 Activation de l'environnement virtuel..."
source venv/bin/activate

# Installer les dépendances si nécessaire
if [ ! -f "venv/.installed" ]; then
    echo "📥 Installation des dépendances..."
    pip install -r requirements.txt
    touch venv/.installed
fi

# Créer le dossier files s'il n'existe pas
if [ ! -d "files" ]; then
    echo "📁 Création du dossier files..."
    mkdir files
    echo "💡 Placez vos fichiers dans le dossier 'files/'"
fi

# Vérifier si le token est configuré
if [ ! -f "config.json" ]; then
    echo "🔑 Génération d'un token sécurisé..."
    python generate_token.py
fi

echo ""
echo "🚀 Démarrage du serveur..."
echo ""
python app.py

