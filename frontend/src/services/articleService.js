import api, { getCached } from '../api/axiosConfig.js';
import { getCategories } from './categoryService.js';

// Mengubah data artikel dari API ke bentuk yang digunakan antarmuka.
function mapArticle(article) {
	return {
		id: article.id_artikel,
		id_category: article.id_category,
		image: api.getUri({ url: article.image_url }),
		judul: article.judul,
		kategori: article.kategori,
		status: article.status,
		penulis: article.penulis,
		konten: article.deskripsi,
		visibility: article.visibility,
		tanggal_upload: article.tanggal_upload,
	};
}

// Menyusun data dan berkas formulir untuk dikirim melalui API.
function toFormData(article) {
	const formData = new FormData();
	formData.append('judul', article.judul);
	formData.append('id_category', String(article.id_category));
	formData.append('deskripsi', article.konten);
	if (article.visibility) {
		formData.append('visibility', article.visibility);
	}
	if (article.thumbnail) {
		formData.append('thumbnail', article.thumbnail);
	}
	return formData;
}

// Mengambil daftar artikel dari API.
export function getArticles() {
	return getCached('/articles')
		.then((response) => response.data.articles.map(mapArticle));
}

// Mengambil kategori yang tersedia untuk penyaringan artikel.
export function getArticleFilterCategories() {
	return getCategories().then((categories) => categories.map((category) => category.nama_kategori));
}

// Mengambil kategori yang tersedia pada formulir artikel.
export function getArticleFormCategories() {
	return getCategories();
}

// Mengambil detail artikel berdasarkan ID melalui API.
export function getArticleById(id) {
	return getCached(`/articles/${encodeURIComponent(id)}`)
		.then((response) => mapArticle(response.data.article));
}

// Mengirim artikel baru ke API dalam format yang mendukung unggahan thumbnail.
export function createArticle(article) {
	return api.post('/articles', toFormData(article))
		.then((response) => mapArticle(response.data.article));
}

// Mengirim perubahan artikel ke API dalam format yang mendukung unggahan thumbnail.
export function updateArticle(id, article) {
	const formData = toFormData(article);
	formData.append('_method', 'PUT');
	return api.post(`/articles/${encodeURIComponent(id)}`, formData)
		.then((response) => mapArticle(response.data.article));
}

// Menghapus artikel melalui API.
export function deleteArticle(id) {
	return api.delete(`/articles/${encodeURIComponent(id)}`).then((response) => response.data);
}