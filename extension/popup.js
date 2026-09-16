// Configuration et état
let config = {
  cloudUrl: '',
  authToken: ''
};

let currentPath = '';
let lastSyncTime = null;
let syncInProgress = false;
let allFiles = []; // Tous les fichiers pour la recherche
let isSearchMode = false;
let searchQuery = '';
let viewMode = 'list'; // 'list' ou 'grid'
let darkMode = false;

// Éléments DOM
const configSection = document.getElementById('config-section');
const filesSection = document.getElementById('files-section');
const cloudUrlInput = document.getElementById('cloud-url');
const authTokenInput = document.getElementById('auth-token');
const saveConfigBtn = document.getElementById('save-config');
const logoutBtn = document.getElementById('logout');
const syncBtn = document.getElementById('sync-btn');
const syncIndicator = document.getElementById('sync-indicator');
const filesList = document.getElementById('files-list');
const breadcrumb = document.getElementById('breadcrumb');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const configStatus = document.getElementById('config-status');
const toast = document.getElementById('toast');
const storageProgress = document.getElementById('storage-progress');
const previewModal = document.getElementById('preview-modal');
const previewTitle = document.getElementById('preview-title');
const previewBody = document.getElementById('preview-body');
const previewClose = document.getElementById('preview-close');
const storagePercent = document.getElementById('storage-percent');
const searchInput = document.getElementById('search-input');
const searchClear = document.getElementById('search-clear');
const viewToggle = document.getElementById('view-toggle');
const viewGridIcon = document.getElementById('view-grid-icon');
const viewListIcon = document.getElementById('view-list-icon');
const themeToggle = document.getElementById('theme-toggle');
const themeLightIcon = document.getElementById('theme-light-icon');
const themeDarkIcon = document.getElementById('theme-dark-icon');

// Initialisation
async function init() {
  await loadConfig();
  updateUI();
  setupEventListeners();
  checkUploadResult();
}

// Vérifier si un upload s'est terminé pendant que le popup était fermé
async function checkUploadResult() {
  const stored = await browser.storage.local.get('uploadResult');
  if (!stored.uploadResult) return;
  const { done, errors, timestamp } = stored.uploadResult;
  // Ignorer les résultats de plus de 30 secondes
  if (Date.now() - timestamp > 30000) {
    await browser.storage.local.remove('uploadResult');
    return;
  }
  await browser.storage.local.remove('uploadResult');
  if (done > 0) {
    showToast(`${done} fichier(s) uploadé(s)`, 'success');
    loadFiles();
    loadStorageInfo();
  }
}

// Configurer les event listeners
function setupEventListeners() {
  // Recherche
  if (searchInput) {
    searchInput.addEventListener('input', handleSearch);
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        clearSearch();
      }
    });
  }
  
  if (searchClear) {
    searchClear.addEventListener('click', clearSearch);
  }
  
  // Toggle vue grid/list
  if (viewToggle) {
    viewToggle.addEventListener('click', toggleViewMode);
  }
  
  // Toggle mode sombre
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleDarkMode);
  }
  
  // Charger le mode de vue sauvegardé
  loadViewMode();
  
  // Charger le mode sombre sauvegardé
  loadDarkMode();
}

// Charger la configuration depuis le stockage
async function loadConfig() {
  const stored = await browser.storage.local.get(['cloudUrl', 'authToken', 'lastSyncTime', 'viewMode', 'darkMode']);
  config.cloudUrl = stored.cloudUrl || '';
  config.authToken = stored.authToken || '';
  lastSyncTime = stored.lastSyncTime || null;
  viewMode = stored.viewMode || 'list';
  darkMode = stored.darkMode || false;
  cloudUrlInput.value = config.cloudUrl;
  authTokenInput.value = config.authToken;
}

// Charger le mode de vue
function loadViewMode() {
  if (viewMode === 'grid') {
    filesList.classList.add('grid-view');
    if (viewGridIcon) viewGridIcon.classList.add('hidden');
    if (viewListIcon) viewListIcon.classList.remove('hidden');
  } else {
    filesList.classList.remove('grid-view');
    if (viewGridIcon) viewGridIcon.classList.remove('hidden');
    if (viewListIcon) viewListIcon.classList.add('hidden');
  }
}

// Basculer entre vue grid et list
function toggleViewMode() {
  viewMode = viewMode === 'list' ? 'grid' : 'list';
  filesList.classList.toggle('grid-view', viewMode === 'grid');
  
  if (viewMode === 'grid') {
    if (viewGridIcon) viewGridIcon.classList.add('hidden');
    if (viewListIcon) viewListIcon.classList.remove('hidden');
  } else {
    if (viewGridIcon) viewGridIcon.classList.remove('hidden');
    if (viewListIcon) viewListIcon.classList.add('hidden');
  }
  
  // Sauvegarder la préférence
  browser.storage.local.set({ viewMode });
  
  // Recharger l'affichage
  if (isSearchMode && searchQuery) {
    performSearch(searchQuery);
  } else {
    loadFiles();
  }
}

// Charger le mode sombre
function loadDarkMode() {
  if (darkMode) {
    document.body.classList.add('dark-mode');
    if (themeLightIcon) themeLightIcon.classList.add('hidden');
    if (themeDarkIcon) themeDarkIcon.classList.remove('hidden');
  } else {
    document.body.classList.remove('dark-mode');
    if (themeLightIcon) themeLightIcon.classList.remove('hidden');
    if (themeDarkIcon) themeDarkIcon.classList.add('hidden');
  }
}

// Basculer entre mode clair et sombre
function toggleDarkMode() {
  darkMode = !darkMode;
  document.body.classList.toggle('dark-mode', darkMode);
  
  if (darkMode) {
    if (themeLightIcon) themeLightIcon.classList.add('hidden');
    if (themeDarkIcon) themeDarkIcon.classList.remove('hidden');
  } else {
    if (themeLightIcon) themeLightIcon.classList.remove('hidden');
    if (themeDarkIcon) themeDarkIcon.classList.add('hidden');
  }
  
  // Sauvegarder la préférence
  browser.storage.local.set({ darkMode });
}

// Sauvegarder la configuration
async function saveConfig() {
  config.cloudUrl = cloudUrlInput.value.trim();
  config.authToken = authTokenInput.value.trim();

  if (!config.cloudUrl || !config.authToken) {
    showStatus(configStatus, 'Veuillez remplir tous les champs', 'error');
    return;
  }

  config.cloudUrl = config.cloudUrl.replace(/\/$/, '');

  await browser.storage.local.set({
    cloudUrl: config.cloudUrl,
    authToken: config.authToken
  });

  showStatus(configStatus, 'Configuration enregistrée !', 'success');
  updateUI();
}

// Mettre à jour l'interface
function updateUI() {
  const hasConfig = config.cloudUrl && config.authToken;

  if (!hasConfig) {
    configSection.classList.remove('hidden');
    filesSection.classList.add('hidden');
  } else {
    configSection.classList.add('hidden');
    filesSection.classList.remove('hidden');
    currentPath = '';
    loadFiles();
    loadStorageInfo();
    updateSyncStatus();
  }
}


// Charger la liste des fichiers
async function loadFiles() {
  if (!config.cloudUrl || !config.authToken) {
    return;
  }

  loading.classList.remove('hidden');
  error.classList.add('hidden');
  filesList.innerHTML = '';

  try {
    const url = currentPath 
      ? `${config.cloudUrl}/api/files?path=${encodeURIComponent(currentPath)}`
      : `${config.cloudUrl}/api/files`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.authToken}`
      }
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Token invalide. Vérifiez votre configuration.');
      }
      throw new Error(`Erreur ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const items = data.items || [];
    allFiles = items; // Stocker pour la recherche
    updateBreadcrumb(data.current_path || '');
    displayFiles(items);
    lastSyncTime = Date.now();
    await browser.storage.local.set({ lastSyncTime });
    updateSyncStatus();
  } catch (err) {
    showError(err.message);
  } finally {
    loading.classList.add('hidden');
  }
}

// Mettre à jour le fil d'Ariane
function updateBreadcrumb(path) {
  if (!path) {
    breadcrumb.innerHTML = '<button class="breadcrumb-item" data-path="">Accueil</button>';
    return;
  }

  const parts = path.split('/').filter(p => p);
  breadcrumb.innerHTML = '<button class="breadcrumb-item" data-path="">Accueil</button>';
  
  let currentPathParts = [];
  parts.forEach((part, index) => {
    currentPathParts.push(part);
    const itemPath = currentPathParts.join('/');
    const isLast = index === parts.length - 1;
    breadcrumb.innerHTML += `<button class="breadcrumb-item" data-path="${escapeHtml(itemPath)}" ${isLast ? '' : ''}>${escapeHtml(part)}</button>`;
  });

  // Ajouter les event listeners
  breadcrumb.querySelectorAll('.breadcrumb-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const path = btn.dataset.path || '';
      navigateToPath(path);
    });
  });
}

// Naviguer vers un chemin
function navigateToPath(path) {
  currentPath = path;
  loadFiles();
}

// Vérifier si un fichier est une image (défini avant displayFiles)
function isImageFile(filename) {
  const ext = filename.split('.').pop()?.toLowerCase();
  return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
}

// Afficher les fichiers
function displayFiles(items, isSearchResult = false) {
  if (items.length === 0) {
    filesList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M16 13H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M16 17H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M10 9H9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </div>
        <p>Aucun fichier disponible</p>
      </div>
    `;
    return;
  }

  const isGridView = viewMode === 'grid';
  
  filesList.innerHTML = items.map(item => {
    const isFolder = item.type === 'folder';
    const icon = isFolder ? getFolderIcon() : getFileIcon(item.name);
    const size = item.size ? formatFileSize(item.size) : '';
    const folderClass = isFolder ? 'folder-item' : '';
    const itemCount = isFolder && item.item_count !== undefined ? item.item_count : null;
    
    // Vérifier si c'est une image
    const isImage = !isFolder && isImageFile(item.name);
    const isCompressed = !isFolder && item.name.includes('_compressed');
    
    // En mode grid, afficher une prévisualisation pour les images
    const previewImage = isGridView && isImage 
      ? `<div class="file-preview" data-src="${config.cloudUrl}/api/download?path=${encodeURIComponent(item.path)}" data-token="${config.authToken}"></div>`
      : '';
    
    // Compter le nombre de boutons pour les fichiers
    let buttonCount = 0;
    if (!isFolder) {
      buttonCount = 4; // Supprimer, Copier, Prévisualiser, Renommer
      if (isImage && !isCompressed) buttonCount++; // Compresser
      buttonCount++; // Insérer
    }
    
    return `
      <div class="file-item ${folderClass} ${isCompressed ? 'compressed-file' : ''} ${isGridView ? 'grid-item' : ''}" data-path="${escapeHtml(item.path)}" data-type="${item.type}" ${item.parent_path ? `data-parent-path="${escapeHtml(item.parent_path)}"` : ''} ${item.public_url ? `data-public-url="${escapeHtml(item.public_url)}"` : ''}>
        ${isGridView && previewImage ? `
          <div class="file-preview-wrapper">
            ${previewImage}
        ` : isGridView && !isFolder ? `
          <div class="file-preview-wrapper">
            <div class="file-preview-wrapper-icon">
              <div class="file-icon-grid">${icon}</div>
            </div>
        ` : ''}
        ${!isGridView ? `<div class="file-icon">${icon}</div>` : ''}
        <div class="file-info">
          <div class="file-name">
            ${escapeHtml(item.name)}
            ${isCompressed ? '<span class="compressed-badge">Compressé</span>' : ''}
          </div>
          ${!isGridView ? `
          <div class="file-size">
            ${isFolder && itemCount !== null 
              ? `${itemCount} ${itemCount === 1 ? 'élément' : 'éléments'}` 
              : size || ''}
          </div>
          ` : ''}
        </div>
        ${!isFolder ? `
          <div class="file-actions" data-button-count="${buttonCount}">
            <!-- 1. Poubelle (Supprimer) -->
            <button class="file-action file-action-danger" data-path="${escapeHtml(item.path)}" data-action="delete" title="Supprimer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 6H5H21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <!-- 2. Copier l'URL publique -->
            <button class="file-action" data-path="${escapeHtml(item.path)}" data-action="copy" data-public-url="${escapeHtml(item.public_url || '')}" title="Copier l'URL publique">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2.89543 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <!-- 3. Œil (Prévisualiser) -->
            <button class="file-action" data-path="${escapeHtml(item.path)}" data-action="preview" title="Prévisualiser">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M1 12S5 4 12 4S23 12 23 12S19 20 12 20S1 12 1 12Z" stroke="currentColor" stroke-width="2"/>
                <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>
              </svg>
            </button>
            <!-- 4. Crayon (Renommer) -->
            <button class="file-action" data-path="${escapeHtml(item.path)}" data-action="rename" title="Renommer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M18.5 2.5C18.8978 2.10217 19.4374 1.87868 20 1.87868C20.5626 1.87868 21.1022 2.10217 21.5 2.5C21.8978 2.89782 22.1213 3.43739 22.1213 4C22.1213 4.56261 21.8978 5.10217 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <!-- 5. Compresser (si applicable) -->
            ${isImage && !isCompressed ? `
            <button class="file-action" data-path="${escapeHtml(item.path)}" data-action="compress" title="Compresser le fichier">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M21 16V8C20.9996 7.64928 20.9071 7.30481 20.7315 7.00116C20.556 6.69751 20.3037 6.44536 20 6.27L13 2.27C12.696 2.09446 12.3511 2.00205 12 2C11.6489 2.00205 11.304 2.09446 11 2.27L4 6.27C3.69626 6.44536 3.44398 6.69751 3.26846 7.00116C3.09294 7.30481 3.00036 7.64928 3 8V16C3.00036 16.3507 3.09294 16.6952 3.26846 16.9988C3.44398 17.3025 3.69626 17.5546 4 17.73L11 21.73C11.304 21.9055 11.6489 21.9979 12 22C12.3511 21.9979 12.696 21.9055 13 21.73L20 17.73C20.3037 17.5546 20.556 17.3025 20.7315 16.9988C20.9071 16.6952 20.9996 16.3507 21 16Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M12 22V12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            ` : ''}
            <!-- 6. Flèche vers le bas (Insérer) -->
            <button class="file-action file-action-primary" data-path="${escapeHtml(item.path)}" title="Insérer dans le site">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 5V19M12 19L19 12M12 19L5 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        ` : ''}
        ${isGridView && (previewImage || !isFolder) ? `
          </div>
        ` : ''}
        ${isFolder ? `
          <div class="file-actions">
            <button class="file-action file-action-danger" data-path="${escapeHtml(item.path)}" data-action="delete" data-type="folder" title="Supprimer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 6H5H21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');

  // Event listeners pour les fichiers et dossiers
  document.querySelectorAll('.file-item').forEach(item => {
    const itemPath = item.dataset.path;
    const itemType = item.dataset.type;
    
    // Clic sur la ligne = copie le path (pour les fichiers) ou navigation (pour les dossiers)
    item.addEventListener('click', (e) => {
      // Ne pas déclencher si on clique sur un bouton
      if (e.target.closest('.file-action')) {
        return;
      }
      
      if (itemType === 'folder') {
        navigateToPath(itemPath);
      } else {
        // En mode recherche, naviguer vers le fichier
        if (isSearchMode) {
          // Trouver l'item dans les résultats de recherche
          const searchResults = Array.from(document.querySelectorAll('.file-item')).map(el => ({
            path: el.dataset.path,
            parentPath: el.dataset.parentPath
          }));
          const item = searchResults.find(f => f.path === itemPath);
          
          if (item && item.parentPath) {
            navigateToPath(item.parentPath);
            // Attendre un peu puis copier le path
            setTimeout(() => {
              copyToClipboard(itemPath);
            }, 300);
          } else {
            copyToClipboard(itemPath);
          }
        } else {
          copyToClipboard(itemPath);
        }
      }
    });
  });

  // Event listeners pour les boutons
  document.querySelectorAll('.file-action').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const path = btn.dataset.path;
      const action = btn.dataset.action;
      
      if (action === 'preview') {
        previewFile(path);
      } else if (action === 'compress') {
        compressFile(path);
      } else if (action === 'delete') {
        deleteFile(path, btn.dataset.type === 'folder');
      } else if (action === 'rename') {
        renameFile(path);
      } else if (action === 'copy') {
        const publicUrl = btn.dataset.publicUrl;
        if (publicUrl) {
          copyToClipboard(publicUrl, 'URL publique copiée !');
        } else {
          // Pas encore d'URL publique : la créer via /api/publish
          try {
            const r = await fetch(`${config.cloudUrl}/api/publish`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${config.authToken}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ path })
            });
            if (r.ok) {
              const d = await r.json();
              copyToClipboard(d.public_url, 'URL publique créée et copiée !');
              loadFiles();
            } else {
              copyToClipboard(path, 'Chemin copié');
            }
          } catch { copyToClipboard(path, 'Chemin copié'); }
        }
      } else {
        injectFile(path);
      }
    });
  });
  
  // Charger les prévisualisations d'images en mode grid
  if (isGridView) {
    document.querySelectorAll('.file-preview').forEach(preview => {
      const src = preview.dataset.src;
      const token = preview.dataset.token;
      if (src && token) {
        // Charger l'image avec authentification
        fetch(src, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        .then(response => response.blob())
        .then(blob => {
          const url = URL.createObjectURL(blob);
          preview.style.backgroundImage = `url('${url}')`;
        })
        .catch(err => {
          console.error('Erreur chargement prévisualisation:', err);
        });
      }
    });
    
    // Positionner les boutons dans le wrapper de prévisualisation
    document.querySelectorAll('.file-preview-wrapper').forEach(wrapper => {
      const fileItem = wrapper.closest('.file-item');
      const actions = fileItem?.querySelector('.file-actions');
      if (actions && wrapper) {
        wrapper.appendChild(actions);
      }
    });
  }
}

// Recherche de fichiers
async function handleSearch(e) {
  const query = e.target.value.trim().toLowerCase();
  searchQuery = query;
  
  if (query.length === 0) {
    clearSearch();
    return;
  }
  
  // Afficher le bouton clear
  if (searchClear) {
    searchClear.classList.remove('hidden');
  }
  
  // Délai pour éviter trop de requêtes
  clearTimeout(handleSearch.timeout);
  handleSearch.timeout = setTimeout(async () => {
    await performSearch(query);
  }, 300);
}

// Effectuer la recherche
async function performSearch(query) {
  if (!config.cloudUrl || !config.authToken) {
    return;
  }
  
  loading.classList.remove('hidden');
  error.classList.add('hidden');
  filesList.innerHTML = '';
  isSearchMode = true;
  
  try {
    const response = await fetch(`${config.cloudUrl}/api/search?q=${encodeURIComponent(query)}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.authToken}`
      }
    });
    
    if (!response.ok) {
      throw new Error(`Erreur ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    const items = data.items || [];
    
    // Stocker les résultats pour la navigation
    allFiles = items;
    
    // Afficher les résultats avec indication de recherche
    if (items.length === 0) {
      filesList.innerHTML = `
        <div class="empty-state">
          <p>Aucun résultat pour "${escapeHtml(query)}"</p>
        </div>
      `;
    } else {
      // Ajouter une indication que c'est une recherche
      breadcrumb.innerHTML = `
        <button class="breadcrumb-item" data-path="">Accueil</button>
        <span class="breadcrumb-separator">/</span>
        <span class="breadcrumb-item breadcrumb-search">Recherche: "${escapeHtml(query)}" (${items.length})</span>
      `;
      
      // Ajouter les event listeners pour le breadcrumb
      breadcrumb.querySelectorAll('.breadcrumb-item').forEach(btn => {
        if (btn.dataset.path !== undefined) {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            clearSearch();
          });
        }
      });
      
      displayFiles(items, true);
    }
  } catch (err) {
    showError(err.message);
  } finally {
    loading.classList.add('hidden');
  }
}

// Effacer la recherche
function clearSearch() {
  if (searchInput) {
    searchInput.value = '';
  }
  if (searchClear) {
    searchClear.classList.add('hidden');
  }
  searchQuery = '';
  isSearchMode = false;
  // Ne pas réinitialiser currentPath, on reste dans le dossier actuel
  // Recharger les fichiers pour revenir au comportement par défaut
  loadFiles();
}

// Appliquer les filtres aux items
function applyFiltersToItems(items) {
  let filtered = [...items];
  
  // Filtre par type
  if (filterType) {
    filtered = filtered.filter(item => {
      const ext = item.name.split('.').pop()?.toLowerCase();
      if (filterType === 'image') {
        return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
      } else if (filterType === 'document') {
        return ['doc', 'docx', 'txt'].includes(ext);
      } else if (filterType === 'pdf') {
        return ext === 'pdf';
      } else if (filterType === 'archive') {
        return ['zip', 'rar'].includes(ext);
      } else if (filterType === 'other') {
        const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        const docExts = ['doc', 'docx', 'txt'];
        const archiveExts = ['zip', 'rar'];
        return !imageExts.includes(ext) && !docExts.includes(ext) && ext !== 'pdf' && !archiveExts.includes(ext);
      }
      return true;
    });
  }
  
  // Filtre par taille
  if (filterSize && filterSize !== '') {
    filtered = filtered.filter(item => {
      const size = item.size || 0;
      const sizeMB = size / (1024 * 1024);
      if (filterSize === 'small') {
        return sizeMB < 1;
      } else if (filterSize === 'medium') {
        return sizeMB >= 1 && sizeMB <= 10;
      } else if (filterSize === 'large') {
        return sizeMB > 10;
      }
      return true;
    });
  }
  
  return filtered;
}

// Appliquer les filtres (désactivé - les filtres ont été retirés)
function applyFilters() {
  // Fonction désactivée - les filtres ont été retirés
}

// Supprimer un fichier
async function deleteFile(path, isFolder = false) {
  const itemType = isFolder ? 'dossier' : 'fichier';
  if (!confirm(`Êtes-vous sûr de vouloir supprimer ce ${itemType} ?`)) {
    return;
  }
  
  try {
    const response = await fetch(`${config.cloudUrl}/api/delete?path=${encodeURIComponent(path)}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${config.authToken}`
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Erreur lors de la suppression');
    }
    
    showToast(`${itemType.charAt(0).toUpperCase() + itemType.slice(1)} supprimé`, 'success');
    
    // Recharger la liste
    if (isSearchMode) {
      performSearch(searchQuery);
    } else {
      loadFiles();
    }
    loadStorageInfo();
  } catch (err) {
    showToast(`Erreur: ${err.message}`, 'error');
  }
}

// Renommer un fichier
async function renameFile(path) {
  const currentName = path.split('/').pop();
  const newName = prompt(`Renommer le fichier:\n\nNom actuel: ${currentName}\n\nNouveau nom:`, currentName);
  
  if (!newName || newName.trim() === '' || newName === currentName) {
    return;
  }
  
  try {
    const response = await fetch(`${config.cloudUrl}/api/rename`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${config.authToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ old_path: path, new_name: newName.trim() })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Erreur lors du renommage');
    }
    
    showToast('Fichier renommé', 'success');
    
    // Recharger la liste
    if (isSearchMode) {
      performSearch(searchQuery);
    } else {
      loadFiles();
    }
  } catch (err) {
    showToast(`Erreur: ${err.message}`, 'error');
  }
}

// Copier dans le presse-papier avec toast discret
async function copyToClipboard(text, message = 'Copié !') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message, 'success');
  } catch (err) {
    // Fallback pour les navigateurs qui ne supportent pas l'API Clipboard
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast(message, 'success');
    } catch (e) {
      showToast('Erreur lors de la copie', 'error');
    }
    document.body.removeChild(textarea);
  }
}

// Afficher un toast discret
function showToast(message, type = 'success') {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.classList.add('hidden');
    }, 300);
  }, 2000);
}

// Prévisualiser un fichier
async function previewFile(filePath) {
  try {
    const filename = filePath.split('/').pop();
    const ext = filename.split('.').pop()?.toLowerCase();
    
    previewTitle.textContent = filename;
    previewBody.innerHTML = '<div class="loading">Chargement...</div>';
    previewModal.classList.remove('hidden');
    
    const response = await fetch(`${config.cloudUrl}/api/download?path=${encodeURIComponent(filePath)}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.authToken}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors du chargement');
    }
    
    // Images
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      previewBody.innerHTML = `<img src="${url}" alt="${escapeHtml(filename)}" />`;
    }
    // PDF
    else if (ext === 'pdf') {
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      previewBody.innerHTML = `<iframe src="${url}" type="application/pdf"></iframe>`;
    }
    // Fichiers texte
    else if (['txt', 'md', 'json', 'xml', 'csv', 'log'].includes(ext)) {
      const text = await response.text();
      previewBody.innerHTML = `<pre>${escapeHtml(text)}</pre>`;
    }
    // Autres fichiers
    else {
      previewBody.innerHTML = `
        <div style="text-align: center; padding: 40px; color: #6b7280;">
          <p>Prévisualisation non disponible pour ce type de fichier</p>
          <p style="font-size: 12px; margin-top: 8px;">Type: ${ext || 'inconnu'}</p>
        </div>
      `;
    }
  } catch (err) {
    previewBody.innerHTML = `
      <div style="text-align: center; padding: 40px; color: #ef4444;">
        <p>Erreur lors du chargement</p>
        <p style="font-size: 12px; margin-top: 8px;">${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

// Fermer la prévisualisation
previewClose.addEventListener('click', () => {
  previewModal.classList.add('hidden');
  previewBody.innerHTML = '';
  // Libérer les URLs d'objets
  previewBody.querySelectorAll('img, iframe').forEach(el => {
    if (el.src && el.src.startsWith('blob:')) {
      URL.revokeObjectURL(el.src);
    }
  });
});

// Fermer en cliquant sur l'overlay
previewModal.querySelector('.preview-overlay').addEventListener('click', () => {
  previewClose.click();
});

// Compresser un fichier
async function compressFile(filePath) {
  try {
    const filename = filePath.split('/').pop();
    const ext = filename.split('.').pop()?.toLowerCase();
    
    // Vérifier si le fichier est une image
    if (!isImageFile(filename)) {
      showToast('La compression est disponible uniquement pour les images', 'error');
      return;
    }
    
    showToast('Compression en cours...', 'info');
    
    // Télécharger le fichier
    const response = await fetch(`${config.cloudUrl}/api/download?path=${encodeURIComponent(filePath)}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.authToken}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors du téléchargement');
    }
    
    const originalBlob = await response.blob();
    const originalSize = originalBlob.size;
    
    // Compresser l'image
    const compressedBlob = await compressImage(originalBlob, filename);
    const compressedSize = compressedBlob.size;
    
    // Calculer la réduction
    let reduction = 0;
    if (compressedSize < originalSize) {
      reduction = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
    }
    
    // Si la compression n'a pas réduit la taille significativement, essayer avec une qualité encore plus basse
    if (compressedSize >= originalSize * 0.95) {
      // Essayer avec une qualité encore plus agressive
      const moreCompressedBlob = await compressImageAggressive(originalBlob, filename);
      const moreCompressedSize = moreCompressedBlob.size;
      
      if (moreCompressedSize < originalSize) {
        // Utiliser la version plus compressée
        const finalReduction = ((originalSize - moreCompressedSize) / originalSize * 100).toFixed(1);
        await saveCompressedFile(moreCompressedBlob, filePath, filename, finalReduction);
        return;
      } else {
        // Si même avec compression agressive ça ne fonctionne pas, sauvegarder quand même
        // (peut-être que l'image est déjà très optimisée ou très petite)
        const smallReduction = originalSize > moreCompressedSize 
          ? ((originalSize - moreCompressedSize) / originalSize * 100).toFixed(1)
          : '0';
        showToast(`Fichier créé (réduction: ${smallReduction}%)`, 'info');
        await saveCompressedFile(moreCompressedBlob, filePath, filename, smallReduction);
        return;
      }
    }
    
    // Sauvegarder le fichier compressé
    await saveCompressedFile(compressedBlob, filePath, filename, reduction);
    
  } catch (err) {
    showToast(`Erreur: ${err.message}`, 'error');
  }
}

// Sauvegarder le fichier compressé
async function saveCompressedFile(compressedBlob, filePath, filename, reduction) {
  // Créer un nouveau fichier avec le même nom mais compressé
  const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
  const compressedFilename = `${nameWithoutExt}_compressed.jpg`;
  
  // Construire le chemin de destination (même dossier que l'original)
  const pathParts = filePath.split('/');
  pathParts.pop(); // Enlever le nom de fichier
  
  // Uploader le fichier compressé sur le serveur
  const formData = new FormData();
  formData.append('file', compressedBlob, compressedFilename);
  
  const uploadResponse = await fetch(`${config.cloudUrl}/api/upload?path=${encodeURIComponent(pathParts.join('/') || '')}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.authToken}`
    },
    body: formData
  });
  
  if (!uploadResponse.ok) {
    const errorData = await uploadResponse.json();
    throw new Error(errorData.error || 'Erreur lors de l\'upload');
  }
  
  showToast(`Fichier compressé créé (-${reduction}%)`, 'success');
  
  // Recharger la liste des fichiers pour afficher le nouveau fichier
  setTimeout(() => {
    loadFiles();
    loadStorageInfo();
  }, 500);
}

// Compression agressive (qualité très basse)
function compressImageAggressive(blob, filename) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    img.onerror = () => reject(new Error('Erreur lors du chargement de l\'image'));
    
    img.onload = () => {
      // Dimensions maximales plus petites pour compression agressive
      const maxWidth = 1200;
      const maxHeight = 1200;
      
      let width = img.width;
      let height = img.height;
      
      // Redimensionner de manière plus agressive
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      } else if (width > 800 || height > 800) {
        const ratio = Math.min(800 / width, 800 / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      
      canvas.width = width;
      canvas.height = height;
      
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);
      
      // Toujours JPEG avec qualité très basse
      canvas.toBlob(
        (compressedBlob) => {
          if (compressedBlob) {
            URL.revokeObjectURL(img.src);
            resolve(compressedBlob);
          } else {
            URL.revokeObjectURL(img.src);
            reject(new Error('Erreur lors de la compression'));
          }
        },
        'image/jpeg',
        0.45 // Qualité très agressive (45%)
      );
    };
    
    const url = URL.createObjectURL(blob);
    img.src = url;
  });
}
    

// Compresser une image
function compressImage(blob, filename) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    img.onerror = () => reject(new Error('Erreur lors du chargement de l\'image'));
    
    img.onload = () => {
      // Dimensions maximales (1600px pour une meilleure compression)
      const maxWidth = 1600;
      const maxHeight = 1600;
      
      let width = img.width;
      let height = img.height;
      const originalWidth = width;
      const originalHeight = height;
      
      // Toujours redimensionner pour forcer la compression
      // Si l'image est très grande, redimensionner agressivement
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      } else if (width > 1200 || height > 1200) {
        // Redimensionner même si < 1600px pour améliorer la compression
        const ratio = Math.min(1200 / width, 1200 / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      } else if (width > 800 || height > 800) {
        // Redimensionner même les images moyennes pour améliorer la compression
        const ratio = Math.min(800 / width, 800 / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      } else if (width > 600 || height > 600) {
        // Redimensionner même les petites images pour améliorer la compression
        const ratio = Math.min(600 / width, 600 / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      
      canvas.width = width;
      canvas.height = height;
      
      // Améliorer la qualité de rendu
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Dessiner l'image redimensionnée
      ctx.drawImage(img, 0, 0, width, height);
      
      // Déterminer le type de sortie - toujours JPEG pour une meilleure compression
      const ext = filename.split('.').pop()?.toLowerCase();
      let mimeType = 'image/jpeg';
      // Qualité agressive pour forcer la compression (0.55 = 55% de qualité)
      // Plus bas = plus de compression mais moins de qualité
      let quality = 0.55;
      
      // Pour les PNG, vérifier la transparence
      if (ext === 'png') {
        try {
          const imageData = ctx.getImageData(0, 0, Math.min(width, 100), Math.min(height, 100));
          const hasTransparency = Array.from(imageData.data).some((val, idx) => idx % 4 === 3 && val < 255);
          
          if (hasTransparency) {
            // Garder PNG mais avec compression
            mimeType = 'image/png';
            quality = 0.8;
          } else {
            // Convertir en JPEG pour une meilleure compression
            mimeType = 'image/jpeg';
            quality = 0.55;
          }
        } catch (e) {
          // En cas d'erreur, convertir en JPEG
          mimeType = 'image/jpeg';
          quality = 0.55;
        }
      }
      
      // Convertir en blob avec compression agressive
      canvas.toBlob(
        (compressedBlob) => {
          if (compressedBlob) {
            // Libérer l'URL de l'objet
            URL.revokeObjectURL(img.src);
            resolve(compressedBlob);
          } else {
            URL.revokeObjectURL(img.src);
            reject(new Error('Erreur lors de la compression'));
          }
        },
        mimeType,
        quality
      );
    };
    
    // Charger l'image
    const url = URL.createObjectURL(blob);
    img.src = url;
  });
}

// Obtenir l'icône de dossier
function getFolderIcon() {
  return '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 7V5C3 3.89543 3.89543 3 5 3H9L11 5H19C20.1046 5 21 5.89543 21 7V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V7Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 7H21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
}

// Obtenir l'icône selon l'extension avec couleur spécifique
function getFileIcon(filename) {
  const ext = filename.split('.').pop()?.toLowerCase();
  const iconMap = {
    'pdf': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8 14H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'doc': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 13H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 17H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    'docx': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 13H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 17H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    'jpg': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" stroke-width="2"/><path d="M21 15L16 10L5 21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'jpeg': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" stroke-width="2"/><path d="M21 15L16 10L5 21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'png': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" stroke-width="2"/><path d="M21 15L16 10L5 21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'gif': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" stroke-width="2"/><path d="M21 15L16 10L5 21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'zip': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 16V8C20.9996 7.64928 20.9071 7.30481 20.7315 7.00116C20.556 6.69751 20.3037 6.44536 20 6.27L13 2.27C12.696 2.09446 12.3511 2.00205 12 2C11.6489 2.00205 11.304 2.09446 11 2.27L4 6.27C3.69626 6.44536 3.44398 6.69751 3.26846 7.00116C3.09294 7.30481 3.00036 7.64928 3 8V16C3.00036 16.3507 3.09294 16.6952 3.26846 16.9988C3.44398 17.3025 3.69626 17.5546 4 17.73L11 21.73C11.304 21.9055 11.6489 21.9979 12 22C12.3511 21.9979 12.696 21.9055 13 21.73L20 17.73C20.3037 17.5546 20.556 17.3025 20.7315 16.9988C20.9071 16.6952 20.9996 16.3507 21 16Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.27 6.96L12 12L20.73 6.96" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 22V12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'rar': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 16V8C20.9996 7.64928 20.9071 7.30481 20.7315 7.00116C20.556 6.69751 20.3037 6.44536 20 6.27L13 2.27C12.696 2.09446 12.3511 2.00205 12 2C11.6489 2.00205 11.304 2.09446 11 2.27L4 6.27C3.69626 6.44536 3.44398 6.69751 3.26846 7.00116C3.09294 7.30481 3.00036 7.64928 3 8V16C3.00036 16.3507 3.09294 16.6952 3.26846 16.9988C3.44398 17.3025 3.69626 17.5546 4 17.73L11 21.73C11.304 21.9055 11.6489 21.9979 12 22C12.3511 21.9979 12.696 21.9055 13 21.73L20 17.73C20.3037 17.5546 20.556 17.3025 20.7315 16.9988C20.9071 16.6952 20.9996 16.3507 21 16Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.27 6.96L12 12L20.73 6.96" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 22V12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'txt': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 13H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 17H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    'xls': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 13L10 15L12 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 17H12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    'xlsx': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 13L10 15L12 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 17H12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    'mp4': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 10L21 7V17L15 14V10Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3" y="5" width="12" height="14" rx="2" stroke="currentColor" stroke-width="2"/></svg>',
    'avi': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 10L21 7V17L15 14V10Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3" y="5" width="12" height="14" rx="2" stroke="currentColor" stroke-width="2"/></svg>',
    'mp3': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 18V5L21 3V16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="16" r="3" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="16" r="3" stroke="currentColor" stroke-width="2"/></svg>',
  };
  return iconMap[ext] || iconMap['pdf'];
}

// Formater la taille de fichier
function formatFileSize(bytes) {
  if (!bytes) return 'Taille inconnue';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Échapper HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Charger les informations de stockage
async function loadStorageInfo() {
  if (!config.cloudUrl || !config.authToken) {
    return;
  }

  try {
    const response = await fetch(`${config.cloudUrl}/api/storage`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.authToken}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      const percent = parseFloat(data.storage.usage_percent) || 0;
      storageProgress.style.width = `${Math.min(percent, 100)}%`;
      storagePercent.textContent = `${percent.toFixed(1)}%`;
    }
  } catch (err) {
    // Ignorer les erreurs silencieusement
  }
}

// Mettre à jour le statut de synchronisation
function updateSyncStatus() {
  if (!lastSyncTime) {
    syncIndicator.classList.add('outdated');
    syncIndicator.classList.remove('syncing');
    return;
  }

  const timeSinceSync = Date.now() - lastSyncTime;
  const fiveMinutes = 5 * 60 * 1000;

  if (syncInProgress) {
    syncIndicator.classList.add('syncing');
    syncIndicator.classList.remove('outdated');
  } else if (timeSinceSync > fiveMinutes) {
    syncIndicator.classList.add('outdated');
    syncIndicator.classList.remove('syncing');
  } else {
    syncIndicator.classList.remove('syncing', 'outdated');
  }
}

// Synchroniser
async function sync() {
  if (syncInProgress) return;
  
  syncInProgress = true;
  updateSyncStatus();
  
  try {
    await loadFiles();
    await loadStorageInfo();
    lastSyncTime = Date.now();
    await browser.storage.local.set({ lastSyncTime });
  } catch (err) {
    showError(err.message);
  } finally {
    syncInProgress = false;
    updateSyncStatus();
  }
}

// Injecter un fichier dans la page active
async function injectFile(filePath) {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    
    if (!tab) {
      showError('Aucun onglet actif trouvé');
      return;
    }

    const response = await fetch(`${config.cloudUrl}/api/download?path=${encodeURIComponent(filePath)}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.authToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`Erreur lors du téléchargement: ${response.status}`);
    }

    const blob = await response.blob();
    const filename = filePath.split('/').pop();
    const file = new File([blob], filename, { type: blob.type });

    await browser.tabs.sendMessage(tab.id, {
      action: 'injectFile',
      file: {
        name: file.name,
        type: file.type,
        size: file.size
      },
      blob: await blobToBase64(blob)
    });

    window.close();
  } catch (err) {
    showError(`Erreur: ${err.message}`);
  }
}

// Convertir blob en base64
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Afficher une erreur
function showError(message) {
  error.textContent = message;
  error.classList.remove('hidden');
  setTimeout(() => {
    error.classList.add('hidden');
  }, 5000);
}

// Afficher un statut (pour config)
function showStatus(element, message, type) {
  if (!element) return;
  element.textContent = message;
  element.className = `status ${type}`;
  element.classList.remove('hidden');
  if (type === 'success' || type === 'info') {
    setTimeout(() => {
      element.textContent = '';
      element.className = 'status hidden';
    }, 3000);
  }
}

// Déconnexion
function logout() {
  config.cloudUrl = '';
  config.authToken = '';
  cloudUrlInput.value = '';
  authTokenInput.value = '';
  browser.storage.local.remove(['cloudUrl', 'authToken', 'lastSyncTime']);
  currentPath = '';
  lastSyncTime = null;
  updateUI();
}

// Uploader des fichiers vers le dossier courant
async function uploadFiles(fileList) {
  if (!config.cloudUrl || !config.authToken) {
    showToast('Configurez le serveur d\'abord', 'error');
    return;
  }

  const files = Array.from(fileList);
  console.log('[upload] fichiers sélectionnés:', files.length, files.map(f => f.name));
  if (files.length === 0) return;

  let lastPublicUrl = null;
  let successCount = 0;

  for (const file of files) {
    const formData = new FormData();
    formData.append('file', file, file.name);

    try {
      console.log('[upload] envoi de', file.name, 'vers', config.cloudUrl);
      const response = await fetch(
        `${config.cloudUrl}/api/upload?path=${encodeURIComponent(currentPath || '')}`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${config.authToken}` },
          body: formData
        }
      );

      console.log('[upload] réponse:', response.status, response.ok);
      if (!response.ok) {
        const err = await response.json();
        showToast(`Erreur : ${err.error || 'upload échoué'}`, 'error');
        continue;
      }

      const data = await response.json();
      console.log('[upload] succès:', data);
      // Créer automatiquement l'URL publique après upload
      try {
        const pubResp = await fetch(`${config.cloudUrl}/api/publish`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${config.authToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: data.path })
        });
        if (pubResp.ok) {
          const pubData = await pubResp.json();
          if (pubData.public_url) lastPublicUrl = pubData.public_url;
        }
      } catch {}
      successCount++;
    } catch (err) {
      console.error('[upload] erreur:', err);
      showToast(`Erreur : ${err.message}`, 'error');
    }
  }

  if (successCount > 0) {
    // Copier automatiquement l'URL publique du dernier fichier uploadé
    if (lastPublicUrl) {
      await copyToClipboard(lastPublicUrl, `${successCount} fichier(s) uploadé(s) — URL copiée !`);
    } else {
      showToast(`${successCount} fichier(s) uploadé(s)`, 'success');
    }
    loadFiles();
    loadStorageInfo();
  }
}

// Event listeners
saveConfigBtn.addEventListener('click', saveConfig);
syncBtn.addEventListener('click', sync);
logoutBtn.addEventListener('click', logout);

// Upload via le bouton dans le header → ouvre une fenêtre dédiée
const uploadBtn = document.getElementById('upload-btn');
if (uploadBtn) {
  uploadBtn.addEventListener('click', async () => {
    // Sauvegarder le dossier courant pour l'uploader
    await browser.storage.local.set({ uploaderPath: currentPath || '' });
    browser.windows.create({
      url: browser.runtime.getURL('uploader.html'),
      type: 'popup',
      width: 360,
      height: 230
    });
  });
}

// Upload par drag-and-drop sur la liste de fichiers
const filesListEl = document.getElementById('files-list');
if (filesListEl) {
  filesListEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    filesListEl.classList.add('drag-over');
  });
  filesListEl.addEventListener('dragleave', () => {
    filesListEl.classList.remove('drag-over');
  });
  filesListEl.addEventListener('drop', (e) => {
    e.preventDefault();
    filesListEl.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  });
}

// ─── Suggestions IA ───────────────────────────────────────────────────────────

const suggestBtn = document.getElementById('suggest-btn');
const suggestionsPanel = document.getElementById('suggestions-panel');
const suggestionsClose = document.getElementById('suggestions-close');
const suggestionsLoading = document.getElementById('suggestions-loading');
const suggestionsList = document.getElementById('suggestions-list');

if (suggestBtn) {
  suggestBtn.addEventListener('click', showSuggestions);
}
if (suggestionsClose) {
  suggestionsClose.addEventListener('click', () => {
    suggestionsPanel.classList.add('hidden');
  });
}

async function showSuggestions() {
  if (!config.cloudUrl || !config.authToken) return;

  suggestionsPanel.classList.remove('hidden');
  suggestionsLoading.classList.remove('hidden');
  suggestionsList.innerHTML = '';

  try {
    // Capturer le contexte de la page active via content.js
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    let context = { url: '', pageTitle: '', headings: [], uploadFields: [] };
    try {
      const resp = await browser.tabs.sendMessage(tab.id, { action: 'captureContext' });
      if (resp?.success) context = resp.context;
    } catch {}

    const response = await fetch(`${config.cloudUrl}/api/suggest`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.authToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(context)
    });

    if (!response.ok) throw new Error(`Erreur ${response.status}`);
    const data = await response.json();
    const suggestions = data.suggestions || [];

    if (suggestions.length === 0) {
      suggestionsList.innerHTML = '<div class="suggestions-empty">Aucun fichier pertinent trouvé pour cette page.</div>';
    } else {
      suggestionsList.innerHTML = suggestions.map(s => `
        <div class="suggestion-item">
          <div class="suggestion-info">
            <span class="suggestion-name">${escapeHtml(s.name)}</span>
            <span class="suggestion-reason">${escapeHtml(s.reason)}</span>
          </div>
          <div class="suggestion-actions">
            <span class="suggestion-score">${s.score}%</span>
            <button class="btn btn-sm btn-primary suggestion-inject" data-path="${escapeHtml(s.path)}" title="Injecter dans le formulaire">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M5 12H19M13 6L19 12L13 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
        </div>
      `).join('');

      suggestionsList.querySelectorAll('.suggestion-inject').forEach(btn => {
        btn.addEventListener('click', () => {
          suggestionsPanel.classList.add('hidden');
          injectFile(btn.dataset.path);
        });
      });
    }
  } catch (err) {
    suggestionsList.innerHTML = `<div class="suggestions-empty">Erreur: ${escapeHtml(err.message)}</div>`;
  } finally {
    suggestionsLoading.classList.add('hidden');
  }
}

// Initialiser au chargement
init();
