import api, { getCached } from '../api/axiosConfig.js';

export function getUsers() {
	return getCached('/users').then((response) => response.data.users);
}

export function getUserById(id) {
	return getCached(`/users/${encodeURIComponent(id)}`).then((response) => response.data.user);
}

export function createUser(user) {
	return api.post('/users', user).then((response) => response.data.user);
}

export function updateUser(id, user) {
	return api.put(`/users/${encodeURIComponent(id)}`, user)
		.then((response) => response.data.user);
}

export function deleteUser(id) {
	return api.delete(`/users/${encodeURIComponent(id)}`).then((response) => response.data);
}
