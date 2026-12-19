// src/services/api.js
const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
const API_BASE_URL = `${API_ORIGIN}/api`;

const getAuthToken = () => localStorage.getItem('token');

let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

let refreshPromise = null;

const tryRefreshToken = async () => {
    if (!refreshPromise) {
        refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
        })
            .then(async (res) => {
                if (!res.ok) return null;
                const data = await res.json().catch(() => null);
                if (data?.success && data.token) {
                    localStorage.setItem('token', data.token);
                    if (data.user) {
                        localStorage.setItem('user', JSON.stringify(data.user));
                    }
                    return data.token;
                }
                return null;
            })
            .catch(() => null)
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
};

const clearSessionAndRedirect = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler('Session expired, please log in again');
    } else if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
    }
};

// Shared request helper: JSON parsing, Authorization header, server error propagation, and 401 handling
const request = async (path, options = {}, { useBaseUrl = true, skipAuthRefresh = false, _retried = false } = {}) => {
    const url = useBaseUrl ? `${API_BASE_URL}${path}` : path;
    const token = getAuthToken();

    const headers = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(options.headers || {}),
    };

    let response;
    try {
        response = await fetch(url, {
            ...options,
            headers,
            credentials: 'include',
        });
    } catch (error) {
        console.error(`Network error for ${url}:`, error);
        return {
            success: false,
            networkError: true,
            message: 'Network error. Please check your connection and try again.',
        };
    }

    let data = null;
    try {
        const text = await response.text();
        data = text ? JSON.parse(text) : {};
    } catch {
        data = {};
    }

    if (response.status === 401 && !skipAuthRefresh) {
        if (!_retried) {
            const newToken = await tryRefreshToken();
            if (newToken) {
                return request(path, options, { useBaseUrl, skipAuthRefresh, _retried: true });
            }
        }
        clearSessionAndRedirect();
        return {
            success: false,
            status: 401,
            message: data?.message || 'Session expired, please log in again',
        };
    }

    if (!response.ok) {
        return {
            success: false,
            status: response.status,
            message: data?.message || `Request failed with status ${response.status}`,
            ...(data?.errors && { errors: data.errors }),
        };
    }

    return data;
};

export const api = {
    testConnection: async () => {
        const data = await request('', {}, { skipAuthRefresh: true });
        return data.networkError ? { message: 'Backend connection failed' } : data;
    },

    healthCheck: async () => {
        const data = await request(`${API_ORIGIN}/health`, {}, { useBaseUrl: false, skipAuthRefresh: true });
        return data.networkError ? { status: 'Error' } : data;
    },

    // Auth routes
    login: async (credentials) =>
        request(
            '/auth/login',
            { method: 'POST', body: JSON.stringify(credentials) },
            { skipAuthRefresh: true }
        ),

    register: async (userData) =>
        request(
            '/auth/register',
            { method: 'POST', body: JSON.stringify(userData) },
            { skipAuthRefresh: true }
        ),

    getCurrentUser: async () => {
        if (!getAuthToken()) {
            return { success: false, message: 'No token found' };
        }
        return request('/auth/me', { method: 'GET' });
    },

    logout: async () => {
        try {
            await request('/auth/logout', { method: 'POST' }, { skipAuthRefresh: true });
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return { success: true, message: 'Logged out successfully' };
    },

    forgotPassword: async (email) =>
        request(
            '/auth/forgot-password',
            { method: 'POST', body: JSON.stringify({ email }) },
            { skipAuthRefresh: true }
        ),

    resetPassword: async (token, password) =>
        request(
            '/auth/reset-password',
            { method: 'POST', body: JSON.stringify({ token, password }) },
            { skipAuthRefresh: true }
        ),

    completeOnboarding: async () =>
        request('/auth/onboarding/complete', { method: 'POST' }),

    deleteAccount: async (password) =>
        request('/auth/account', {
            method: 'DELETE',
            body: JSON.stringify({ password }),
        }),

    // Appointments
    getAppointments: async () => {
        const data = await request('/appointments');
        return data.data || [];
    },

    createAppointment: async (appointmentData) =>
        request('/appointments', {
            method: 'POST',
            body: JSON.stringify(appointmentData),
        }),

    updateAppointment: async (appointmentId, updateData) =>
        request(`/appointments/${appointmentId}`, {
            method: 'PUT',
            body: JSON.stringify(updateData),
        }),

    deleteAppointment: async (appointmentId) =>
        request(`/appointments/${appointmentId}`, { method: 'DELETE' }),

    // Users
    getUsers: async () => {
        const data = await request('/users');
        return data.data || [];
    },

    // Doctors
    getDoctors: async (params = {}) => {
        const query = new URLSearchParams();
        if (params.availableOnly) query.set('availableOnly', 'true');
        if (params.specialization) query.set('specialization', params.specialization);
        if (params.search) query.set('search', params.search);
        const qs = query.toString();
        const data = await request(`/doctors${qs ? `?${qs}` : ''}`, {}, { skipAuthRefresh: true });
        return data.data || [];
    },

    getBookedSlots: async (doctorId, date) => {
        if (!doctorId || !date) {
            return { success: true, bookedSlots: [], isAvailable: true };
        }
        const query = new URLSearchParams({ doctorId, date });
        return request(`/appointments/slots?${query.toString()}`);
    },

    getDoctorByUserId: async (userId) => request(`/doctors/user/${userId}`),

    updateDoctorAvailability: async (payload) =>
        request('/doctors/availability', {
            method: 'PUT',
            body: JSON.stringify(payload),
        }),

    // Patients
    getPatients: async () => {
        const data = await request('/patients');
        return data.data || [];
    },

    getMyPatientProfile: async () => request('/patients/my-profile'),

    // Staff
    getStaff: async () => {
        const data = await request('/staff');
        return data.data || [];
    },

    getStaffDashboard: async () => request('/staff/dashboard'),
};

export const authAPI = {
    login: (credentials) => api.login(credentials),
    register: (userData) => api.register(userData),
    getCurrentUser: () => api.getCurrentUser(),
    logout: () => api.logout(),
};

export default api;
