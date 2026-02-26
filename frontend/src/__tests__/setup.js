/**
 * Vitest Setup File
 * Mocks global browser APIs that may not be available in jsdom.
 */

// Mock sessionStorage
const sessionStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
  };
})();

Object.defineProperty(globalThis, 'sessionStorage', {
  value: sessionStorageMock,
});

// Mock fetch globally
globalThis.fetch = vi.fn();

// Reset mocks between tests
afterEach(() => {
  vi.restoreAllMocks();
  sessionStorageMock.clear();
});
