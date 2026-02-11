import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Auto-logout on 401
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(err);
    }
);

// Auth
export const login = (data) => api.post('/auth/login', data);
export const register = (data) => api.post('/auth/register', data);
export const getMe = () => api.get('/auth/me');

// Hospital
export const getHospital = () => api.get('/hospital');
export const updateCapacity = (data) => api.put('/hospital/capacity', data);
export const getActivity = (limit = 20) => api.get(`/hospital/activity?limit=${limit}`);

// Patients
export const getPatients = (status) => api.get(`/patients${status ? `?status=${status}` : ''}`);
export const getPatient = (id) => api.get(`/patients/${id}`);
export const createPatient = (data) => api.post('/patients', data);
export const confirmPatient = (id) => api.put(`/patients/${id}/confirm`);
export const rejectPatient = (id) => api.put(`/patients/${id}/reject`);
export const arrivePatient = (id, data) => api.put(`/patients/${id}/arrive`, data);
export const handoffPatient = (id, data) => api.put(`/patients/${id}/handoff`, data);
export const outcomePatient = (id, data) => api.put(`/patients/${id}/outcome`, data);

// Analytics
export const getTodayStats = () => api.get('/analytics/today');
export const getHistory = (days = 7) => api.get(`/analytics/history?days=${days}`);

export default api;
