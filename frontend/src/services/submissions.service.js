/**
 * Submissions Service
 * Centralises all API calls related to internship submissions.
 */

import { createApiUrl } from '@/config/api.js';

/**
 * Fetch the full list of submissions (PO queue).
 * @returns {Promise<Array>}
 */
export async function getSubmissions() {
  const response = await fetch(createApiUrl('/api/submissions'));
  if (!response.ok) throw new Error('Failed to fetch submissions');
  return response.json();
}

/**
 * Fetch a single submission by ID.
 * @param {number|string} id
 * @returns {Promise<Object>}
 */
export async function getSubmission(id) {
  const response = await fetch(createApiUrl(`/api/submission/${id}`));
  if (!response.ok) throw new Error(`Submission ${id} not found`);
  return response.json();
}

/**
 * Submit a new internship application form (multipart).
 * @param {Object} formData - Form field values
 * @param {File|null} file - Optional supporting document
 * @returns {Promise<{ success: boolean, submissionId: number }>}
 */
export async function submitInternshipForm(formData, file = null) {
  const body = new FormData();
  body.append('data', JSON.stringify(formData));
  if (file) body.append('file', file);

  const response = await fetch(createApiUrl('/api/submit-internship-form'), {
    method: 'POST',
    body,
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Submission failed');
  return data;
}

/**
 * Save a PO approval or rejection decision for a submission.
 * @param {number|string} id
 * @param {'approved'|'rejected'|'pending'} approval
 * @param {string} message - Optional feedback message
 * @returns {Promise<Object>}
 */
export async function saveApprovalDecision(id, approval, message = '') {
  const response = await fetch(createApiUrl(`/api/submission/${id}/approval`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approval, message }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to save decision');
  return data;
}

/**
 * Download a single submission as a CSV file.
 * @param {number|string} id
 * @param {string} filename - Suggested download filename
 */
export async function downloadSubmissionCSV(id, filename) {
  const response = await fetch(createApiUrl(`/api/submission/${id}/download/csv`));
  if (!response.ok) throw new Error('CSV download failed');
  const blob = await response.blob();
  _triggerDownload(blob, filename || `submission_${id}.csv`);
}

/**
 * Download a single submission as a PDF file.
 * @param {number|string} id
 * @param {string} filename - Suggested download filename
 */
export async function downloadSubmissionPDF(id, filename) {
  const response = await fetch(createApiUrl(`/api/submission/${id}/download/pdf`));
  if (!response.ok) throw new Error('PDF download failed');
  const blob = await response.blob();
  _triggerDownload(blob, filename || `submission_${id}.pdf`);
}

/**
 * Export all applications as a bulk PDF report.
 * @param {string} filename - Suggested download filename
 */
export async function exportAllPDF(filename) {
  const response = await fetch(createApiUrl('/api/export/applications/pdf'));
  if (!response.ok) throw new Error('PDF export failed');
  const blob = await response.blob();
  const ts = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
  _triggerDownload(blob, filename || `internship-applications-${ts}.pdf`);
}

/**
 * Export all applications as a bulk CSV report.
 * @param {string} filename - Suggested download filename
 */
export async function exportAllCSV(filename) {
  const response = await fetch(createApiUrl('/api/export/applications/csv'));
  if (!response.ok) throw new Error('CSV export failed');
  const blob = await response.blob();
  const ts = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
  _triggerDownload(blob, filename || `internship-applications-${ts}.csv`);
}

// ─── Private helpers ────────────────────────────────────────────────────────

function _triggerDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
