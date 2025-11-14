@echo off
REM Script de démarrage rapide pour le serveur cloud (Windows)

echo ☁️  Démarrage du serveur Cloud Personnel...
echo.

REM Vérifier si l'environnement virtuel existe
if not exist "venv" (
    echo 📦 Création de l'environnement virtuel...
    python -m venv venv
)

REM Activer l'environnement virtuel
echo 🔌 Activation de l'environnement virtuel...
call venv\Scripts\activate.bat

REM Installer les dépendances si nécessaire
if not exist "venv\.installed" (
    echo 📥 Installation des dépendances...
    pip install -r requirements.txt
    type nul > venv\.installed
)

REM Créer le dossier files s'il n'existe pas
if not exist "files" (
    echo 📁 Création du dossier files...
    mkdir files
    echo 💡 Placez vos fichiers dans le dossier 'files\'
)

REM Vérifier si le token est configuré
if not exist "config.json" (
    echo 🔑 Génération d'un token sécurisé...
    python generate_token.py
)

echo.
echo 🚀 Démarrage du serveur...
echo.
python app.py

