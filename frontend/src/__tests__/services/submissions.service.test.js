/**
 * Submissions Service Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getSubmissions, getSubmission, submitInternshipForm, saveApprovalDecision } from '@/services/submissions.service.js';

describe('Submissions Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getSubmissions', () => {
    it('should fetch and return submissions list', async () => {
      const mockData = { data: [{ id: '1', student: 'Alice' }], total: 1 };
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      const result = await getSubmissions();
      expect(result).toEqual(mockData);
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    it('should throw on fetch failure', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
      await expect(getSubmissions()).rejects.toThrow('Failed to fetch submissions');
    });
  });

  describe('getSubmission', () => {
    it('should fetch a single submission by id', async () => {
      const mockData = { id: '123', studentName: 'Alice' };
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      const result = await getSubmission('123');
      expect(result).toEqual(mockData);
    });

    it('should throw on not found', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
      await expect(getSubmission('999')).rejects.toThrow();
    });
  });

  describe('submitInternshipForm', () => {
    it('should submit form data successfully', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, submissionId: 'abc' }),
      });

      const formData = { fullName: 'Test', studentId: 'S1', organizationName: 'Org', positionTitle: 'Pos' };
      const result = await submitInternshipForm(formData);
      expect(result.success).toBe(true);
      expect(result.submissionId).toBe('abc');

      // Verify FormData was used
      const [, opts] = globalThis.fetch.mock.calls[0];
      expect(opts.method).toBe('POST');
      expect(opts.body).toBeInstanceOf(FormData);
    });

    it('should include file in FormData when provided', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      const formData = { fullName: 'Test', studentId: 'S1', organizationName: 'Org', positionTitle: 'Pos' };
      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      await submitInternshipForm(formData, file);

      const [, opts] = globalThis.fetch.mock.calls[0];
      const formBody = opts.body;
      expect(formBody.get('file')).toBeTruthy();
      expect(formBody.get('data')).toBeTruthy();
    });

    it('should throw on submission failure', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Missing fields' }),
      });

      await expect(submitInternshipForm({})).rejects.toThrow('Missing fields');
    });
  });

  describe('saveApprovalDecision', () => {
    it('should save approval decision', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, submission: { status: 'Approved' } }),
      });

      const result = await saveApprovalDecision('123', 'approved', 'Looks good');
      expect(result.success).toBe(true);

      const [, opts] = globalThis.fetch.mock.calls[0];
      expect(opts.method).toBe('POST');
      const body = JSON.parse(opts.body);
      expect(body.approval).toBe('approved');
      expect(body.message).toBe('Looks good');
    });

    it('should throw on failure', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Not found' }),
      });

      await expect(saveApprovalDecision('999', 'approved')).rejects.toThrow('Not found');
    });
  });
});
