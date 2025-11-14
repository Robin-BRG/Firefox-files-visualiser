@echo off
REM Script pour créer le package .xpi de l'extension (Windows)

echo 📦 Création du package cloud-personnel.xpi...

REM Supprimer l'ancien package s'il existe
if exist cloud-personnel.xpi del cloud-personnel.xpi
if exist cloud-personnel.zip del cloud-personnel.zip

REM Créer le nouveau package (d'abord en .zip puis renommer en .xpi)
powershell -Command "Compress-Archive -Path manifest.json,popup.html,popup.css,popup.js,content.js,background.js -DestinationPath cloud-personnel.zip -Force"
powershell -Command "Rename-Item -Path cloud-personnel.zip -NewName cloud-personnel.xpi -Force"

if exist cloud-personnel.xpi (
    echo ✅ Package créé : cloud-personnel.xpi
    echo 📥 Vous pouvez maintenant installer ce fichier dans Firefox via about:debugging
) else (
    echo ❌ Erreur lors de la création du package
)

pause

