import api from './api';

export const imageService = {
  uploadFile: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return api.post('/image/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
  },
  uploadUrl: (imageUrl) => api.post('/image/upload', { imageUrl }).then((r) => r.data),
  uploadDataUrl: (imageData) => api.post('/image/upload', { imageData }).then((r) => r.data),
  removeBg: (payload) => api.post('/image/remove-bg', payload).then((r) => r.data),
  edit: (payload) => api.post('/image/edit', payload).then((r) => r.data),
  getHistory: (params = {}) => api.get('/image/history', { params }).then((r) => r.data),
  deleteImage: (id) => api.delete(`/image/${id}`).then((r) => r.data),
  downloadBlob: (id, format = 'png', quality = 92) =>
    api
      .get(`/image/${id}/download`, { params: { format, quality }, responseType: 'blob' })
      .then((r) => r.data),
};
