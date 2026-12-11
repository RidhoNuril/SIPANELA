export const MAX_CASE_LETTERS_PER_INSPECTION = 6;

export const COMMON_LETTER_FIELDS = [
	{ name: 'nama_mahasiswa', label: 'Nama Terlapor', type: 'text', required: true, placeholder: 'Nama Terlapor' },
	{ name: 'npm_prodi', label: 'NPM / NIP', placeholder: 'NPM / NIP Terlapor', type: 'text', required: true},
	{ name: 'jabatan_pihak', label: 'Program Studi / Jabatan', placeholder: 'Kosongkan jika belum diketahui', type: 'text' }
];

export const CASE_LETTER_TYPES = [
	{
		value: 'surat_peringatan',
		label: 'Surat Peringatan',
		description: 'Pemberitahuan resmi mengenai pelanggaran beserta tindakan perbaikan yang diharapkan.',
		recommendedLevels: ['ringan'],
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat Peringatan', type: 'text', required: true, placeholder: 'Contoh: 0001/SP/SATGAS-AN/2026' },
			...COMMON_LETTER_FIELDS,
			{ name: 'tindakan_perbaikan', label: 'Tindakan yang Diharapkan', type: 'textarea', required: true, placeholder: 'Tuliskan tindakan perbaikan yang diharapkan' },
			{ name: 'tingkat_peringatan', label: 'Tingkat Peringatan', type: 'select', required: true, options: ['Pertama', 'Kedua', 'Terakhir'], placeholder: 'Pilih tingkat peringatan' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
	{
		value: 'surat_panggilan_klarifikasi',
		label: 'Surat Panggilan Klarifikasi',
		description: 'Permintaan keterangan dari pihak terkait pada jadwal dan lokasi klarifikasi yang ditentukan.',
		recommendedLevels: ['ringan', 'sedang', 'berat'],
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat Klarifikasi', type: 'text', required: true, placeholder: 'Contoh: 0001/SPK/SATGAS-AN/2026' },
			...COMMON_LETTER_FIELDS,
			{ name: 'alasan_pemanggilan', label: 'Keperluan Klarifikasi', type: 'textarea', required: true, placeholder: 'Tuliskan keperluan klarifikasi' },
			{ name: 'tanggal_agenda', label: 'Tanggal Klarifikasi', type: 'date', required: true, placeholder: 'Pilih tanggal klarifikasi' },
			{ name: 'waktu_agenda', label: 'Waktu Klarifikasi', type: 'time', required: true, placeholder: 'Pilih waktu klarifikasi' },
			{ name: 'lokasi_agenda', label: 'Lokasi Klarifikasi', type: 'text', required: true, placeholder: 'Masukkan lokasi klarifikasi' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
	{
		value: 'surat_rujukan_konseling_rehab',
		label: 'Surat Rujukan Konseling',
		description: 'Pengantar pihak terkait ke layanan konseling atau rehabilitasi untuk memperoleh pendampingan.',
		recommendedLevels: ['ringan'],
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat Rujukan', type: 'text', required: true, placeholder: 'Contoh: 0001/SRK/SATGAS-AN/2026' },
			...COMMON_LETTER_FIELDS,
			{ name: 'tujuan_rujukan', label: 'Tujuan Rujukan / Instansi', type: 'text', required: true, placeholder: 'Nama instansi atau tujuan rujukan' },
			{ name: 'alamat_rujukan', label: 'Alamat Instansi Tujuan', type: 'input', required: true, placeholder: 'Alamat lengkap instansi tujuan' },
			{ name: 'catatan_rujukan', label: 'Catatan Rujukan', type: 'textarea', required: true, placeholder: 'Tuliskan catatan rujukan' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
	{
		value: 'surat_pemanggilan',
		label: 'Surat Pemanggilan Orang Tua',
		description: 'Panggilan resmi untuk orang tua / wali mahasiswa dalam proses tindak lanjut penanganan kasus.',
		recommendedLevels: ['sedang', 'berat'],
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat Pemanggilan', type: 'text', required: true, placeholder: 'Contoh: 0001/SPO/SATGAS-AN/2026' },
			...COMMON_LETTER_FIELDS,
			{ name: 'alasan_pemanggilan', label: 'Keperluan Pemanggilan', type: 'textarea', required: true, placeholder: 'Tuliskan keperluan pemanggilan' },
			{ name: 'tanggal_agenda', label: 'Tanggal Pemanggilan', type: 'date', required: true, placeholder: 'Pilih tanggal pemanggilan' },
			{ name: 'waktu_agenda', label: 'Waktu Pemanggilan', type: 'time', required: true, placeholder: 'Pilih waktu pemanggilan' },
			{ name: 'lokasi_agenda', label: 'Lokasi Pemanggilan', type: 'text', required: true, placeholder: 'Masukkan lokasi pemanggilan' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
	{
		value: 'surat_berita_acara_pemeriksaan',
		label: 'Surat Berita Acara Pemeriksaan',
		description: 'Dokumen pencatatan pemeriksaan, termasuk waktu, tempat, dan uraian pemeriksaan.',
		recommendedLevels: ['sedang', 'berat'],
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat BAP', type: 'text', required: true, placeholder: 'Contoh: 0001/BAP/SATGAS-AN/2026' },
			...COMMON_LETTER_FIELDS,
			{ name: 'waktu_tempat_kejadian', label: 'Waktu / Tempat Kejadian', type: 'textarea', required: true, placeholder: 'Waktu dan tempat kejadian' },
			{ name: 'barang_bukti', label: 'Barang Bukti (jika ada)', type: 'textarea', placeholder: 'Rincian barang bukti jika ada' },
			{ name: 'keterangan_singkat', label: 'Keterangan Singkat', type: 'textarea', required: true, placeholder: 'Tuliskan keterangan singkat' },
			{ name: 'pernyataan', label: 'Pernyataan Terperiksa', type: 'textarea', required: true, placeholder: 'Tuliskan pernyataan terperiksa' },
			{ name: 'kategori_temuan', label: 'Kategori Temuan', type: 'select', required: true, options: ['Ringan', 'Sedang', 'Berat'], placeholder: 'Pilih kategori temuan' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
	{
		value: 'surat_pernyataan_wajib_lapor',
		label: 'Surat Pernyataan Wajib Lapor',
		description: 'Komitmen mahasiswa kategori ringan untuk wajib lapor, mengikuti kegiatan positif, dan bebas narkoba.',
		recommendedLevels: ['ringan'],
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat Pernyataan', type: 'text', required: true, placeholder: 'Contoh: 0001/SPWL/SATGAS-AN/2026' },
			...COMMON_LETTER_FIELDS,
			{ name: 'hari_wajib_lapor', label: 'Hari Wajib Lapor', type: 'text', required: true, placeholder: 'Contoh: Senin dan Kamis' },
			{ name: 'waktu_wajib_lapor', label: 'Waktu Wajib Lapor', type: 'time', required: true, placeholder: 'Pilih waktu wajib lapor' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
];

// Memilih konfigurasi jenis surat, dengan jenis pertama sebagai nilai cadangan.
export function getCaseLetterType(value) {
	return CASE_LETTER_TYPES.find((type) => type.value === value) ?? CASE_LETTER_TYPES[0];
}

// Menyalin konfigurasi bidang agar pemanggil dapat mengolah daftar secara terpisah.
export function getCaseLetterFields(type) {
	return [...getCaseLetterType(type).fields];
}