import api from '../api/axiosConfig.js';

function downloadBlob(blob, filename) {
	const url = window.URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

async function getBlob(url) {
	try {
		return await api.get(url, { responseType: 'blob' });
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
}

export async function getCaseLetterTemplates() {
	const response = await api.get('/case-letter-templates');
	return response.data.templates;
}

export function createCaseLetterTemplate(type, file) {
	const formData = new FormData();
	formData.append('jenis_surat', type);
	formData.append('template', file);
	return api.post('/case-letter-templates', formData).then((response) => response.data);
}

export function updateCaseLetterTemplate(type, file) {
	const formData = new FormData();
	formData.append('_method', 'PUT');
	formData.append('template', file);
	return api.post(`/case-letter-templates/${encodeURIComponent(type)}`, formData)
		.then((response) => response.data);
}

export async function downloadCaseLetterTemplate(type) {
	const response = await getBlob(`/case-letter-templates/${encodeURIComponent(type)}/download`);
	downloadBlob(response.data, `${type}.docx`);
}

export function deleteCaseLetterTemplate(type) {
	return api.delete(`/case-letter-templates/${encodeURIComponent(type)}`);
}
