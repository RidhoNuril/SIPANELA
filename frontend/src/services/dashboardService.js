import { getCached } from '../api/axiosConfig.js';
import { ADMIN_REPORT_CACHE_TTL } from './reportService.js';

export const DASHBOARD_PERIODS = ['Harian', 'Mingguan', 'Bulanan'];

export const DASHBOARD_MODE_BY_TAB = {
	Harian: 'daily',
	Mingguan: 'weekly',
	Bulanan: 'monthly',
};

export const EMPTY_DASHBOARD_STATISTICS = {
	mode: 'daily',
	period: { year: null, month: null, week_start: null, range_label: '' },
	cards: { masuk: 0, selesai: 0, ditolak: 0, total: 0 },
	trend: [],
	reporter_distribution: [],
	reporter_total: 0,
	category_distribution: [],
	available_years: [],
};

// Mengambil laporan yang dipakai untuk pilihan penugasan pada dashboard.
export function getDashboardAssignees() {
	return getCached('/reports/assignees').then((response) => response.data.users || []);
}

// Mengambil statistik dashboard sesuai filter periode aktif (harian, mingguan, bulanan).
export function getDashboardStatistics({ mode = 'daily', weekStart, month, year } = {}) {
	const params = { mode };
	if (mode === 'daily' && weekStart) params.week_start = weekStart;
	if (mode === 'weekly') {
		if (month) params.month = month;
		if (year) params.year = year;
	}
	if (mode === 'monthly' && year) params.year = year;

	return getCached('/reports/statistics', { ttl: ADMIN_REPORT_CACHE_TTL, params })
		.then((response) => response.data);
}