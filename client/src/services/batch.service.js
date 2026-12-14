import api from './api';

export const batchService = {
  upload: (files, operation = 'bg-remove', prompt = '') => {
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    fd.append('operation', operation);
    if (prompt) fd.append('prompt', prompt);
    return api.post('/batch/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
  },
  list: () => api.get('/batch').then((r) => r.data),
  getStatus: (id) => api.get(`/batch/${id}/status`).then((r) => r.data),
  downloadZip: (id) => api.get(`/batch/${id}/download`, { responseType: 'blob' }).then((r) => r.data),
};
