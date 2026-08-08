const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
const QRCode = require('qrcode');

const app = express();
const PORT = 5050;
const HOST = '0.0.0.0';
const UPLOAD_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safeName = path.basename(file.originalname);
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 1024 * 1024 * 1024
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function getLocalIPv4() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

function getUploadFiles() {
  const entries = fs.readdirSync(UPLOAD_DIR, { withFileTypes: true });
  return entries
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
  const rawName = req.params.filename;
  const filename = path.basename(rawName);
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
  const rawName = req.params.filename;
  const filename = path.basename(rawName);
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
