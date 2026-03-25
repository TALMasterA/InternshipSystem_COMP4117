/**
 * Azure Blob Storage Utilities
 * 
 * Provides functions to create and retrieve blobs from Azure Blob Storage.
 * Uses SAS tokens for secure, time-limited access to blobs.
 */

const { BlobServiceClient, BlobSASPermissions, generateBlobSASQueryParameters } = require("@azure/storage-blob");
const { randomUUID } = require('crypto');

const STORAGE_CONN_STRING_KEYS = [
    'AZURE_STORAGE_CONNECTION_STRING',
    'CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING',
    'AZURE_STORAGE_CONN_STRING',
    'AZURE_STORAGE_CONNECTIONSTRING',
    'AzureWebJobsStorage',
];

const APP_SERVICE_CONN_PREFIXES = [
    'CUSTOMCONNSTR_',
    'SQLAZURECONNSTR_',
    'SQLCONNSTR_',
    'MYSQLCONNSTR_',
    'POSTGRESQLCONNSTR_',
];

let blobServiceClient = null;
let activeConnectionString = '';
const ensuredContainers = new Set();

const containerName = "bookings";

function resolveStorageConnectionString() {
    for (const key of STORAGE_CONN_STRING_KEYS) {
        const value = process.env[key];
        if (typeof value === 'string' && value.trim()) {
            return value.trim();
        }
    }

    const looksLikeStorageConnString = (value) => {
        if (typeof value !== 'string') return false;
        const text = value.trim();
        if (!text) return false;
        return (
            /AccountName=/i.test(text) &&
            (/AccountKey=/i.test(text) || /SharedAccessSignature=/i.test(text))
        );
    };

    for (const [key, value] of Object.entries(process.env)) {
        const normalizedKey = String(key || '').toUpperCase();
        const hasAppServicePrefix = APP_SERVICE_CONN_PREFIXES.some((prefix) => normalizedKey.startsWith(prefix));
        if (hasAppServicePrefix && looksLikeStorageConnString(value)) {
            return value.trim();
        }
    }

    return '';
}

function getBlobServiceClient() {
    const connStr = resolveStorageConnectionString();
    if (!connStr) {
        return null;
    }

    if (!blobServiceClient || connStr !== activeConnectionString) {
        blobServiceClient = BlobServiceClient.fromConnectionString(connStr);
        activeConnectionString = connStr;
        ensuredContainers.clear();
    }

    return blobServiceClient;
}

async function getContainerClient() {
    const client = getBlobServiceClient();
    if (!client) {
        throw new Error('Azure Storage connection string not configured');
    }

    const containerClient = client.getContainerClient(containerName);
    if (!ensuredContainers.has(containerName)) {
        await containerClient.createIfNotExists();
        ensuredContainers.add(containerName);
    }

    return containerClient;
}

/**
 * Create a blob in Azure Storage
 * @param {string} fileName - Original filename (used to extract extension)
 * @param {Buffer|string} fileContent - File content to upload
 * @returns {Promise<{blobName: string, url: string}>} - Blob name and URL
 */
async function createBlob(fileName, fileContent) {
    const containerClient = await getContainerClient();
  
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
    const client = getBlobServiceClient();
    if (!client) {
        throw new Error('Azure Storage connection string not configured');
    }

    const containerClient = client.getContainerClient(containerName);
    const sharedKeyCredential = client.credential;

    return getBlobSasUri(containerClient, blobName, sharedKeyCredential, null);
}

module.exports = { createBlob, generateBlobSasUri, resolveStorageConnectionString };
