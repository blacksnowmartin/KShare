const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const uploadMessage = document.getElementById('uploadMessage');
const progressBarContainer = document.getElementById('progressBarContainer');
const progressFill = document.getElementById('progressFill');
const filesList = document.getElementById('filesList');
const emptyState = document.getElementById('emptyState');
const refreshButton = document.getElementById('refreshButton');
const serverUrlLabel = document.getElementById('server-url');

const API_BASE = '/api';
let refreshTimer = null;

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(1)} ${sizes[index]}`;
}

function sanitizeFilename(filename) {
  return encodeURIComponent(filename);
}

function setStatusMessage(message, isError = false) {
  uploadMessage.textContent = message;
  uploadMessage.style.color = isError ? '#b91c1c' : '#334155';
}

function showProgress(percent) {
  progressBarContainer.style.display = 'block';
  progressFill.style.width = `${Math.min(100, percent)}%`;
}

function resetProgress() {
  progressFill.style.width = '0%';
  progressBarContainer.style.display = 'none';
}

function setServerUrl(info) {
  serverUrlLabel.textContent = info;
}

async function fetchFiles() {
  try {
    const response = await fetch(`${API_BASE}/files`, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error('Unable to retrieve available files.');
    }
    const files = await response.json();
    renderFiles(files);
    setServerUrl(window.location.origin);
  } catch (error) {
    setStatusMessage(error.message, true);
  }
}

function renderFiles(files) {
  filesList.innerHTML = '';
  if (!Array.isArray(files) || files.length === 0) {
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  files.forEach(file => {
    const row = document.createElement('div');
    row.className = 'file-card';

    const info = document.createElement('div');
    info.className = 'file-info';
    const title = document.createElement('h3');
    title.textContent = file.filename;
    const meta = document.createElement('p');
    meta.textContent = `${formatBytes(file.size)} · Uploaded ${new Date(file.uploadedAt).toLocaleString()}`;
    info.appendChild(title);
    info.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'file-actions';

    const downloadButton = document.createElement('button');
    downloadButton.className = 'button-primary';
    downloadButton.textContent = 'Download';
    downloadButton.addEventListener('click', () => {
      window.location.href = `${API_BASE}/download/${sanitizeFilename(file.filename)}`;
    });

    const deleteButton = document.createElement('button');
    deleteButton.className = 'button-danger';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', async () => {
      try {
        const response = await fetch(`${API_BASE}/delete/${sanitizeFilename(file.filename)}`, {
          method: 'DELETE'
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || 'Unable to delete file.');
        }
        setStatusMessage(result.message);
        refreshFiles();
      } catch (error) {
        setStatusMessage(error.message, true);
      }
    });

    actions.appendChild(downloadButton);
    actions.appendChild(deleteButton);
    row.appendChild(info);
    row.appendChild(actions);
    filesList.appendChild(row);
  });
}

async function uploadFile(file) {
  if (!file) {
    setStatusMessage('No file selected for upload.', true);
    return;
  }

  const formData = new FormData();
  formData.append('file', file);

  const xhr = new XMLHttpRequest();
  xhr.open('POST', `${API_BASE}/upload`, true);

  xhr.upload.onprogress = event => {
    if (!event.lengthComputable) return;
    const percent = (event.loaded / event.total) * 100;
    showProgress(percent);
    setStatusMessage(`Uploading ${file.name} (${formatBytes(event.loaded)} / ${formatBytes(event.total)})`);
  };

  xhr.onload = () => {
    resetProgress();
    if (xhr.status >= 200 && xhr.status < 300) {
      setStatusMessage(`Uploaded ${file.name} successfully.`);
      refreshFiles();
    } else {
      const body = JSON.parse(xhr.responseText || '{}');
      setStatusMessage(body.error || 'Upload failed.', true);
    }
  };

  xhr.onerror = () => {
    resetProgress();
    setStatusMessage('Upload interrupted. Please try again.', true);
  };

  xhr.send(formData);
}

function handleFileSelection(files) {
  if (!files || files.length === 0) {
    setStatusMessage('No file selected.', true);
    return;
  }

  const file = files[0];
  if (file.size === 0) {
    setStatusMessage('File is empty. Choose a valid file.', true);
    return;
  }

  uploadFile(file);
}

function refreshFiles() {
  fetchFiles();
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }
  refreshTimer = setTimeout(refreshFiles, 5000);
}

fileInput.addEventListener('change', event => {
  handleFileSelection(event.target.files);
});

dropZone.addEventListener('click', () => {
  fileInput.click();
});

dropZone.addEventListener('dragover', event => {
  event.preventDefault();
  dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', event => {
  event.preventDefault();
  dropZone.classList.remove('dragover');
  const files = event.dataTransfer.files;
  handleFileSelection(files);
});

refreshButton.addEventListener('click', () => {
  fetchFiles();
});

window.addEventListener('load', () => {
  refreshFiles();
});
