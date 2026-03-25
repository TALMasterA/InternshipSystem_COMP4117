/**
 * Contracts Routes
 */

const express    = require('express');
const fs         = require('fs');
const { upload } = require('../middleware/upload.js');
const { createBlob } = require('../utils/azure-blob.js');
const Contract   = require('../models/Contract.js');

const router = express.Router();

const AZURE_UPLOAD_REQUIRED_MESSAGE = 'Azure Blob storage is required for document uploads.';
const STORAGE_CONN_STRING_KEYS = [
  'AZURE_STORAGE_CONNECTION_STRING',
  'CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING',
  'AZURE_STORAGE_CONN_STRING',
  'AZURE_STORAGE_CONNECTIONSTRING',
  'AzureWebJobsStorage',
];

function makeAzureFileRef(blobName) {
  return `azure:${blobName}`;
}

function hasAzureStorageConnectionString() {
  return STORAGE_CONN_STRING_KEYS.some((key) => {
    const value = process.env[key];
    return typeof value === 'string' && value.trim().length > 0;
  });
}

function createStorageError(message, statusCode = 503) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function persistContractFile(file) {
  if (!file) return '';

  if (!hasAzureStorageConnectionString()) {
    throw createStorageError(AZURE_UPLOAD_REQUIRED_MESSAGE, 503);
  }

  try {
    const fileBuffer = fs.readFileSync(file.path);
    const blob = await createBlob(file.originalname || file.filename, fileBuffer);
    return makeAzureFileRef(blob.blobName);
  } catch (err) {
    console.error('[contracts] Azure upload failed:', err.message);
    throw createStorageError('Failed to upload contract to Azure Blob storage.', 503);
  }
}

router.post('/submit-contract', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  try {
    const { studentName = '', studentId = '', studentEmail = '', submissionId = null } = req.body;
    const storedFileRef = await persistContractFile(req.file);
    await Contract.create({
      studentName, studentId,
      studentEmail,
      submissionId,
      fileName: req.file.originalname,
      fileUrl: storedFileRef,
    });
    res.json({ success: true, message: 'Contract uploaded successfully' });
  } catch (err) {
    console.error('[contracts] Upload error:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message || 'Failed to save contract' });
  }
});

router.get('/contracts', async (req, res) => {
  try {
    const contracts = await Contract.find().sort({ _id: -1 }).lean();
    res.json(contracts.map((c) => ({ ...c, id: c._id })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch contracts' });
  }
});

module.exports = router;
