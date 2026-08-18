import axios from 'axios';

const API_BASE_URL = 'http://localhost/faculty project/backend';
const API_BASE_URL_ENCODED = 'http://localhost/faculty%20project/backend';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function shouldRetry(error, attempt) {
  const noResponse = !error.response;
  const serverError = error.response?.status >= 500;
  const tooMany = error.response?.status === 429;
  return attempt < 3 && (noResponse || serverError || tooMany);
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (!config || config.__retryCount === undefined) {
      config.__retryCount = 0;
    }

    if (shouldRetry(error, config.__retryCount)) {
      config.__retryCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 1000 * config.__retryCount));
      return api(config);
    }

    if (!error.response) {
      const event = new CustomEvent('api:connection-error', {
        detail: { message: 'Cannot connect to the server. Please ensure the backend is running.' }
      });
      window.dispatchEvent(event);
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/login', data),
  register: (data) => api.post('/register', data),
  forgotPassword: (data) => api.post('/forgot-password', data),
  resetPassword: (data) => api.post('/reset-password', data),
};

export const staffAPI = {
  getProfile: () => api.get('/staff/profile'),
  updateProfile: (data) => api.put('/staff/update', data),
  updateStaffById: (id, data) => api.put(`/staff/${id}/update`, data),
  getAllStaff: (params) => api.get('/staff/list', { params }),
  createStaff: (data) => api.post('/staff/create', data),
  toggleActive: (id) => api.put(`/staff/${id}/toggle-active`),
  deleteStaff: (id) => api.post(`/staff/${id}/delete`),
  uploadProfilePhoto: (formData) => api.post('/staff/profile/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  removeProfilePhoto: () => api.delete('/staff/profile/photo'),
  getProfilePhotos: () => api.get('/staff/profile/photos'),
  uploadProfilePhotoNew: (formData) => api.post('/staff/profile/photos', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deleteProfilePhoto: (id) => api.delete(`/staff/profile/photo/${id}`),
  setActivePhoto: (id) => api.put(`/staff/profile/photo/${id}/active`),
  getAvatars: () => api.get('/staff/avatars'),
  setAvatar: (avatarId) => api.put('/staff/avatar', { avatar_id: avatarId }),
  getAvatarUrl: (filename) => filename ? `${API_BASE_URL_ENCODED}/staff/avatar/${encodeURIComponent(filename)}` : null,
  uploadStaffPhoto: (id, formData) => api.post(`/staff/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  removeStaffPhoto: (id) => api.delete(`/staff/${id}/photo`),
  getProfilePhotoUrl: (filename) => filename ? `${API_BASE_URL_ENCODED}/staff/profile/photo/${encodeURIComponent(filename)}?v=${encodeURIComponent(filename)}` : null,
  getAcademicYears: () => api.get('/academic-years'),
  createAcademicYear: (data) => api.post('/academic-years', data),
  activateAcademicYear: (id) => api.put(`/academic-years/${id}/activate`),
  deleteAcademicYear: (id) => api.post(`/academic-years/${id}/delete`),
  getNotifications: () => api.get('/notifications'),
  markNotificationRead: (id) => api.post(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.post('/notifications/read-all'),
};

export const appraisalAPI = {
  saveDraft: (data) => api.post('/appraisal/save', data),
  submit: (data) => api.post('/appraisal/submit', data),
  deleteAppraisal: (id) => api.post(`/appraisal/${id}/delete`),
  getList: (params) => api.get('/appraisal/list', { params }),
  getById: (id) => api.get(`/appraisal/${id}`),
  getByStaffAndYear: (staffId, yearId) => api.get(`/appraisal/staff/${staffId}/year/${yearId}`),
  recalculateScores: (id) => api.post(`/appraisal/${id}/recalculate`),
  generatePDF: (id) => api.get(`/report/${id}/pdf`, { responseType: 'blob' }),
  generateCertificate: (id) => api.get(`/report/${id}/certificate`, { responseType: 'blob' }),
};

export const approvalAPI = {
  review: (id, data) => api.post(`/approval/${id}`, data),
  getPending: () => api.get('/approval/pending'),
  getHistory: (appraisalId) => api.get(`/approval/history/${appraisalId}`),
  getByDepartment: (dept) => api.get(`/approval/department/${dept}`),
};

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getDepartmentWise: () => api.get('/analytics/department'),
  getLeaderboard: (limit) => api.get('/analytics/leaderboard', { params: { limit } }),
  getYearlyTrends: () => api.get('/analytics/trends'),
};

export const documentAPI = {
  upload: (formData) => api.post('/document/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getById: (id) => api.get(`/document/${id}`),
  getByAppraisal: (appraisalId) => api.get(`/document/appraisal/${appraisalId}`),
  verify: (id, data) => api.post(`/document/${id}/verify`, data),
  serveFile: (id) => `${API_BASE_URL_ENCODED}/document/${id}/serve`,
  getAll: (params) => api.get('/document/list', { params }),
  delete: (id) => api.post(`/document/${id}/delete`),
};

export const galleryAPI = {
  upload: (formData) => api.post('/gallery/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getAll: (params) => api.get('/gallery/list', { params }),
  delete: (id) => api.post(`/gallery/${id}/delete`),
  getPhotoUrl: (filename) => filename ? `${API_BASE_URL_ENCODED}/gallery/photo/${encodeURIComponent(filename)}?v=${encodeURIComponent(filename)}` : null,
};

export const auditAPI = {
  getAll: (params) => api.get('/audit-logs', { params }),
  delete: (id) => api.delete(`/audit-logs/${id}`),
  deleteByUser: (userId) => api.post(`/audit-logs/user/${userId}/delete`),
  clear: () => api.post('/audit-logs/clear'),
  deleteByDateRange: (from, to) => api.post('/audit-logs/delete-by-date', { from, to }),
  bulkDelete: (ids) => api.post('/audit-logs/bulk-delete', { ids }),
};

export default api;
