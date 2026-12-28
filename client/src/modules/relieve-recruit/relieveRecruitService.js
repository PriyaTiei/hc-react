import { api } from '../../services/api.js';
const get = (path, params) => api('/relieve-recruit' + path + (params ? '?' + new URLSearchParams(params) : ''));
export const getMeta = () => get('/meta');
export const getRelieving = p => get('/relieving', p);
export const getVolumeBudget = p => get('/volume-budget', p);
