import api, { getCached } from '../api/axiosConfig.js';

// Mengambil daftar pengguna melalui API.
export function getUsers() {
	return getCached('/users').then((response) => response.data.users);
}

// Mengambil pengguna berdasarkan ID melalui API.
export function getUserById(id) {
	return getCached(`/users/${encodeURIComponent(id)}`).then((response) => response.data.user);
}

// Mengirim data pengguna baru melalui API.
export function createUser(user) {
	return api.post('/users', user).then((response) => response.data.user);
}

// Memperbarui pengguna sesuai masukan terbaru.
export function updateUser(id, user) {
	return api.put(`/users/${encodeURIComponent(id)}`, user)
		.then((response) => response.data.user);
}

// Menghapus pengguna melalui API.
export function deleteUser(id) {
	return api.delete(`/users/${encodeURIComponent(id)}`).then((response) => response.data);
}