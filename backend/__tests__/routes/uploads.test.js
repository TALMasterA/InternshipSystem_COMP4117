/**
 * Upload routes tests
 */

const request = require('supertest');
const express = require('express');

jest.mock('../../utils/azure-blob', () => ({
  createBlob: jest.fn(),
  generateBlobSasUri: jest.fn(),
}));

const { createBlob, generateBlobSasUri } = require('../../utils/azure-blob');
const uploadsRoutes = require('../../routes/uploads');

function createApp() {
  const app = express();
  app.use('/api', uploadsRoutes);
  return app;
}

describe('Uploads Routes', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createApp();
  });

  describe('POST /api/upload', () => {
    it('should return 400 when no file is uploaded', async () => {
      const res = await request(app).post('/api/upload');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'No file uploaded' });
      expect(createBlob).not.toHaveBeenCalled();
    });

    it('should upload file and return blob metadata', async () => {
      createBlob.mockResolvedValue({
        blobName: 'file-123-test.txt',
        url: 'https://storage.example/container/file-123-test.txt',
      });

      const res = await request(app)
        .post('/api/upload')
        .attach('file', Buffer.from('hello world'), 'test.txt');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        blobName: 'file-123-test.txt',
        url: 'https://storage.example/container/file-123-test.txt',
      });
      expect(createBlob).toHaveBeenCalledTimes(1);
      expect(createBlob).toHaveBeenCalledWith('test.txt', expect.any(Buffer));
    });

    it('should return 400 when Azure upload fails', async () => {
      createBlob.mockRejectedValue(new Error('Azure upload failed'));

      const res = await request(app)
        .post('/api/upload')
        .attach('file', Buffer.from('x'), 'error.txt');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'Azure upload failed' });
    });
  });

  describe('GET /api/download/:blobName', () => {
    it('should return a SAS URL for a blob', async () => {
      generateBlobSasUri.mockReturnValue('https://storage.example/blob?sasToken=abc');

      const res = await request(app).get('/api/download/myfile.pdf');

      expect(res.status).toBe(200);
      expect(res.body).toBe('https://storage.example/blob?sasToken=abc');
      expect(generateBlobSasUri).toHaveBeenCalledWith('myfile.pdf');
    });

    it('should return 400 when SAS URL generation fails', async () => {
      generateBlobSasUri.mockImplementation(() => {
        throw new Error('Blob not found');
      });

      const res = await request(app).get('/api/download/missing.pdf');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'Blob not found' });
    });
  });
});
