// src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'https://vphone-backend.onrender.com/api',
  timeout: 30000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally (token expiration, not login errors)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Only auto-redirect for 401 if we have a token (meaning token is invalid/expired)
    // Don't redirect for login/register endpoints or when there's no token
    if (err.response?.status === 401 && localStorage.getItem('token')) {
      const url = err.config?.url || '';
      // Skip auto-redirect for auth endpoints (they handle their own errors)
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Currencies ──────────────────────────────────────────────────────────────────
export const SUPPORTED_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸', region: 'International' },
  { code: 'XAF', name: 'Central African CFA Franc', symbol: 'FCFA', flag: '🇨🇲', region: 'Central Africa' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', flag: '🇳🇬', region: 'West Africa' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', flag: '🇰🇪', region: 'East Africa' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', flag: '🇿🇦', region: 'Southern Africa' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵', flag: '🇬🇭', region: 'West Africa' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh', flag: '🇺🇬', region: 'East Africa' },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh', flag: '🇹🇿', region: 'East Africa' },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'FRw', flag: '🇷🇼', region: 'East Africa' },
  { code: 'MWK', name: 'Malawian Kwacha', symbol: 'MK', flag: '🇲🇼', region: 'Southern Africa' },
  { code: 'ZMW', name: 'Zambian Kwacha', symbol: 'ZK', flag: '🇿🇲', region: 'Southern Africa' },
  { code: 'ETB', name: 'Ethiopian Birr', symbol: 'Br', flag: '🇪🇹', region: 'East Africa' },
  { code: 'EGP', name: 'Egyptian Pound', symbol: '£', flag: '🇪🇬', region: 'North Africa' },
  { code: 'MAD', name: 'Moroccan Dirham', symbol: 'د.م.', flag: '🇲🇦', region: 'North Africa' },
  { code: 'MUR', name: 'Mauritian Rupee', symbol: '₨', flag: '🇲🇺', region: 'Islands' },
  { code: 'SOS', name: 'Somali Shilling', symbol: 'Sh', flag: '🇸🇴', region: 'East Africa' },
];

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  changePasswordForgot: (email, newPassword) => api.post('/auth/change-password-forgot', { email, newPassword }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  changePassword: (currentPassword, newPassword) => api.post('/auth/change-password', { currentPassword, newPassword }),
  updateCurrency: (currency) => api.put('/auth/update-currency', { currency }),
};

// ─── Payments ─────────────────────────────────────────────────────────────────
export const paymentAPI = {
  fapshiInitiate: (amount) => api.post('/payments/fapshi/initiate', { amount }),
  monetbilInitiate: (amount) => api.post('/payments/monetbil/initiate', { amount }),
  getTransactions: (page = 1) => api.get(`/payments/transactions?page=${page}`),
};

// ─── Numbers ─────────────────────────────────────────────────────────────────
export const numberAPI = {
  getCountries: () => api.get('/numbers/countries'),
  getServices: (countryIso) => api.get(`/numbers/services/${countryIso}`),
  buyNumber: (data) => api.post('/numbers/buy', data),
  getOrders: (page = 1) => api.get(`/numbers/orders?page=${page}`),
  getOrder: (id) => api.get(`/numbers/orders/${id}`),
  checkSMS: (id) => api.get(`/numbers/orders/${id}/sms`),
  cancelOrder: (id) => api.post(`/numbers/orders/${id}/cancel`),
};

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (page = 1) => api.get(`/admin/users?page=${page}`),
  adjustBalance: (id, amount, note) => api.put(`/admin/users/${id}/balance`, { amount, note }),
  toggleUser: (id) => api.put(`/admin/users/${id}/toggle`),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
  toggleCountry: (iso) => api.put(`/admin/countries/${iso}/toggle`),
  toggleService: (code) => api.put(`/admin/services/${code}/toggle`),
  getDeposits: (page = 1) => api.get(`/admin/deposits?page=${page}`),
  // Sync & pricing
  syncCountries: () => api.post('/admin/sync/countries'),
  syncServices: () => api.post('/admin/sync/services'),
  getAllCountries: (search = '') => api.get(`/admin/countries?search=${search}`),
  getAllServices: (search = '') => api.get(`/admin/services?search=${search}`),
  getPrices: (countryIso, serviceCode) => api.get(`/admin/prices?country=${countryIso}&service=${serviceCode}`),
  updatePrice: (countryIso, serviceCode, cost, costUsd) => api.put(`/admin/prices`, { countryIso, serviceCode, cost, costUsd }),
};

export default api;
