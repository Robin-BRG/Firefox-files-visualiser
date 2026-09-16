async function doUpload(fileList) {
  const files = Array.from(fileList);
  if (!files.length) return;

  const stored = await browser.storage.local.get(['cloudUrl', 'authToken', 'uploaderPath']);
  const cloudUrl = stored.cloudUrl || '';
  const authToken = stored.authToken || '';
  const currentPath = stored.uploaderPath || '';

  if (!cloudUrl || !authToken) {
    showStatus('Configuration manquante. Ouvre l\'extension et configure l\'URL + token.', 'error');
    return;
  }

  const progress = document.getElementById('progress');
  const bar = document.getElementById('progress-bar');
  progress.style.display = 'block';

  let done = 0;
  let errors = 0;

  for (const file of files) {
    showStatus(`Upload de ${file.name}…`, 'info');
    const formData = new FormData();
    formData.append('file', file, file.name);
    try {
      const r = await fetch(
        `${cloudUrl}/api/upload?path=${encodeURIComponent(currentPath)}`,
        { method: 'POST', headers: { 'Authorization': `Bearer ${authToken}` }, body: formData }
      );
      if (r.ok) {
        done++;
      } else {
        errors++;
      }
    } catch (e) {
      errors++;
    }
    bar.style.width = `${Math.round(((done + errors) / files.length) * 100)}%`;
  }

  // Signaler la completion au popup via storage
  await browser.storage.local.set({
    uploadResult: { done, errors, timestamp: Date.now() }
  });

  if (errors === 0) {
    showStatus(`${done} fichier(s) uploadé(s) avec succès !`, 'success');
  } else {
    showStatus(`${done} uploadé(s), ${errors} erreur(s)`, errors === files.length ? 'error' : 'info');
  }

  setTimeout(() => window.close(), 1500);
}

function showStatus(msg, type) {
  const el = document.getElementById('status');
  el.textContent = msg;
  el.className = 'status ' + type;
}

// Clic sur la drop zone → ouvre le file dialog
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');

dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => doUpload(e.target.files));

// Drag & drop
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  doUpload(e.dataTransfer.files);
});
