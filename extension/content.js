// Content script pour injecter les fichiers dans les formulaires

// Écouter les messages du popup
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'injectFile') {
    injectFileIntoForm(message.file, message.blob)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  if (message.action === 'captureContext') {
    sendResponse({ success: true, context: capturePageContext() });
    return true;
  }
});

// Capturer le contexte de la page pour la recommandation de fichiers
function capturePageContext() {
  // Signal 1+2 : champs upload + labels associés + contexte immédiat
  const uploadFields = [...document.querySelectorAll('input[type="file"]')].map(el => {
    const label = document.querySelector(`label[for="${el.id}"]`)?.innerText?.trim() ||
                  el.closest('label')?.innerText?.trim() || '';
    const parent = el.closest('fieldset, section, form, div');
    const nearbyText = parent ? parent.innerText.slice(0, 400).replace(/\s+/g, ' ').trim() : '';
    return {
      id: el.id || '',
      name: el.name || '',
      accept: el.accept || '',
      label,
      nearbyText,
    };
  });

  // Signal 3 : headings h1-h3
  const headings = [...document.querySelectorAll('h1, h2, h3')]
    .map(h => h.innerText.trim())
    .filter(Boolean)
    .slice(0, 5);

  return {
    url: location.href,
    pageTitle: document.title,
    headings,
    uploadFields,
  };
}

// Injecter un fichier dans un champ input[type="file"]
async function injectFileIntoForm(fileInfo, base64Blob) {
  // Trouver tous les champs input[type="file"] sur la page
  const fileInputs = document.querySelectorAll('input[type="file"]');
  
  if (fileInputs.length === 0) {
    throw new Error('Aucun champ de fichier trouvé sur cette page');
  }

  // Convertir base64 en File
  const blob = base64ToBlob(base64Blob);
  const file = new File([blob], fileInfo.name, { type: fileInfo.type });

  // Si un seul champ, l'utiliser directement
  if (fileInputs.length === 1) {
    const input = fileInputs[0];
    await setFileInput(input, file);
    return { message: `Fichier "${fileInfo.name}" injecté avec succès` };
  }

  // Si plusieurs champs, utiliser le premier visible ou le premier
  let targetInput = null;
  for (const input of fileInputs) {
    const style = window.getComputedStyle(input);
    if (style.display !== 'none' && style.visibility !== 'hidden') {
      targetInput = input;
      break;
    }
  }

  if (!targetInput) {
    targetInput = fileInputs[0];
  }

  await setFileInput(targetInput, file);
  return { message: `Fichier "${fileInfo.name}" injecté dans le champ de formulaire` };
}

// Convertir base64 en Blob
function base64ToBlob(base64) {
  const parts = base64.split(',');
  const contentType = parts[0].match(/:(.*?);/)[1];
  const raw = window.atob(parts[1]);
  const rawLength = raw.length;
  const uInt8Array = new Uint8Array(rawLength);

  for (let i = 0; i < rawLength; ++i) {
    uInt8Array[i] = raw.charCodeAt(i);
  }

  return new Blob([uInt8Array], { type: contentType });
}

// Définir un fichier dans un input[type="file"]
async function setFileInput(input, file) {
  // Créer un DataTransfer et FileList
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);

  // Définir les fichiers
  input.files = dataTransfer.files;

  // Déclencher les événements pour que le site détecte le changement
  const events = ['change', 'input'];
  events.forEach(eventType => {
    const event = new Event(eventType, { bubbles: true, cancelable: true });
    input.dispatchEvent(event);
  });

  // Certains sites utilisent des événements spécifiques
  // Déclencher aussi un événement personnalisé
  const customEvent = new CustomEvent('fileSelected', {
    detail: { file },
    bubbles: true,
    cancelable: true
  });
  input.dispatchEvent(customEvent);

  // Pour les frameworks React/Vue/Angular, forcer la mise à jour
  if (input._valueTracker) {
    input._valueTracker.setValue('');
  }

  // Déclencher un événement de focus pour certains sites
  input.focus();
  input.blur();
}

