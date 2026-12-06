import api, {getCached} from '../api/axiosConfig.js';
import { ADMIN_REPORT_CACHE_TTL } from './reportService.js';

export function getFieldInspections() {
	return getCached('/field-inspections', { ttl: ADMIN_REPORT_CACHE_TTL }).then((response) => response.data.berita_acara);
}

export function getFieldInspectionById(id) {
	return getCached(`/field-inspections/${encodeURIComponent(id)}`, { ttl: ADMIN_REPORT_CACHE_TTL })
		.then((response) => response.data.berita_acara);
}

function toFormData(inspection, isUpdate = false) {
	const formData = new FormData();

	if (isUpdate) formData.append('_method', 'PUT');
	Object.entries(inspection).forEach(([key, value]) => {
		if (key === 'foto_hasil') {
			value.forEach((photo) => formData.append('foto_hasil[]', photo));
		} else if (Array.isArray(value)) {
			formData.append(key, JSON.stringify(value));
		} else if (value !== null && value !== undefined) {
			formData.append(key, value);
		}
	});

	return formData;
}

export function createFieldInspection(inspection) {
	return api.post('/field-inspections', toFormData(inspection))
		.then((response) => response.data.berita_acara);
}

export function updateFieldInspection(id, inspection) {
	return api.post(`/field-inspections/${encodeURIComponent(id)}`, toFormData(inspection, true))
		.then((response) => response.data.berita_acara);
}

export function deleteFieldInspection(id) {
	return api.delete(`/field-inspections/${encodeURIComponent(id)}`);
}

export function getFieldInspectionPhoto(photoUrl) {
	return api.get(photoUrl, {
		responseType: 'blob',
		headers: { Accept: 'application/json, image/*' },
	}).then((response) => response.data);
}
