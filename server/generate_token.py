#!/usr/bin/env python3
"""
Script pour générer un token sécurisé pour l'authentification
"""

import secrets
import json
import os

def generate_token():
    """Génère un token sécurisé de 32 bytes"""
    return secrets.token_urlsafe(32)

def update_config_token():
    """Met à jour le token dans config.json"""
    config_file = 'config.json'
    
    # Charger la config existante ou créer une nouvelle
    if os.path.exists(config_file):
        with open(config_file, 'r') as f:
            config = json.load(f)
    else:
        config = {
            "auth_token": "",
            "upload_folder": "files"
        }
    
    # Générer un nouveau token
    new_token = generate_token()
    config['auth_token'] = new_token
    
    # Sauvegarder
    with open(config_file, 'w') as f:
        json.dump(config, f, indent=2)
    
    print("✅ Token généré et sauvegardé dans config.json")
    print(f"🔑 Nouveau token: {new_token}")
    print("\n⚠️  IMPORTANT: Gardez ce token secret et ne le partagez pas!")
    
    return new_token

if __name__ == '__main__':
    update_config_token()

