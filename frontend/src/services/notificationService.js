import api, { getCached } from '../api/axiosConfig.js';

export function getNotifications() {
    return getCached('/notifications').then((response) => response.data);
}

export function markNotificationsAsRead() {
    return api.patch('/notifications/read').then((response) => response.data);
}
