import api, { getCached } from '../api/axiosConfig.js';
import { withMockDelay } from './mockUtils.js';

const USE_MOCK = true;
export const ADMIN_REPORT_CACHE_TTL = 12_000;

export const INITIAL_REPORTS = [
	{
		idTiket: '#SPN-2026-089',
		pelapor: 'Bagus Dwi',
		kategori: 'Pengedaran Narkotika',
		lokasi: 'Area Parkir Belakang Gedung Sakura',
		waktu: '24 Okt 2024, 21:15 WIB',
		status: 'Selesai',
	},
	{
		idTiket: '#SPN-2026-088',
		pelapor: 'Zaki Ridho',
		kategori: 'Pengedaran Narkotika',
		lokasi: 'Gazebo SFS',
		waktu: '24 Okt 2024, 19:40 WIB',
		status: 'Investigasi',
	},
	{
		idTiket: '#SPN-2026-087',
		pelapor: 'Ridho Nuril',
		kategori: 'Penyalahgunaan Narkotika',
		lokasi: 'Sekitar Kantin GKB',
		waktu: '23 Okt 2024, 14:10 WIB',
		status: 'Verifikasi',
	},
	{
		idTiket: '#SPN-2026-086',
		pelapor: 'I Made Dirga',
		kategori: 'Penyalahgunaan Narkotika',
		lokasi: 'Lahan Peternakan Politeknik',
		waktu: '22 Okt 2024, 22:50 WIB',
		status: 'Menunggu',
	},
	{
		idTiket: '#SPN-2026-085',
		pelapor: 'Ikhlasul Amal',
		kategori: 'Pemakai',
		lokasi: 'Lobi Gedung Direktorat Lt. 1',
		waktu: '21 Okt 2024, 08:30 WIB',
		status: 'Di Tolak',
	},
	{
		idTiket: '#SPN-2026-084',
		pelapor: 'Mahasiswa A',
		kategori: 'Penyalahgunaan Narkotika',
		lokasi: 'Koridor Gedung Kuliah Bersama',
		waktu: '20 Okt 2024, 10:00 WIB',
		status: 'Selesai',
	},
	{
		idTiket: '#SPN-2026-083',
		pelapor: 'Dosen B',
		kategori: 'Lainnya',
		lokasi: 'Kantin Fakultas Teknik',
		waktu: '19 Okt 2024, 13:20 WIB',
		status: 'Investigasi',
	},
].map((report) => ({
	...report,
	petugas: '',
	lampiran: null,
}));

export const REPORT_ARCHIVES = [
	{ period: 'Maret 2026', year: 'Tahun 2026', month: 'Oktober', status: 'Terkini & Berjalan', cases: '982 Aduan Terverifikasi', size: '3,4 MB', note: 'Diperbarui 3 jam lalu' },
	{ period: 'Februari 2026', year: 'Tahun 2026', month: 'Oktober', status: 'PDF + XLSX', cases: '1.185 Kasus & Bukti Sitaan', size: '5,1 MB', note: 'Ditandatangani Deputi Penindakan' },
	{ period: 'Januari 2026', year: 'Tahun 2026', month: 'Oktober', status: 'PDF + XLSX', cases: '1.240 Kasus/Aduan Masuk', size: '4,8 MB', note: 'Diverifikasi BNN RI' },
	{ period: 'Desember 2025', year: 'Tahun 2025', month: 'Oktober', status: 'PDF + XLSX', cases: '1.320 Kasus Selesai', size: '4,6 MB', note: '' },
	{ period: 'November 2025', year: 'Tahun 2025', month: 'Oktober', status: 'PDF + XLSX', cases: '1.290 Kasus Selesai', size: '4,4 MB', note: '' },
];

export const REPORT_FILTER_CATEGORIES = [
	'Semua Kategori',
	'Penyalahgunaan Narkotika',
	'Pengedaran Narkotika',
	'Minuman Keras'
];

export const REPORT_FORM_CATEGORIES = [
	'Pengedaran Narkotika',
	'Penyalahgunaan Narkotika',
	'Minuman Keras',
	'Lainnya',
];

// Mengambil kategori yang dapat dipilih pada formulir laporan.
export function getReportFormCategories() {
	return withMockDelay(REPORT_FORM_CATEGORIES);
}

// Mengambil daftar laporan masuk melalui API.
export function getIncomingReports() {
	return getCached('/reports', { ttl: ADMIN_REPORT_CACHE_TTL })
		.then((response) => response.data.reports);
}

// Mengambil laporan yang belum memiliki berita acara.
export function getReportsWithoutBeritaAcara() {
	return getCached('/reports', {
		ttl: ADMIN_REPORT_CACHE_TTL,
		params: { without_berita_acara: 1 },
	}).then((response) => response.data.reports);
}

// Mengambil detail satu laporan berdasarkan ID melalui API.
export function getReportById(id) {
	return getCached(`/reports/${encodeURIComponent(id)}`, { ttl: ADMIN_REPORT_CACHE_TTL })
		.then((response) => response.data.report);
}

// Mengambil daftar petugas yang dapat ditugaskan melalui API.
export function getReportAssignees() {
	return getCached('/reports/assignees').then((response) => response.data.users);
}

// Mengirim laporan baru beserta bukti pendukung melalui API.
export function createReport(report) {
	const formData = new FormData();

	Object.entries(report).forEach(([key, value]) => {
		if (value !== null && value !== undefined) {
			formData.append(key, value);
		}
	});

	return api.post('/reports', formData).then((response) => response.data);
}

// Mengambil laporan terbaru milik pengguna yang sedang masuk melalui API.
export function getMyLatestReport() {
	return getCached('/my-reports').then((response) => response.data);
}

// Membentuk URL akses untuk bukti laporan.
export function getReportEvidenceUrl(evidenceId) {
	return api.getUri({ url: `/my-reports/evidence/${encodeURIComponent(evidenceId)}` });
}

// Mengambil kategori yang tersedia untuk penyaringan laporan.
export function getReportFilterCategories() {
	return USE_MOCK
		? withMockDelay(REPORT_FILTER_CATEGORIES)
		: getCached('/reports/categories').then((response) => response.data);
}


// Mengambil arsip laporan melalui API.
export function getReportArchives() {
	return USE_MOCK
		? withMockDelay(REPORT_ARCHIVES)
		: getCached('/reports/archives').then((response) => response.data);
}

// Mengirim perubahan status dan catatan laporan melalui API.
export function updateReport(id, updates) {
	return api.patch(`/reports/${encodeURIComponent(id)}`, updates).then((response) => response.data.report);
}

// Mengirim perubahan penugasan petugas untuk laporan melalui API.
export function assignReportPetugas(id, idPetugas, tingkatPenanganan) {
	return api.patch(`/reports/${encodeURIComponent(id)}/assignment`, {
		id_petugas: idPetugas,
		tingkat_penanganan: tingkatPenanganan,
	}).then((response) => response.data.report);
}