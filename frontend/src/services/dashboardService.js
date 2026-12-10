import { getCached } from '../api/axiosConfig.js';
import { ADMIN_REPORT_CACHE_TTL } from './reportService.js';

export const DASHBOARD_PERIODS = ['Mingguan', 'Bulanan', 'Tahunan'];

const activeStatuses = new Set(['menunggu', 'diverifikasi', 'investigasi']);

// Mengambil laporan yang dipakai untuk menghitung ringkasan dashboard.
export function getDashboardReports() {
	return getCached('/reports', { ttl: ADMIN_REPORT_CACHE_TTL })
		.then((response) => response.data.reports || []);
}

// Mengambil daftar petugas untuk pilihan penugasan pada dashboard.
export function getDashboardAssignees() {
	return getCached('/reports/assignees').then((response) => response.data.users || []);
}

// Mengelompokkan laporan menjadi kartu statistik dan data grafik.
export function buildDashboardData(reports, period, now = new Date()) {
	const chart = createChart(period, now);
	const reportsInPeriod = reports.filter((report) => addReportToChart(report, chart, period, now));

	return {
		cards: {
			masuk: reportsInPeriod.filter((report) => activeStatuses.has(report.status)).length,
			selesai: reportsInPeriod.filter((report) => report.status === 'selesai').length,
			ditolak: reportsInPeriod.filter((report) => report.status === 'ditolak').length,
			total: reportsInPeriod.length,
		},
		chart,
	};
}

// Membentuk rentang waktu yang digunakan untuk grafik dashboard.
function createChart(period, now) {
	if (period === 'Mingguan') {
		const startOfWeek = new Date(now);
		const currentDay = startOfWeek.getDay() || 7;
		startOfWeek.setDate(startOfWeek.getDate() - currentDay + 1);
		startOfWeek.setHours(0, 0, 0, 0);

		return ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Ming'].map((label, index) => ({
			label,
			start: addDays(startOfWeek, index),
			masuk: 0,
			selesai: 0,
			ditolak: 0,
		}));
	}

	if (period === 'Bulanan') {
		const year = now.getFullYear();
		const month = now.getMonth();
		const lastDay = new Date(year, month + 1, 0).getDate();
		const weekCount = Math.ceil(lastDay / 7);

		return Array.from({ length: weekCount }, (_, index) => ({
			label: `W${index + 1}`,
			start: new Date(year, month, index * 7 + 1),
			masuk: 0,
			selesai: 0,
			ditolak: 0,
		}));
	}

	return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
		.map((label, index) => ({
			label,
			start: new Date(now.getFullYear(), index, 1),
			masuk: 0,
			selesai: 0,
			ditolak: 0,
		}));
}

// Menambahkan satu laporan ke periode grafik yang sesuai.
function addReportToChart(report, chart, period, now) {
	const reportDate = new Date(report.waktu);
	if (Number.isNaN(reportDate.getTime())) return false;

	let index = -1;
	if (period === 'Mingguan') {
		index = chart.findIndex((item) => isSameDate(item.start, reportDate));
	} else if (period === 'Bulanan') {
		if (reportDate.getFullYear() === now.getFullYear() && reportDate.getMonth() === now.getMonth()) {
			index = Math.floor((reportDate.getDate() - 1) / 7);
		}
	} else if (reportDate.getFullYear() === now.getFullYear()) {
		index = reportDate.getMonth();
	}

	if (index < 0 || !chart[index]) return false;

	if (activeStatuses.has(report.status)) chart[index].masuk += 1;
	if (report.status === 'selesai') chart[index].selesai += 1;
	if (report.status === 'ditolak') chart[index].ditolak += 1;
	return true;
}

// Menghitung tanggal beberapa hari dari tanggal acuan.
function addDays(date, days) {
	const result = new Date(date);
	result.setDate(result.getDate() + days);
	return result;
}

// Membandingkan dua tanggal berdasarkan hari kalender.
function isSameDate(first, second) {
	return first.getFullYear() === second.getFullYear()
		&& first.getMonth() === second.getMonth()
		&& first.getDate() === second.getDate();
}