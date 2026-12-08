import api, { getCached } from '../api/axiosConfig.js';

// Mengambil daftar survei kepuasan melalui API.
export function getSatisfactionSurveys() {
	return getCached('/surveys').then((response) => response.data.surveys);
}

// Mengambil survei kepuasan untuk laporan tertentu melalui API.
export function getSatisfactionSurvey(reportId) {
	return getCached(`/surveys/${encodeURIComponent(reportId)}`).then((response) => response.data);
}

// Mengirim jawaban survei kepuasan melalui API.
export function submitSatisfactionSurvey(reportId, ratings) {
	return api.post(`/surveys/${encodeURIComponent(reportId)}`, { ratings })
		.then((response) => response.data);
}