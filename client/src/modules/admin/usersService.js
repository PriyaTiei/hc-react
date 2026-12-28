import { api } from '../../services/api.js';
export const getUsers = () => api('/admin/users');
export const getUserHistory = () => api('/admin/users/history');
export const saveUser = (user, editing) => api('/admin/users/save', { user, editing });
export const deleteUser = empId => api('/admin/users/delete', { empId });
