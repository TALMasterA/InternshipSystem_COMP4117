/**
 * Contracts Service Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getContracts, submitContract } from '@/services/contracts.service.js';

describe('Contracts Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getContracts', () => {
    it('should fetch and return contracts list', async () => {
      const mockData = [{ id: '1', studentName: 'Alice', fileName: 'a.pdf' }];
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      const result = await getContracts();
      expect(result).toEqual(mockData);
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    it('should throw on fetch failure', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
      await expect(getContracts()).rejects.toThrow('Failed to fetch contracts');
    });
  });

  describe('submitContract', () => {
    it('should upload contract file', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, message: 'Contract uploaded successfully' }),
      });

      const file = new File(['pdf-content'], 'contract.pdf', { type: 'application/pdf' });
      const result = await submitContract(file);

      expect(result.success).toBe(true);
      expect(result.message).toMatch(/uploaded/i);

      const [, opts] = globalThis.fetch.mock.calls[0];
      expect(opts.method).toBe('POST');
      expect(opts.body).toBeInstanceOf(FormData);
      expect(opts.body.get('file')).toBeTruthy();
    });

    it('should throw on upload failure', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'No file uploaded' }),
      });

      const file = new File([], 'empty.pdf');
      await expect(submitContract(file)).rejects.toThrow('No file uploaded');
    });
  });
});
