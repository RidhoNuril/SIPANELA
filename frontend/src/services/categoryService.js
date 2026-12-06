import api, { getCached } from '../api/axiosConfig.js';

export function getCategories() {
	return getCached('/categories').then((response) => response.data.categories);
}

export function getCategoryById(id) {
	return getCached(`/categories/${encodeURIComponent(id)}`).then((response) => response.data.category);
}

export function createCategory(category) {
	return api.post('/categories', category).then((response) => response.data.category);
}

export function updateCategory(id, category) {
	return api.put(`/categories/${encodeURIComponent(id)}`, category)
		.then((response) => response.data.category);
}

export function deleteCategory(id) {
	return api.delete(`/categories/${encodeURIComponent(id)}`).then((response) => response.data);
}
