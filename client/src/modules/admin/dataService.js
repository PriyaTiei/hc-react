import { api } from '../../services/api.js';
export const getRecords = kind => api('/admin/data/' + kind);
export const getHistory = type => api('/admin/data/history/' + type);
export const updateRecords = body => api('/admin/data/update', body);
export const deleteRecords = body => api('/admin/data/delete', body);
