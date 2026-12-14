import api from './api';

export const agentService = {
  chat: (payload) => api.post('/agent/chat', payload).then((r) => r.data),
  quickPrompt: (payload) => api.post('/agent/quick-prompt', payload).then((r) => r.data),
};
