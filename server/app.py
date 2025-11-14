#!/usr/bin/env python3
"""
Serveur cloud personnel pour l'extension Firefox
API REST simple avec authentification par token
"""

import os
import json
import shutil
from pathlib import Path
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from functools import wraps

app = Flask(__name__)
CORS(app)  # Permettre les requêtes CORS depuis l'extension

# Configuration
CONFIG_FILE = 'config.json'
UPLOAD_FOLDER = 'files'
ALLOWED_EXTENSIONS = {'pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif', 'txt', 
                     'zip', 'rar', 'xls', 'xlsx', 'mp4', 'avi', 'mp3'}

# Créer les dossiers nécessaires
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def load_config():
    """Charger la configuration depuis le fichier config.json"""
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, 'r') as f:
            return json.load(f)
    return {
        'auth_token': 'changez-moi-par-un-token-secret',
        'upload_folder': UPLOAD_FOLDER
    }

def save_config(config):
    """Sauvegarder la configuration"""
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)

# Charger la configuration au démarrage
config = load_config()

def token_required(f):
    """Décorateur pour protéger les routes avec authentification"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # Récupérer le token depuis le header Authorization
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                token = auth_header.split(' ')[1]  # Format: "Bearer <token>"
            except IndexError:
                return jsonify({'error': 'Format d\'authentification invalide'}), 401
        
        if not token:
            return jsonify({'error': 'Token manquant'}), 401
        
        if token != config['auth_token']:
            return jsonify({'error': 'Token invalide'}), 401
        
        return f(*args, **kwargs)
    
    return decorated

@app.route('/api/files', methods=['GET'])
@token_required
def list_files():
    """Lister les fichiers et dossiers dans un chemin donné"""
    try:
        base_dir = Path(config.get('upload_folder', UPLOAD_FOLDER))
        path_param = request.args.get('path', '')
        
        # Construire le chemin complet de manière sécurisée
        if path_param:
            # Nettoyer le chemin pour éviter les traversées de répertoire
            safe_path = Path(path_param).parts
            target_dir = base_dir
            for part in safe_path:
                if part and part != '.' and part != '..':
                    target_dir = target_dir / part
        else:
            target_dir = base_dir
        
        # Vérifier que le chemin est toujours dans le dossier de base
        try:
            target_dir.resolve().relative_to(base_dir.resolve())
        except ValueError:
            return jsonify({'error': 'Chemin invalide'}), 400
        
        if not target_dir.exists():
            return jsonify({'error': 'Chemin non trouvé'}), 404
        
        files = []
        folders = []
        
        if target_dir.exists():
            for item_path in target_dir.iterdir():
                if item_path.is_file():
                    stat = item_path.stat()
                    relative_path = item_path.relative_to(base_dir)
                    files.append({
                        'name': item_path.name,
                        'path': str(relative_path).replace('\\', '/'),
                        'size': stat.st_size,
                        'modified': stat.st_mtime,
                        'type': 'file'
                    })
                elif item_path.is_dir():
                    relative_path = item_path.relative_to(base_dir)
                    # Compter les éléments dans le dossier
                    try:
                        item_count = sum(1 for _ in item_path.iterdir())
                    except (OSError, PermissionError):
                        item_count = 0
                    folders.append({
                        'name': item_path.name,
                        'path': str(relative_path).replace('\\', '/'),
                        'type': 'folder',
                        'item_count': item_count
                    })
        
        # Trier : dossiers d'abord, puis fichiers
        folders.sort(key=lambda x: x['name'].lower())
        files.sort(key=lambda x: x['name'].lower())
        
        return jsonify({
            'success': True,
            'items': folders + files,
            'count': len(folders) + len(files),
            'current_path': str(target_dir.relative_to(base_dir)).replace('\\', '/') if target_dir != base_dir else ''
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/download', methods=['GET'])
@token_required
def download_file():
    """Télécharger un fichier spécifique par son chemin"""
    try:
        path_param = request.args.get('path', '')
        if not path_param:
            return jsonify({'error': 'Chemin manquant'}), 400
        
        base_dir = Path(config.get('upload_folder', UPLOAD_FOLDER))
        # Construire le chemin de manière sécurisée
        safe_path = Path(path_param).parts
        file_path = base_dir
        for part in safe_path:
            if part and part != '.' and part != '..':
                file_path = file_path / part
        
        # Vérifier que le chemin est dans le dossier de base
        try:
            file_path.resolve().relative_to(base_dir.resolve())
        except ValueError:
            return jsonify({'error': 'Chemin invalide'}), 400
        
        if not file_path.exists():
            return jsonify({'error': 'Fichier non trouvé'}), 404
        
        if not file_path.is_file():
            return jsonify({'error': 'Chemin invalide'}), 400
        
        return send_file(
            str(file_path),
            as_attachment=False,
            download_name=file_path.name
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/upload', methods=['POST'])
@token_required
def upload_file():
    """Uploader un fichier dans un chemin spécifique"""
    if 'file' not in request.files:
        return jsonify({'error': 'Aucun fichier fourni'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'Nom de fichier vide'}), 400
    
    # Récupérer le chemin de destination
    path_param = request.args.get('path', '')
    base_dir = Path(config.get('upload_folder', UPLOAD_FOLDER))
    
    # Construire le chemin de destination
    if path_param:
        safe_path = Path(path_param).parts
        target_dir = base_dir
        for part in safe_path:
            if part and part != '.' and part != '..':
                target_dir = target_dir / part
        
        # Vérifier que le chemin est dans le dossier de base
        try:
            target_dir.resolve().relative_to(base_dir.resolve())
        except ValueError:
            return jsonify({'error': 'Chemin invalide'}), 400
        
        if not target_dir.exists():
            target_dir.mkdir(parents=True, exist_ok=True)
    else:
        target_dir = base_dir
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        file_path = target_dir / filename
        file.save(str(file_path))
        
        return jsonify({
            'success': True,
            'message': f'Fichier "{filename}" uploadé avec succès',
            'filename': filename,
            'path': str(file_path.relative_to(base_dir)).replace('\\', '/')
        })
    
    return jsonify({'error': 'Type de fichier non autorisé'}), 400

def allowed_file(filename):
    """Vérifier si le type de fichier est autorisé"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/health', methods=['GET'])
def health_check():
    """Vérifier l'état du serveur"""
    return jsonify({
        'status': 'ok',
        'message': 'Serveur cloud personnel opérationnel'
    })

@app.route('/api/config', methods=['GET'])
@token_required
def get_config():
    """Obtenir la configuration (sans le token)"""
    return jsonify({
        'upload_folder': config.get('upload_folder', UPLOAD_FOLDER),
        'allowed_extensions': list(ALLOWED_EXTENSIONS)
    })

@app.route('/api/storage', methods=['GET'])
@token_required
def get_storage_info():
    """Obtenir les informations sur l'espace disque"""
    try:
        base_dir = Path(config.get('upload_folder', UPLOAD_FOLDER))
        
        # Calculer la taille totale utilisée
        total_size = 0
        file_count = 0
        
        if base_dir.exists():
            for item in base_dir.rglob('*'):
                if item.is_file():
                    try:
                        total_size += item.stat().st_size
                        file_count += 1
                    except (OSError, PermissionError):
                        pass
        
        # Obtenir l'espace disque total et disponible
        statvfs = shutil.disk_usage(base_dir)
        total_disk = statvfs.total
        free_disk = statvfs.free
        used_disk = total_disk - free_disk
        
        # Pourcentage utilisé du dossier files
        usage_percent = (total_size / total_disk * 100) if total_disk > 0 else 0
        
        return jsonify({
            'success': True,
            'storage': {
                'used': total_size,
                'total': total_disk,
                'free': free_disk,
                'usage_percent': round(usage_percent, 1),
                'file_count': file_count
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/search', methods=['GET'])
@token_required
def search_files():
    """Rechercher des fichiers dans tout le cloud"""
    try:
        query = request.args.get('q', '').lower().strip()
        if not query:
            return jsonify({'error': 'Requête de recherche vide'}), 400
        
        base_dir = Path(config.get('upload_folder', UPLOAD_FOLDER))
        results = []
        
        if base_dir.exists():
            for item_path in base_dir.rglob('*'):
                if item_path.is_file():
                    filename = item_path.name.lower()
                    ext = item_path.suffix.lower().lstrip('.')
                    
                    # Recherche généreuse : nom, extension, ou type
                    matches = False
                    if query in filename:
                        matches = True
                    elif query == ext or (len(query) > 2 and ext.startswith(query)):
                        matches = True
                    # Recherche par type de fichier
                    elif query == 'pdf' and ext == 'pdf':
                        matches = True
                    elif query in ['image', 'images', 'img'] and ext in ['jpg', 'jpeg', 'png', 'gif', 'webp']:
                        matches = True
                    elif query in ['document', 'documents', 'doc'] and ext in ['doc', 'docx', 'txt']:
                        matches = True
                    elif query in ['archive', 'archives', 'zip'] and ext in ['zip', 'rar']:
                        matches = True
                    # Recherche par extension complète
                    elif query in ['jpg', 'jpeg', 'png', 'gif', 'webp', 'doc', 'docx', 'txt', 'zip', 'rar']:
                        if ext == query or (query == 'jpg' and ext == 'jpeg'):
                            matches = True
                    
                    if matches:
                        stat = item_path.stat()
                        relative_path = item_path.relative_to(base_dir)
                        # Obtenir le chemin du dossier parent
                        parent_path = str(relative_path.parent).replace('\\', '/')
                        results.append({
                            'name': item_path.name,
                            'path': str(relative_path).replace('\\', '/'),
                            'parent_path': parent_path,
                            'size': stat.st_size,
                            'modified': stat.st_mtime,
                            'type': 'file'
                        })
        
        # Trier par nom
        results.sort(key=lambda x: x['name'].lower())
        
        return jsonify({
            'success': True,
            'items': results,
            'count': len(results),
            'query': query
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/delete', methods=['DELETE'])
@token_required
def delete_file():
    """Supprimer un fichier ou un dossier"""
    try:
        path_param = request.args.get('path', '')
        if not path_param:
            return jsonify({'error': 'Chemin manquant'}), 400
        
        base_dir = Path(config.get('upload_folder', UPLOAD_FOLDER))
        # Construire le chemin de manière sécurisée
        safe_path = Path(path_param).parts
        target_path = base_dir
        for part in safe_path:
            if part and part != '.' and part != '..':
                target_path = target_path / part
        
        # Vérifier que le chemin est dans le dossier de base
        try:
            target_path.resolve().relative_to(base_dir.resolve())
        except ValueError:
            return jsonify({'error': 'Chemin invalide'}), 400
        
        if not target_path.exists():
            return jsonify({'error': 'Fichier ou dossier non trouvé'}), 404
        
        # Supprimer le fichier ou le dossier
        if target_path.is_file():
            target_path.unlink()
            return jsonify({
                'success': True,
                'message': f'Fichier "{target_path.name}" supprimé avec succès'
            })
        elif target_path.is_dir():
            shutil.rmtree(target_path)
            return jsonify({
                'success': True,
                'message': f'Dossier "{target_path.name}" supprimé avec succès'
            })
        else:
            return jsonify({'error': 'Chemin invalide'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/rename', methods=['PUT'])
@token_required
def rename_file():
    """Renommer un fichier ou un dossier"""
    try:
        path_param = request.args.get('path', '')
        new_name = request.json.get('new_name', '').strip()
        
        if not path_param or not new_name:
            return jsonify({'error': 'Chemin ou nouveau nom manquant'}), 400
        
        # Sécuriser le nouveau nom
        new_name = secure_filename(new_name)
        if not new_name:
            return jsonify({'error': 'Nom de fichier invalide'}), 400
        
        base_dir = Path(config.get('upload_folder', UPLOAD_FOLDER))
        # Construire le chemin de manière sécurisée
        safe_path = Path(path_param).parts
        target_path = base_dir
        for part in safe_path:
            if part and part != '.' and part != '..':
                target_path = target_path / part
        
        # Vérifier que le chemin est dans le dossier de base
        try:
            target_path.resolve().relative_to(base_dir.resolve())
        except ValueError:
            return jsonify({'error': 'Chemin invalide'}), 400
        
        if not target_path.exists():
            return jsonify({'error': 'Fichier ou dossier non trouvé'}), 404
        
        # Construire le nouveau chemin
        new_path = target_path.parent / new_name
        
        # Vérifier que le nouveau chemin n'existe pas déjà
        if new_path.exists():
            return jsonify({'error': 'Un fichier ou dossier avec ce nom existe déjà'}), 400
        
        # Renommer
        target_path.rename(new_path)
        
        # Calculer le nouveau chemin relatif
        new_relative_path = new_path.relative_to(base_dir)
        
        return jsonify({
            'success': True,
            'message': f'Renommé en "{new_name}" avec succès',
            'old_path': str(target_path.relative_to(base_dir)).replace('\\', '/'),
            'new_path': str(new_relative_path).replace('\\', '/')
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("=" * 50)
    print("☁️  Serveur Cloud Personnel")
    print("=" * 50)
    print(f"📁 Dossier de fichiers: {os.path.abspath(config.get('upload_folder', UPLOAD_FOLDER))}")
    print(f"🔑 Token actuel: {config['auth_token']}")
    print("\n⚠️  IMPORTANT: Changez le token dans config.json pour la production!")
    print("=" * 50)
    print("\n🚀 Serveur démarré sur http://localhost:5000")
    print("📡 API disponible sur http://localhost:5000/api/")
    print("\nAppuyez sur Ctrl+C pour arrêter\n")
    
    app.run(host='0.0.0.0', port=5000, debug=True)

