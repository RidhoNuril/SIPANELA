import api, { getCached } from '../api/axiosConfig.js';

// Mengambil daftar kategori artikel melalui API.
export function getCategories() {
	return getCached('/categories').then((response) => response.data.categories);
}

// Mengambil kategori berdasarkan ID melalui API.
export function getCategoryById(id) {
	return getCached(`/categories/${encodeURIComponent(id)}`).then((response) => response.data.category);
}

// Mengirim kategori baru melalui API.
export function createCategory(category) {
	return api.post('/categories', category).then((response) => response.data.category);
}

// Memperbarui kategori sesuai masukan terbaru.
export function updateCategory(id, category) {
	return api.put(`/categories/${encodeURIComponent(id)}`, category)
		.then((response) => response.data.category);
}

// Menghapus kategori melalui API.
export function deleteCategory(id) {
	return api.delete(`/categories/${encodeURIComponent(id)}`).then((response) => response.data);
}