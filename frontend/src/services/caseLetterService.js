import api from '../api/axiosConfig.js';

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

export function getCaseLetters(inspectionId) {
	const config = inspectionId ? { params: { id_berita_acara: inspectionId } } : undefined;
	return api.get('/case-letters', config).then((response) => response.data);
}

export function getNextLetterNumber(type) {
	return api.get('/case-letters/next-number', { params: { jenis_surat: type } })
		.then((response) => response.data);
}

export function createCaseLetter(letter, photoFiles = []) {
	return api.post('/case-letters', toFormData(letter, photoFiles)).then((response) => response.data);
}

export function updateCaseLetter(id, letter, photoFiles = []) {
	return api.post(`/case-letters/${encodeURIComponent(id)}`, toFormData(letter, photoFiles, true))
		.then((response) => response.data);
}

export function deleteCaseLetter(id) {
	return api.delete(`/case-letters/${encodeURIComponent(id)}`);
}
