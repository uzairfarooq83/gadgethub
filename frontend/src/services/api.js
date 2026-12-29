import axios from 'axios';

// Cookie-based auth: withCredentials sends the HTTP-only JWT cookie on every request.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    err.userMessage = err.response?.data?.message || 'Network error. Please try again.';
    return Promise.reject(err);
  }
);

export default api;
