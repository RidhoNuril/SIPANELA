import polinelaLogo from '../../../assets/logo_polinela.jpg';
import sipanelaLogo from '../../../assets/logo_sipanela.png';
import { getCaseLetterFields, getCaseLetterType } from './caseLetterConfig.js';

// Mengamankan karakter khusus sebelum teks dimasukkan ke dokumen HTML.
function escapeHtml(value) {
	return String(value ?? '-').replace(/[&<>"']/g, (character) => ({
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;',
	})[character]);
}

// Memformat tanggal untuk tampilan atau keluaran dokumen.
function formatDate(value) {
	if (!value) return '-';
	const date = new Date(`${value}T00:00:00`);
	if (Number.isNaN(date.getTime())) return value;
	return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(date);
}

const LETTERHEAD_STYLES = `
	.letterhead {position:relative;min-height:27mm;padding:14mm 14mm 0mm 14mm;text-align:center;}
	.header-border{border-bottom:3px double #111; padding-bottom:5mm;}
	.letterhead .logo-polinela{position:absolute;left:15mm;top:10mm;width:30mm;height:30mm;object-fit:contain}
	.letterhead .logo-sipanela{position:absolute;right:15mm;top:10mm;width:30mm;height:30mm;object-fit:contain}
	.satgas-seal{position:absolute;right:0;top:0;width:18mm;height:18mm;border:1px solid #6b8795;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;padding:2mm;color:#517486;font-size:6px;font-weight:bold;line-height:1.1}
	.letterhead-copy{font-weight:bold;line-height:1.15}
	.letterhead-copy p{margin:0}
	.letterhead-copy .ministry{font-size:14px}
	.letterhead-copy .institution{font-size:14px}
	.letterhead-copy .unit{font-size:14px}
	.contact{margin-top:3px;font-size:10px;line-height:1.2}
	.contact p{margin:0}
	.contact .web{font-style:italic;color:#56759a}
`;

// Membentuk kepala surat dengan identitas instansi dan tata letak dokumen.
function renderLetterhead() {
	return `<header class="letterhead">
		<div class="header-border">
			<img class="logo-polinela" src="${escapeHtml(polinelaLogo)}" alt="Logo Politeknik Negeri Lampung">
			<div class="letterhead-copy text-sm">
				<p class="ministry">KEMENTERIAN PENDIDIKAN TINGGI, SAINS<br>DAN TEKNOLOGI</p>
				<p class="institution">POLITEKNIK NEGERI LAMPUNG</p>
				<p class="unit">SATGAS ANTI NARKOBA</p>
			</div>
			<div class="contact">
				<p>Jalan Soekarno Hatta No.10 Rajabasa, Bandar Lampung, Telepon (0721) 703995, Faksimile (0721) 787309</p>
				<p class="web">Website : http://www.polinela.ac.id, Email : antinarkoba@polinela.ac.id</p>
			</div>
			<img class="logo-sipanela" src="${escapeHtml(sipanelaLogo)}" alt="Logo SiPanela">
		</div>
	</header>`;
}

// Menyusun dokumen cetak berita acara pemeriksaan beserta foto buktinya.
function printBapLetter(documentWindow, letter) {
	const data = letter.data_surat ?? {};
	const evidencePhotos = (letter.foto_bukti ?? [])
		.map((photo, index) => `<figure class="evidence-photo">
			<img src="${escapeHtml(photo.url)}" alt="Foto barang bukti ${index + 1}">
			<figcaption>Foto barang bukti ${index + 1}</figcaption>
		</figure>`)
		.join('');
	const documentTitle = `Berita Acara Pemeriksaan ${letter.nomor_surat}`;
	// Membungkus nilai jawaban dengan kelas yang sesuai sebelum dimasukkan ke dokumen.
	const box = (value, className = '') => `<div class="answer-box ${className}">${escapeHtml(value)}</div>`;

	documentWindow.document.write(`<!doctype html>
		<html lang="id">
			<head>
				<meta charset="utf-8">
				<title>${escapeHtml(documentTitle)}</title>
				<style>
					*{box-sizing:border-box}
					@page{size:A4;margin:0}
					body{font-family:"Times New Roman",serif;color:#111;margin:0;font-size:12px;line-height:1.2}
					${LETTERHEAD_STYLES}
					.body{padding:10mm 25mm}
					.contact{margin-top:3px;font-size:10px;line-height:1.2}
					.contact p{margin:0}
					.contact .web{font-style:italic;color:#56759a}
					.template-label{margin:13px 0 24px;font-weight:bold}
					.document-title{text-align:center;margin:0 0 1px;font-size:12px;font-weight:normal}
					.document-number{text-align:center;margin:0 0 24px}
					.section{margin:0 0 12px}
					.section-title{margin:0 0 8px}
					.identity{margin-left:5px}
					.identity-row{display:grid;grid-template-columns:92px 10px 1fr;margin:1px 0}
					.identity-row .value{font-weight:normal}
					.field-label{margin:0 0 5px 5px}
					.answer-box{min-height:24px;margin:0 0 12px 0;padding:5px 7px;border:1px solid #111;white-space:pre-wrap;overflow-wrap:anywhere}
					.answer-box.event{min-height:32px}
					.answer-box.evidence{min-height:27px}
					.answer-box.note{min-height:32px}
					.answer-box.statement{min-height:32px}
					.evidence-photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 12px}
					.evidence-photo{margin:0;break-inside:avoid;text-align:center}
					.evidence-photo img{width:100%;max-height:85mm;object-fit:contain;border:1px solid #111}
					.evidence-photo figcaption{margin-top:3px;font-size:10px}
					.statement-intro{margin:0 0 10px 5px}
					.signatures{display:grid;grid-template-columns:1fr 1fr;margin-top:24px;border:1px solid #111}
					.signature-cell{position:relative;min-height:35mm;padding:7px 6px}
					.signature-cell+ .signature-cell{border-left:1px solid #111}
					.signature-space{height:19mm}
					.signature-role{position:absolute;left:6px;bottom:5px}
					@media print{.body{padding:10mm 25mm}img{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
				</style>
			</head>
			<body>
				${renderLetterhead()}

				<section class="body">
				<h1 class="document-title">BERITA ACARA PEMERIKSAAN (BAP) INTERNAL SATGAS</h1>
				<p class="document-number">Nomor: ${escapeHtml(letter.nomor_surat)}</p>

				<section class="section">
					<p class="section-title">I. IDENTITAS MAHASISWA</p>
					<div class="identity">
						<div class="identity-row"><span>- Nama</span><span>:</span><span class="value">${escapeHtml(data.nama_mahasiswa)}</span></div>
						<div class="identity-row"><span>- NPM/Prodi</span><span>:</span><span class="value">${escapeHtml(data.npm_prodi)}</span></div>
						<div class="identity-row"><span>- Kategori Temuan</span><span>:</span><span class="value"><strong>${escapeHtml(data.kategori_temuan)}</strong> (Ringan / Sedang / Berat)*</span></div>
					</div>
				</section>

				<section class="section">
					<p class="section-title">II. HASIL PEMERIKSAAN</p>
					<p class="field-label">- Waktu/Tempat Kejadian :</p>
					${box(data.waktu_tempat_kejadian, 'event')}
					<p class="field-label">- Barang Bukti (jika ada) :</p>
					${box(data.barang_bukti || '-', 'evidence')}
					${evidencePhotos ? `<p class="field-label">- Foto Barang Bukti :</p><div class="evidence-photos">${evidencePhotos}</div>` : ''}
					<p class="field-label">- Keterangan Singkat:</p>
					${box(data.keterangan_singkat, 'note')}
				</section>

				<section class="section">
					<p class="section-title">III. PERNYATAAN</p>
					<p class="statement-intro">Terperiksa mengakui/menjelaskan bahwa...</p>
					${box(data.pernyataan, 'statement')}
				</section>

				<div class="signatures">
					<div class="signature-cell">
						<span>Tanda Tangan</span>
						<div class="signature-space"></div>
						<span class="signature-role">(${escapeHtml(data.nama_mahasiswa)})</span>
					</div>
					<div class="signature-cell">
						<span>Mengetahui,</span>
						<div class="signature-space"></div>
						<span class="signature-role">(${escapeHtml(data.penandatangan)})</span>
					</div>
				</div>
				<script>window.onload=()=>window.print()</script>
				</section>
			</body>
		</html>`);
	documentWindow.document.close();
	return true;
}

// Menyusun dokumen cetak surat pernyataan wajib lapor.
function printWajibLaporLetter(documentWindow, letter) {
	const data = letter.data_surat ?? {};
	const documentTitle = `Surat Pernyataan Wajib Lapor ${letter.nomor_surat}`;

	documentWindow.document.write(`<!doctype html>
		<html lang="id">
			<head>
				<meta charset="utf-8">
				<title>${escapeHtml(documentTitle)}</title>
				<style>
					*{box-sizing:border-box}
					@page{size:A4;margin:0}
					body{font-family:"Times New Roman",serif;color:#111;margin:0;font-size:12px;line-height:1.35}
					.body{padding:10mm 25mm;}
					${LETTERHEAD_STYLES}
					.template-label{margin:10px 0 24px;font-weight:bold}
					.document-title{text-align:center;margin:0 0 22px;font-size:12px;font-weight:normal}
					.statement{margin:0 0 9px}
					.identity{margin:0 0 12px 12px}
					.commitments{margin:0 0 14px;padding-left:22px}
					.commitments li{padding-left:2px;margin:2px 0}
					.closing{margin:0}
					.signatures{display:grid;grid-template-columns:1fr 1fr;margin-top:30px;border:1px solid #111}
					.signature-cell{position:relative;min-height:35mm;padding:7px 6px}
					.signature-cell+.signature-cell{border-left:1px solid #111}
					.signature-space{height:19mm}
					.signature-role{position:absolute;left:6px;bottom:5px}
					@media print{.body{padding:10mm 25mm}img{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
				</style>
			</head>
			<body>
				${renderLetterhead()}

				<section class="body">
				<h1 class="document-title">SURAT PERNYATAAN &amp; KOMITMEN WAJIB LAPOR (KATEGORI RINGAN)</h1>
				<p class="statement">Saya yang bertanda tangan di bawah ini berjanji untuk:</p>
				<ol class="commitments">
					<li>Wajib Lapor: Hadir di sekretariat Satgas setiap hari <strong>${escapeHtml(data.hari_wajib_lapor)}</strong> pukul <strong>${escapeHtml(data.waktu_wajib_lapor)}</strong>.</li>
					<li>Kegiatan Positif: Mengikuti program olahraga rutin di bawah pengawasan Satgas.</li>
					<li>Bebas Narkoba: Bersedia dilakukan tes urine sewaktu-waktu tanpa pemberitahuan.</li>
				</ol>
				<p class="closing">Apabila saya melanggar salah satu poin di atas, saya bersedia status pelanggaran saya ditingkatkan menjadi Kategori Sedang (Skorsing).</p>
				<div class="signatures">
					<div class="signature-cell">
						<span>Tanda Tangan</span>
						<div class="signature-space"></div>
						<span class="signature-role">(${escapeHtml(data.nama_mahasiswa)})</span>
					</div>
					<div class="signature-cell">
						<span>Mengetahui,</span>
						<div class="signature-space"></div>
						<span class="signature-role">(${escapeHtml(data.penandatangan)})</span>
					</div>
				</div>
				</section>
				<script>window.onload=()=>window.print()</script>
			</body>
		</html>`);
	documentWindow.document.close();
	return true;
}

// Membuka jendela cetak dan memilih tata letak sesuai jenis surat.
export function printCaseLetter(letter) {
	const documentWindow = window.open('', '_blank');
	if (!documentWindow) return false;

	const type = getCaseLetterType(letter.jenis_surat);
	if (letter.jenis_surat === 'surat_berita_acara_pemeriksaan') {
		return printBapLetter(documentWindow, letter);
	}
	if (letter.jenis_surat === 'surat_pernyataan_wajib_lapor') {
		return printWajibLaporLetter(documentWindow, letter);
	}

	const details = getCaseLetterFields(letter.jenis_surat)
		.filter((field) => field.name !== 'isi_surat' && letter.data_surat?.[field.name])
		.map((field) => [field.label, letter.data_surat?.[field.name]]);
	const body = escapeHtml(letter.data_surat?.isi_surat).replace(/\r?\n/g, '<br>');
	const bodyLabel = getCaseLetterFields(letter.jenis_surat).find((field) => field.name === 'isi_surat')?.label;
	const documentTitle = `${type.label} ${letter.nomor_surat}`;

	documentWindow.document.write(`<!doctype html>
		<html lang="id">
			<head>
				<meta charset="utf-8">
				<title>${escapeHtml(documentTitle)}</title>
				<style>
					*{box-sizing:border-box}
					@page{size:A4;margin:0}
					body{font-family:"Times New Roman",serif;color:#111;margin:0;font-size:12px;line-height:1.35}
					.body{padding:10mm 25mm}
					${LETTERHEAD_STYLES}
					h2{text-align:center;font-size:12px;font-weight:normal;text-transform:uppercase;margin:0 0 4px}
					.number{text-align:center;margin:0 0 24px;font-size:12px}
					table{width:100%;border-collapse:collapse;margin:18px 0}
					td{padding:7px 9px;vertical-align:top}
					td:first-child{width:32%;font-weight:bold}
					.content{white-space:normal;margin-top:22px}
					.signature{margin:42px 0 0 auto;width:42%;text-align:center}
					.signature .space{height:74px}
					@media print{.body{padding:10mm 25mm}img{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
				</style>
			</head>
			<body>
				${renderLetterhead()}
				<section class="body">
					<h2>${escapeHtml(type.label)}</h2>
					<p class="number">Nomor: ${escapeHtml(letter.nomor_surat)}</p>
					<p>Lampung, ${escapeHtml(formatDate(letter.tanggal_surat))}</p>
					<table>
						<tr><td>Nomor Tiket Laporan</td><td>${escapeHtml(letter.idTiket)}</td></tr>
						<tr><td>Lokasi Kasus</td><td>${escapeHtml(letter.laporan?.lokasi)}</td></tr>
						<tr><td>Kategori Kasus</td><td>${escapeHtml(letter.laporan?.kategori)}</td></tr>
						${details.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('')}
					</table>
					<div class="content"><p><strong>${escapeHtml(bodyLabel)}</strong></p>${body}</div>
					<div class="signature">
						<p>${escapeHtml(letter.data_surat?.jabatan_penandatangan)}</p>
						<div class="space"></div>
						<p><strong><u>${escapeHtml(letter.data_surat?.penandatangan)}</u></strong></p>
					</div>
				</section>
				<script>window.onload=()=>window.print()</script>
			</body>
		</html>`);
	documentWindow.document.close();
	return true;
}