#!/usr/bin/env python3
"""
Script de test pour l'API du serveur cloud
"""

import requests
import json
import sys

def load_config():
    """Charger la configuration"""
    try:
        with open('config.json', 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        print("❌ Fichier config.json non trouvé")
        print("💡 Exécutez d'abord: python generate_token.py")
        sys.exit(1)

def test_api():
    """Tester l'API"""
    config = load_config()
    base_url = 'http://localhost:5000'
    token = config['auth_token']
    
    headers = {
        'Authorization': f'Bearer {token}'
    }
    
    print("🧪 Test de l'API Cloud Personnel")
    print("=" * 50)
    
    # Test 1: Health check
    print("\n1️⃣ Test de santé du serveur...")
    try:
        response = requests.get(f'{base_url}/api/health')
        if response.status_code == 200:
            print("✅ Serveur opérationnel")
            print(f"   Réponse: {response.json()}")
        else:
            print(f"❌ Erreur: {response.status_code}")
    except requests.exceptions.ConnectionError:
        print("❌ Impossible de se connecter au serveur")
        print("💡 Assurez-vous que le serveur est démarré (python app.py)")
        sys.exit(1)
    
    # Test 2: Liste des fichiers
    print("\n2️⃣ Test de la liste des fichiers...")
    try:
        response = requests.get(f'{base_url}/api/files', headers=headers)
        if response.status_code == 200:
            data = response.json()
            print("✅ Liste des fichiers récupérée")
            print(f"   Nombre de fichiers: {data.get('count', 0)}")
            if data.get('files'):
                print("   Fichiers:")
                for file in data['files']:
                    print(f"     - {file['name']} ({file['size']} bytes)")
            else:
                print("   ⚠️  Aucun fichier trouvé")
                print("   💡 Placez des fichiers dans le dossier 'files/'")
        elif response.status_code == 401:
            print("❌ Token invalide")
            print("💡 Vérifiez votre token dans config.json")
        else:
            print(f"❌ Erreur: {response.status_code}")
    except Exception as e:
        print(f"❌ Erreur: {e}")
    
    # Test 3: Téléchargement (si des fichiers existent)
    print("\n3️⃣ Test de téléchargement...")
    try:
        response = requests.get(f'{base_url}/api/files', headers=headers)
        if response.status_code == 200:
            data = response.json()
            if data.get('files'):
                first_file = data['files'][0]['name']
                print(f"   Test avec: {first_file}")
                response = requests.get(
                    f'{base_url}/api/download/{first_file}',
                    headers=headers
                )
                if response.status_code == 200:
                    print(f"✅ Téléchargement réussi ({len(response.content)} bytes)")
                else:
                    print(f"❌ Erreur de téléchargement: {response.status_code}")
            else:
                print("⏭️  Aucun fichier à tester")
    except Exception as e:
        print(f"❌ Erreur: {e}")
    
    print("\n" + "=" * 50)
    print("✅ Tests terminés!")
    print(f"\n🔑 Token à utiliser dans l'extension: {token}")

if __name__ == '__main__':
    test_api()

