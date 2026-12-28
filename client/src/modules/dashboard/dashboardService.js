import { api } from '../../services/api.js';
const get = (name, params) => api('/dashboard/' + name + (params ? '?' + new URLSearchParams(params) : ''));
export const getMeta = () => get('meta');
export const getOverview = p => get('overview', p);
export const getMonthly = p => get('monthly', p);
export const getReport = p => get('report', p);
