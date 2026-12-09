import api, { getCached } from '../api/axiosConfig.js';

// Menyusun data dan berkas formulir untuk dikirim melalui API.
function toFormData(letter, photoFiles = [], isUpdate = false) {
	const formData = new FormData();
	if (isUpdate) formData.append('_method', 'PUT');

	Object.entries(letter).forEach(([key, value]) => {
		if (key === 'data_surat' || key === 'foto_bukti') {
			formData.append(key, JSON.stringify(value));
		} else if (value !== null && value !== undefined) {
			formData.append(key, value);
		}
	});

	photoFiles.forEach((photo) => formData.append('foto_bukti_upload[]', photo));
	return formData;
}

// Mengambil arsip surat untuk berita acara tertentu melalui API.
export function getCaseLetters(inspectionId) {
	const config = inspectionId ? { params: { id_berita_acara: inspectionId } } : undefined;
	return getCached('/case-letters', config).then((response) => response.data);
}

// Menerbitkan surat beserta lampiran yang dipilih melalui API.
export function createCaseLetter(letter, photoFiles = []) {
	return api.post('/case-letters', toFormData(letter, photoFiles)).then((response) => response.data);
}

// Memperbarui kasus surat sesuai masukan terbaru.
export function updateCaseLetter(id, letter, photoFiles = []) {
	return api.post(`/case-letters/${encodeURIComponent(id)}`, toFormData(letter, photoFiles, true))
		.then((response) => response.data);
}

// Menghapus surat melalui API.
export function deleteCaseLetter(id) {
	return api.delete(`/case-letters/${encodeURIComponent(id)}`);
}

// Mengunduh dokumen Word yang dibuat backend untuk surat kasus terpilih.
export async function downloadCaseLetterDocx(id, number) {
	let response;
	try {
		response = await api.get(`/case-letters/${encodeURIComponent(id)}/docx`, {
			responseType: 'blob',
		});
	} catch (error) {
		if (typeof Blob !== 'undefined' && error.response?.data instanceof Blob) {
			const body = await error.response.data.text();
			try {
				error.response.data = JSON.parse(body);
			} catch {
				error.response.data = { message: body };
			}
		}
		throw error;
	}
	const filename = String(number || 'surat-kasus')
		.replace(/[<>:"/\\|?*]/g, '-')
		.split('')
		.filter((character) => character.charCodeAt(0) >= 0x20)
		.join('')
		.replace(/[. ]+$/g, '') || 'surat-kasus';
	const url = window.URL.createObjectURL(response.data);
	const link = document.createElement('a');
	link.href = url;
	link.download = `${filename}.docx`;
	document.body.appendChild(link);
	link.click();
	link.remove();
	window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}