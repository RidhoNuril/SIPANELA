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
function formatDate(value, options) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat('id-ID', {
        ...options,
        timeZone: 'Asia/Jakarta',
    }).format(date);
}

// Menyiapkan format tanggal yang digunakan pada berkas ekspor.
function formatExportDate(value) {
    return formatDate(value, { dateStyle: 'short', timeStyle: 'short' });
}

// Membentuk dan mengunduh berkas rekapitulasi dari laporan yang sudah difilter.
export function exportRekapitulasi(reports) {
    const headers = ['No', 'ID Tiket', 'Pelapor', 'Kategori Kasus', 'Lokasi Kejadian', 'Waktu Laporan', 'Status'];
    const reportRows = reports.map((report, index) => `
        <tr>
            <td class="center">${index + 1}</td><td>${escapeHtml(report.idTiket)}</td><td>${escapeHtml(report.pelapor)}</td>
            <td>${escapeHtml(report.kategori)}</td><td>${escapeHtml(report.lokasi)}</td>
            <td class="center">${escapeHtml(formatExportDate(report.waktu))}</td><td class="status">${escapeHtml(report.status)}</td>
        </tr>`).join('');
    const exportedAt = formatDate(new Date(), { dateStyle: 'long', timeStyle: 'short' });
    const excelDocument = `<!doctype html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="UTF-8"><style>
        body{font-family:Calibri,Arial,sans-serif;color:#26384c}table{border-collapse:collapse;width:100%}.title{background:#0B3C65;color:#fff;font-size:16pt;font-weight:bold;text-align:center;padding:14px}.subtitle{color:#64748b;font-size:10pt;text-align:center;padding:7px}th{background:#D9EAF7;border:1px solid #9FBAD0;color:#0B3C65;font-weight:bold;text-align:center;padding:9px}td{border:1px solid #CBD5E1;padding:8px;vertical-align:top}tr:nth-child(even) td{background:#F8FAFC}.center{text-align:center}.status{text-align:center;font-weight:bold;color:#047857}.total-label,.total{background:#D9EAF7;color:#0B3C65;font-weight:bold;padding:9px}.total-label{text-align:right}.total{text-align:center}
    </style></head><body><table><tr><td class="title" colspan="7">REKAPITULASI LAPORAN SIPANELA</td></tr><tr><td class="subtitle" colspan="7">Data laporan lingkungan kampus POLINELA | Diekspor: ${escapeHtml(exportedAt)}</td></tr><tr>${headers.map((header) => `<th>${header}</th>`).join('')}</tr>${reportRows}<tr><td class="total-label" colspan="6">Total Laporan</td><td class="total">${reports.length}</td></tr></table></body></html>`;
    const blob = new Blob([`\uFEFF${excelDocument}`], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rekapitulasi-laporan-sipanela.xls';
    link.click();
    URL.revokeObjectURL(url);
}