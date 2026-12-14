import api from './api';

export const paymentService = {
  getPacks: () => api.get('/payment/packs').then((r) => r.data),
  validateCoupon: (code) => api.post('/payment/validate-coupon', { code }).then((r) => r.data),
  createOrder: (payload) => api.post('/payment/create-order', payload).then((r) => r.data),
  verifyPayment: (payload) => api.post('/payment/verify', payload).then((r) => r.data),
  getHistory: () => api.get('/payment/history').then((r) => r.data),
};
