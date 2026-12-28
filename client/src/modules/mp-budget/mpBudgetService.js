import { api } from '../../services/api.js';
const u = '/mp-budget';
export const get = path => api(u + path);
export const post = (path, body) => api(u + path, body);
