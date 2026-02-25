// API 配置
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiConfig = {
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 秒超時
};

// 創建 API 調用的輔助函數
export const createApiUrl = (endpoint) => {
  // 如果是開發環境且使用相對路徑，讓 Vite proxy 處理
  if (import.meta.env.DEV && API_BASE_URL.startsWith('/')) {
    return endpoint;
  }
  
  // 移除 endpoint 開頭的 / 以避免重複
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  
  // 移除 API_BASE_URL 結尾的 / 以避免重複
  const cleanBaseURL = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  
  return `${cleanBaseURL}/${cleanEndpoint}`;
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