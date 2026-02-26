/**
 * Contracts Service
 * Centralises all API calls related to Phase 2 contract uploads.
 */

import { createApiUrl } from '@/config/api.js';

/**
 * Fetch the list of submitted contracts (PO Phase 2 queue).
 * @returns {Promise<Array>}
 */
export async function getContracts() {
  const response = await fetch(createApiUrl('/api/contracts'));
  if (!response.ok) throw new Error('Failed to fetch contracts');
  return response.json();
}

/**
 * Upload a signed PDF contract (Phase 2 submission).
 * @param {File} file - PDF file the student has signed
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function submitContract(file) {
  const body = new FormData();
  body.append('file', file);

  const response = await fetch(createApiUrl('/api/submit-contract'), {
    method: 'POST',
    body,
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Contract upload failed');
  return data;
}
