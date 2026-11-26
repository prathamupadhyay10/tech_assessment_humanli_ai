import api from './client';

export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  register: (payload) => api.post('/auth/register', payload),
  me: () => api.get('/auth/me'),
  updateProfile: (payload) => api.patch('/auth/me', payload),
  changePassword: (payload) => api.patch('/auth/change-password', payload),
};

export const ticketsApi = {
  list: (params) => api.get('/tickets', { params }),
  get: (id) => api.get(`/tickets/${id}`),
  create: (payload) => api.post('/tickets', payload),
  update: (id, payload) => api.patch(`/tickets/${id}`, payload),
  remove: (id) => api.delete(`/tickets/${id}`),
  changeStatus: (id, status) => api.patch(`/tickets/${id}/status`, { status }),
  changePriority: (id, priority) => api.patch(`/tickets/${id}/priority`, { priority }),
  assign: (id, assignedTo) => api.patch(`/tickets/${id}/assign`, { assignedTo }),
  comments: (id) => api.get(`/tickets/${id}/comments`),
  addComment: (id, message) => api.post(`/tickets/${id}/comments`, { message }),
  activity: (id) => api.get(`/tickets/${id}/activity`),
};

export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
};

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const usersApi = {
  list: (params) => api.get('/users', { params }),
  setStatus: (id, isActive) => api.patch(`/users/${id}/status`, { isActive }),
};
