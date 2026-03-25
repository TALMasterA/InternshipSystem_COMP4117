/**
 * Azure Blob Storage Utilities
 * 
 * Provides functions to create and retrieve blobs from Azure Blob Storage.
 * Uses SAS tokens for secure, time-limited access to blobs.
 */

const { BlobServiceClient, BlobSASPermissions, generateBlobSASQueryParameters } = require("@azure/storage-blob");
const { randomUUID } = require('crypto');

const connStr = process.env.AZURE_STORAGE_CONNECTION_STRING;

// Initialize blob service client (will be null if no connection string)
let blobServiceClient = null;
if (connStr) {
    blobServiceClient = BlobServiceClient.fromConnectionString(connStr);
}

const containerName = "bookings";

/**
 * Create a blob in Azure Storage
 * @param {string} fileName - Original filename (used to extract extension)
 * @param {Buffer|string} fileContent - File content to upload
 * @returns {Promise<{blobName: string, url: string}>} - Blob name and URL
 */
async function createBlob(fileName, fileContent) {
    if (!blobServiceClient) {
        throw new Error('Azure Storage connection string not configured');
    }

    const containerClient = blobServiceClient.getContainerClient(containerName);
  
    const content = fileContent;

    // Retrieve the file extension
    const ext = fileName.split('.').pop();

    // Create a unique filename using UUID
    const blobName = `${randomUUID()}.${ext}`;

    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    const uploadBlobResponse = await blockBlobClient.upload(content, content.length);
    console.log(`Upload block blob ${blobName} successfully`, uploadBlobResponse.requestId);

    return { blobName: blobName, url: blockBlobClient.url };
}

/**
 * Create a service SAS for a blob
 * @param {object} containerClient - Container client instance
 * @param {string} blobName - Name of the blob
 * @param {object} sharedKeyCredential - Shared key credential
 * @param {string|null} storedPolicyName - Optional stored access policy name
 * @returns {string} - Full URL with SAS token
 */
function getBlobSasUri(containerClient, blobName, sharedKeyCredential, storedPolicyName) {
    const sasOptions = {
        containerName: containerClient.containerName,
        blobName: blobName
    };

    if (storedPolicyName == null) {
        sasOptions.startsOn = new Date();
        sasOptions.expiresOn = new Date(new Date().valueOf() + 3600 * 1000); // 1 hour expiry
        sasOptions.permissions = BlobSASPermissions.parse("r"); // Read permission
    } else {
        sasOptions.identifier = storedPolicyName;
    }

    const sasToken = generateBlobSASQueryParameters(sasOptions, sharedKeyCredential).toString();
    console.log(`SAS token for blob is: ${sasToken}`);

    return `${containerClient.getBlockBlobClient(blobName).url}?${sasToken}`;
}

/**
 * Generate a SAS URI for a blob
 * @param {string} blobName - Name of the blob to generate SAS for
 * @returns {string} - Full URL with SAS token for accessing the blob
 */
function generateBlobSasUri(blobName) {
    if (!blobServiceClient) {
        throw new Error('Azure Storage connection string not configured');
    }

    const containerClient = blobServiceClient.getContainerClient(containerName);
    const sharedKeyCredential = blobServiceClient.credential;

    return getBlobSasUri(containerClient, blobName, sharedKeyCredential, null);
}

module.exports = { createBlob, generateBlobSasUri };
