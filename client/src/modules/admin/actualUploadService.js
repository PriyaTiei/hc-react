import { api } from '../../services/api.js';

export const saveSnapshot = (asOnDate, records, fileName) => api('/admin/actual-upload', { asOnDate, records, fileName });
