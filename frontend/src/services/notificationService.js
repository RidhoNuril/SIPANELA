import api, { getCached } from '../api/axiosConfig.js';

// Mengambil notifikasi pengguna melalui API.
export function getNotifications() {
    return getCached('/notifications').then((response) => response.data);
}

// Menandai notifikasi pengguna sebagai telah dibaca melalui API.
export function markNotificationsAsRead() {
    return api.patch('/notifications/read').then((response) => response.data);
}