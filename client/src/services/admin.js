import { api } from './api.js'

// the admin page. the server answers 403 to everyone who is not an admin
export const getAdminStats = () => api('admin/stats')
export const getAdminUsers = () => api('admin/users')
export const deleteUser = (id) => api('admin/users/' + id, 'DELETE')
