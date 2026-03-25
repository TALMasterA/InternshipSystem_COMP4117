/**
 * Azure Blob utility tests
 */

const { resolveStorageConnectionString } = require('../../utils/azure-blob.js');

describe('resolveStorageConnectionString', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;
    delete process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING;
    delete process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING;
    delete process.env.SQLAZURECONNSTR_BLOB_CONN;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should prefer direct AZURE_STORAGE_CONNECTION_STRING key', () => {
    process.env.AZURE_STORAGE_CONNECTION_STRING = 'DefaultEndpointsProtocol=https;AccountName=direct;AccountKey=key';

    expect(resolveStorageConnectionString()).toContain('AccountName=direct');
  });

  test('should resolve from prefixed App Service key even when key name is arbitrary', () => {
    process.env.SQLAZURECONNSTR_BLOB_CONN = 'DefaultEndpointsProtocol=https;AccountName=blob;AccountKey=key';

    expect(resolveStorageConnectionString()).toContain('AccountName=blob');
  });

  test('should return empty string when no valid storage connection string exists', () => {
    process.env.SQLAZURECONNSTR_BLOB_CONN = 'Server=tcp:sql.example.net,1433;Database=test';

    expect(resolveStorageConnectionString()).toBe('');
  });
});
