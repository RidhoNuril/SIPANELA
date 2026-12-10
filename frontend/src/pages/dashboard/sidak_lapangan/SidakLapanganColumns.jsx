import { Link } from 'react-router-dom';
import FotoSidakPreview from './FotoSidakPreview.jsx';
import Icon from '../../../components/common/Icon';

const severityStyles = {
	ringan: 'bg-emerald-50 text-emerald-700',
	sedang: 'bg-amber-50 text-amber-700',
	berat: 'bg-rose-50 text-rose-700',
};

// Memformat tanggal untuk tampilan atau keluaran dokumen.
function formatDate(value) {
	return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`));
}

// Menyusun konfigurasi kolom dan aksi untuk tabel halaman ini.
const columns = (onDelete, deletingId, onIssueLetter) => [
	{
		accessorKey: 'tanggal_sidak',
		header: 'Waktu Sidak',
		cell: (info) => (
			<div>
				<p className="font-semibold text-slate-800">{formatDate(info.getValue())}</p>
				<p className="mt-1 text-xs text-slate-500">{info.row.original.waktu_sidak}</p>
			</div>
		),
	},
	{
		accessorKey: 'pembuat',
		header: 'Petugas',
		cell: (info) => <span className="line-clamp-2 max-w-64 text-slate-700">{info.getValue()}</span>,
	},
	{
		accessorKey: 'lokasi_sidak',
		header: 'Lokasi Sidak',
		cell: (info) => <span className="line-clamp-2 max-w-64 text-slate-700">{info.getValue()}</span>,
	},
	{
		accessorKey: 'id_laporan',
		header: 'Sumber Laporan',
		cell: ({ getValue, row }) => {
			const idTiket = getValue();

			if (idTiket == null) return <span className="text-sm text-slate-700">Sidak mandiri</span>;
			if (idTiket != null) return <span className="text-sm font-medium text-sky-800"><Link to={`/dashboard/laporan/${idTiket}`} className="text-sm font-medium text-sky-800 hover:underline">Lihat Laporan</Link></span>;
		},
	},
	{
		accessorKey: 'pihak_ditemui',
		header: 'Terlapor',
		cell: (info) => <span className="text-sm text-slate-700">{info.getValue()}</span>,
	},
	{
		accessorKey: 'tingkat_pelanggaran',
		header: 'Tingkat',
		cell: (info) => (
			<span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${severityStyles[info.getValue()]}`}>
				{info.getValue()}
			</span>
		),
	},
	{
		id: 'foto',
		header: 'Foto',
		cell: (info) => info.row.original.foto_hasil.length
			? (
				<FotoSidakPreview
					photos={info.row.original.foto_hasil}
					buttonLabel={`Lihat ${info.row.original.foto_hasil.length} foto`}
					className="font-medium text-sky-700 hover:underline"
				/>
			)
			: <span className="text-slate-400">Belum ada</span>,
	},
	{
		id: 'actions',
		header: 'Aksi',
		cell: (info) => (
			<div className="flex items-center gap-3">
				<button
					type="button"
					onClick={() => onIssueLetter(info.row.original)}
					className="inline-flex relative items-center gap-1.5 whitespace-nowrap font-semibold text-[#0B3C65]"
					aria-label="Penerbitan Surat"
					title="Penerbitan Surat"
				>
					<Icon name="mail" />
				</button>
				<Link
					to={`/dashboard/sidak-lapangan/${info.row.original.id_berita_acara}/edit`}
					className="font-semibold text-[#0B3C65] hover:underline"
					aria-label="Edit berita acara"
					title="Edit berita acara"
				>
					<Icon name="pencil" />
				</Link>
				<button
					type="button"
					disabled={deletingId === info.row.original.id_berita_acara}
					onClick={() => onDelete(info.row.original)}
					className="font-semibold text-rose-700 hover:underline disabled:opacity-50"
					aria-label="Hapus berita acara"
					title="Hapus berita acara"
				>
					<Icon name="trash" />
				</button>
			</div>
		),
	},
];

export default columns;