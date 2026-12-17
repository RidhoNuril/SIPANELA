export const MONTH_NAMES = [
	'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
	'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// Mengubah Date menjadi string ISO tanggal lokal (YYYY-MM-DD) tanpa pergeseran zona waktu.
export function toIsoDate(date) {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

// Mengubah string ISO tanggal lokal menjadi Date pada tengah malam lokal.
export function parseIsoDate(isoDate) {
	const [year, month, day] = String(isoDate).split('-').map(Number);
	return new Date(year, (month || 1) - 1, day || 1);
}

// Mendapatkan tanggal Senin dari minggu yang memuat tanggal acuan.
export function getMondayIso(date = new Date()) {
	const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
	const currentDay = monday.getDay() || 7;
	monday.setDate(monday.getDate() - currentDay + 1);
	return toIsoDate(monday);
}

// Menggeser tanggal ISO sejumlah hari tertentu.
export function shiftIsoDate(isoDate, days) {
	const date = parseIsoDate(isoDate);
	date.setDate(date.getDate() + days);
	return toIsoDate(date);
}

// Memformat tanggal singkat berbahasa Indonesia, misalnya "14 Des".
export function formatShortDate(date) {
	return `${date.getDate()} ${SHORT_MONTH_NAMES[date.getMonth()]}`;
}

// Memformat rentang satu minggu (Senin–Minggu) menjadi "14 Des – 20 Des 2026".
export function formatWeekRangeLabel(weekStartIso) {
	if (!weekStartIso) return '';
	const start = parseIsoDate(weekStartIso);
	const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
	const endLabel = `${formatShortDate(end)} ${end.getFullYear()}`;

	return start.getFullYear() === end.getFullYear()
		? `${formatShortDate(start)} – ${endLabel}`
		: `${formatShortDate(start)} ${start.getFullYear()} – ${endLabel}`;
}
