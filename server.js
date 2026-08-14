const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
const QRCode = require('qrcode');

const PORT = process.env.PORT || 5050;
const HOST = '0.0.0.0';
const UPLOAD_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function sanitizeFilename(filename = '') {
  const normalized = String(filename).replace(/\\/g, '/');
  const baseName = path.posix.basename(normalized)
    .replace(/[<>:"|?*\x00-\x1F]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();

  const cleaned = baseName.replace(/^\.+/, '').replace(/^\s+|\s+$/g, '');
  const safeName = cleaned && cleaned !== '.' && cleaned !== '..' ? cleaned : 'download';
  return safeName;
}

function sortFilesByNewest(files) {
  return [...files].sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0));
}

function getLocalIPv4() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        candidates.push(net.address);
      }
    }
  }

  if (candidates.length > 0) {
    return candidates[0];
  }

  return 'localhost';
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safeName = sanitizeFilename(file.originalname);
    const targetPath = path.join(UPLOAD_DIR, safeName);

    if (!fs.existsSync(targetPath)) {
      return cb(null, safeName);
    }

    const extension = path.extname(safeName);
    const baseName = path.basename(safeName, extension);
    let counter = 1;
    let candidate = `${baseName}-${counter}${extension}`;

    while (fs.existsSync(path.join(UPLOAD_DIR, candidate))) {
      counter += 1;
      candidate = `${baseName}-${counter}${extension}`;
    }

    cb(null, candidate);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 1024 * 1024 * 1024,
    files: 1
  }
});

function createServer() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(path.join(__dirname, 'public')));

  function getUploadFiles() {
    const entries = fs.readdirSync(UPLOAD_DIR, { withFileTypes: true });
    const files = entries
      .filter(entry => entry.isFile())
      .map(entry => {
        const filePath = path.join(UPLOAD_DIR, entry.name);
        const stats = fs.statSync(filePath);
        return {
          filename: entry.name,
          size: stats.size,
          uploadedAt: stats.mtime.toISOString()
        };
      });

    return sortFilesByNewest(files);
  }

  app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    res.json({ message: 'File uploaded successfully.', file: req.file.filename });
  });

  app.get('/api/files', (req, res) => {
    try {
      const files = getUploadFiles();
      res.json(files);
    } catch (error) {
      res.status(500).json({ error: 'Unable to list files.' });
    }
  });

  app.get('/api/download/:filename', (req, res) => {
    const filename = sanitizeFilename(req.params.filename);
    const filePath = path.join(UPLOAD_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found.' });
    }

    res.download(filePath, filename, err => {
      if (err) {
        res.status(500).json({ error: 'Error downloading the file.' });
      }
    });
  });

  app.delete('/api/delete/:filename', (req, res) => {
    const filename = sanitizeFilename(req.params.filename);
    const filePath = path.join(UPLOAD_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found.' });
    }

    fs.unlink(filePath, err => {
      if (err) {
        return res.status(500).json({ error: 'Unable to delete file.' });
      }
      res.json({ message: 'File deleted successfully.' });
    });
  });

  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

if (require.main === module) {
  const app = createServer();
  app.listen(PORT, HOST, async () => {
    const localIP = getLocalIPv4();
    const networkUrl = `http://${localIP}:${PORT}`;
    const localUrl = `http://localhost:${PORT}`;
    console.log(`Local URL: ${localUrl}`);
    console.log(`Network URL: ${networkUrl}`);

    try {
      const qr = await QRCode.toString(networkUrl, { type: 'terminal', small: true });
      console.log(qr);
    } catch (error) {
      console.warn('Unable to generate QR code:', error.message);
    }
  });
}

module.exports = {
  createServer,
  getLocalIPv4,
  sanitizeFilename,
  sortFilesByNewest
};
