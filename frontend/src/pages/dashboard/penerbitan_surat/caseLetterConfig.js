export const MAX_CASE_LETTERS_PER_INSPECTION = 6;

export const CASE_LETTER_TYPES = [
	{
		value: 'surat_peringatan',
		label: 'Surat Peringatan',
		description: 'Pemberitahuan resmi mengenai pelanggaran beserta tindakan perbaikan yang diharapkan.',
		fields: [
			{ name: 'tindakan_perbaikan', label: 'Tindakan yang Diharapkan', type: 'textarea', required: true, placeholder: 'Tuliskan tindakan perbaikan yang diharapkan' },
			{ name: 'tingkat_peringatan', label: 'Tingkat Peringatan', type: 'select', required: true, options: ['Pertama', 'Kedua', 'Terakhir'], placeholder: 'Pilih tingkat peringatan' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
	{
		value: 'surat_panggilan_klarifikasi',
		label: 'Surat Panggilan Klarifikasi',
		description: 'Permintaan keterangan dari pihak terkait pada jadwal dan lokasi klarifikasi yang ditentukan.',
		fields: [
			{ name: 'alasan_pemanggilan', label: 'Keperluan Klarifikasi', type: 'textarea', required: true, placeholder: 'Tuliskan keperluan klarifikasi' },
			{ name: 'tanggal_agenda', label: 'Tanggal Klarifikasi', type: 'date', required: true, placeholder: 'Pilih tanggal klarifikasi' },
			{ name: 'waktu_agenda', label: 'Waktu Klarifikasi', type: 'time', required: true, placeholder: 'Pilih waktu klarifikasi' },
			{ name: 'lokasi_agenda', label: 'Lokasi Klarifikasi', type: 'text', required: true, placeholder: 'Masukkan lokasi klarifikasi' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
	{
		value: 'surat_rujukan_konseling_rehab',
		label: 'Surat Rujukan Konseling / Rehabilitasi',
		description: 'Pengantar pihak terkait ke layanan konseling atau rehabilitasi untuk memperoleh pendampingan.',
		fields: [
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
		fields: [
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
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat BAP', type: 'text', required: true, placeholder: 'Contoh: 0001/BAP/SATGAS-AN/2026' },
			{ name: 'nama_mahasiswa', label: 'Nama', type: 'text', required: true, placeholder: 'Nama lengkap' },
			{ name: 'npm_prodi', label: 'NPM / Prodi', type: 'text', required: true, placeholder: 'NPM / Program Studi' },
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
		fields: [
			{ name: 'nomor_surat', label: 'Nomor Surat Pernyataan', type: 'text', required: true, placeholder: 'Contoh: 0001/SPWL/SATGAS-AN/2026' },
			{ name: 'nama_mahasiswa', label: 'Nama Mahasiswa', type: 'text', required: true, placeholder: 'Nama lengkap mahasiswa' },
			{ name: 'npm_prodi', label: 'NPM / Program Studi', type: 'text', required: true, placeholder: 'NPM / Program Studi' },
			{ name: 'hari_wajib_lapor', label: 'Hari Wajib Lapor', type: 'text', required: true, placeholder: 'Contoh: Senin dan Kamis' },
			{ name: 'waktu_wajib_lapor', label: 'Waktu Wajib Lapor', type: 'time', required: true, placeholder: 'Pilih waktu wajib lapor' },
			{ name: 'penandatangan', label: 'Penandatangan', type: 'text', required: true, placeholder: 'Nama penandatangan' },
		],
	},
];

export const COMMON_LETTER_FIELDS = [
	{ name: 'nama_mahasiswa', label: 'Nama Pihak yang Dituju / Diperiksa', type: 'text', required: true },
	{ name: 'npm_prodi', label: 'NIM / Program Studi', placeholder: 'Kosongkan jika belum diketahui', type: 'text' },
	{ name: 'jabatan_pihak', label: 'Program Studi / Jabatan', placeholder: 'Kosongkan jika belum diketahui', type: 'text' },
	{ name: 'isi_surat', label: 'Isi Surat / Catatan', type: 'textarea', required: true },
];

export function getCaseLetterType(value) {
	return CASE_LETTER_TYPES.find((type) => type.value === value) ?? CASE_LETTER_TYPES[0];
}

export function getCaseLetterFields(type) {
	if (
		type === 'surat_berita_acara_pemeriksaan'
		|| type === 'surat_pernyataan_wajib_lapor'
	) {
		return getCaseLetterType(type).fields;
	}

	return [...COMMON_LETTER_FIELDS, ...getCaseLetterType(type).fields];
}
