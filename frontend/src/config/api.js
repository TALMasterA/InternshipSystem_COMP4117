// API 配置
// When VITE_API_BASE_URL is set (e.g. https://backend.azurewebsites.net),
// API calls are prefixed with it. When unset (local dev or SWA with proxy),
// the default is '' so /api/... endpoints are used as-is.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const apiConfig = {
  baseURL: API_BASE_URL || '/api',
  timeout: 10000, // 10 秒超時
};

// 創建 API 調用的輔助函數
export const createApiUrl = (endpoint) => {
  // No base URL configured — return endpoint directly (Vite proxy handles it in dev,
  // Azure SWA proxy handles it in production via staticwebapp.config.json)
  if (!API_BASE_URL) {
    return endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  }

  // External base URL set — combine base + endpoint without double slashes
  const cleanBase = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  return `${cleanBase}${cleanEndpoint}`;
};

// API 請求的通用函數
export const apiRequest = async (endpoint, options = {}) => {
  const url = createApiUrl(endpoint);
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  };
  
  const requestOptions = { ...defaultOptions, ...options };
  
  try {
    const response = await fetch(url, requestOptions);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    // 檢查回應是否為 JSON
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }
    
    return response;
  } catch (error) {
    console.error('API 請求失敗:', error);
    throw error;
  }
};