/**
 * Uploads Routes (Azure Blob Storage)
 * 
 * POST /api/upload    - Upload a file to Azure Blob Storage
 * GET  /api/download/:blobName - Get a SAS URL to download a blob
 */

const express = require('express');
const fileUpload = require('express-fileupload');
const { createBlob, generateBlobSasUri } = require('../utils/azure-blob');

const router = express.Router();

// Enable file upload middleware for this router
router.use(fileUpload());

/**
 * POST /api/upload
 * Upload a file to Azure Blob Storage
 * 
 * Request body: multipart/form-data with 'file' field
 * Response: { blobName: string, url: string }
 */
router.post('/upload', async function (req, res) {
  try {
    // Check if files were uploaded
    if (!req.files || !req.files.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Get the file
    const file = req.files.file;

    // Create a blob in Azure Storage
    const blob = await createBlob(file.name, file.data);

    // Return the blob information
    return res.json(blob);
  } catch (err) {
    console.error('[uploads] Upload error:', err.message);
    res.status(400).json({ message: err.message });
  }
});

/**
 * GET /api/download/:blobName
 * Generate a SAS token URL for downloading a blob
 * 
 * Response: Signed URL string for accessing the blob (valid for 1 hour)
 */
router.get('/download/:blobName', async function (req, res) {
  try {
    // Get the blob name from params
    const blobName = req.params.blobName;

    if (!blobName) {
      return res.status(400).json({ message: 'Blob name is required' });
    }

    // Generate a SAS token URL
    const sasUri = generateBlobSasUri(blobName);

    // Return the SAS token URL
    return res.json(sasUri);
  } catch (err) {
    console.error('[uploads] Download error:', err.message);
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
