/**
 * API Config Tests
 */

import { describe, it, expect } from 'vitest';
import { createApiUrl, apiRequest } from '@/config/api.js';

describe('API Config', () => {
  describe('createApiUrl', () => {
    it('should create a URL from an endpoint', () => {
      const url = createApiUrl('/api/login');
      expect(url).toBeDefined();
      expect(typeof url).toBe('string');
    });

    it('should handle endpoints with or without leading slash', () => {
      const url1 = createApiUrl('/api/login');
      const url2 = createApiUrl('api/login');
      // Both should produce valid URLs
      expect(url1).toBeDefined();
      expect(url2).toBeDefined();
    });
  });

  describe('apiRequest', () => {
    it('should make a fetch call and return JSON', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true }),
      });

      const result = await apiRequest('/api/test');
      expect(result).toEqual({ success: true });
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    it('should set Content-Type header to JSON by default', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      });

      await apiRequest('/api/test');

      const [, opts] = globalThis.fetch.mock.calls[0];
      expect(opts.headers['Content-Type']).toBe('application/json');
    });

    it('should throw on non-ok response', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(apiRequest('/api/fail')).rejects.toThrow();
    });

    it('should return raw response for non-JSON content', async () => {
      const mockResponse = {
        ok: true,
        headers: { get: () => 'text/plain' },
      };
      globalThis.fetch = vi.fn().mockResolvedValue(mockResponse);

      const result = await apiRequest('/api/text');
      expect(result).toBe(mockResponse);
    });
  });
});
