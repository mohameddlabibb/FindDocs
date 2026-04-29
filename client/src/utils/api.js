import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.error || err.message || 'Request failed';
    return Promise.reject(new Error(msg));
  }
);

export const documentsApi = {
  list: (params) => api.get('/documents', { params }),
  search: (params) => api.get('/documents/search', { params }),
  get: (id) => api.get(`/documents/${id}`),
  upload: (formData, onProgress) => api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
    onUploadProgress: e => onProgress?.(Math.round((e.loaded * 100) / e.total))
  }),
  create: (data) => api.post('/documents/manual', data),
  update: (id, data) => api.patch(`/documents/${id}`, data),
  delete: (id) => api.delete(`/documents/${id}`),
  fileUrl: (id) => `/api/documents/${id}/file`,
};

export const companiesApi = {
  list: (params) => api.get('/companies', { params }),
  get: (id) => api.get(`/companies/${id}`),
  create: (data) => api.post('/companies', data),
  update: (id, data) => api.patch(`/companies/${id}`, data),
  delete: (id) => api.delete(`/companies/${id}`),
};

export const productsApi = {
  list: (params) => api.get('/products', { params }),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.patch(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

export const dashboardApi = {
  get: () => api.get('/dashboard'),
};

export const settingsApi = {
  get: () => api.get('/settings'),
  save: (data) => api.post('/settings', data),
};

export default api;
