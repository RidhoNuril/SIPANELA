import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../../components/common/DashboardLayout';
import DataTable from '../../../components/common/DataTable';
import Modal from '../../../components/common/Modal.jsx';
import Toast from '../../../components/common/Toast.jsx';
import SuratEditorModal from '../penerbitan_surat/SuratEditorModal.jsx';
import {
	deleteFieldInspection,
	getFieldInspections,
} from '../../../services/fieldInspectionService.js';
import SidakLapanganColumns from './SidakLapanganColumns.jsx';

// Memformat tanggal untuk tampilan atau keluaran dokumen.
function formatDate(value) {
	return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`));
}

// Memuat berita acara sidak dan menyediakan aksi lihat, ubah, atau hapus.
export default function SidakLapangan() {
	const navigate = useNavigate();
	const location = useLocation();
	// Menyimpan daftar berita acara sidak dan status pemuatan.
	const [records, setRecords] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [toast, setToast] = useState(() => location.state?.toast ?? null);
	const [pendingDelete, setPendingDelete] = useState(null);
	const [deletingId, setDeletingId] = useState(null);
	const [inspectionForLetter, setInspectionForLetter] = useState(null);

	useEffect(() => {
		if (!location.state?.toast) return;
		navigate(location.pathname, { replace: true, state: null });
	}, [location.pathname, location.state, navigate]);

	useEffect(() => {
		let isActive = true;

		getFieldInspections()
			.then((items) => {
				if (isActive) setRecords(items);
			})
			.catch((error) => {
				if (isActive) {
					setErrorMessage(error.response?.data?.message || 'Gagal memuat berita acara sidak.');
				}
			})
			.finally(() => {
				if (isActive) setIsLoading(false);
			});

		return () => {
			isActive = false;
		};
	}, [reloadKey]);

	// Memuat ulang data setelah permintaan sebelumnya gagal.
	function retryLoad() {
		setIsLoading(true);
		setErrorMessage('');
		setReloadKey((key) => key + 1);
	}

	const requestDelete = useCallback((record) => {
		setPendingDelete(record);
	}, []);

	const requestLetter = useCallback((record) => {
		setInspectionForLetter(record);
	}, []);

	const handleDelete = useCallback(async () => {
		if (!pendingDelete) return;

		setDeletingId(pendingDelete.id_berita_acara);
		try {
			await deleteFieldInspection(pendingDelete.id_berita_acara);
			setRecords((current) => current.filter((item) => item.id_berita_acara !== pendingDelete.id_berita_acara));
			setToast({
				type: 'success',
				title: 'Berita acara dihapus',
				message: 'Berita acara sidak dan foto terkait berhasil dihapus.',
			});
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Berita acara gagal dihapus',
				message: error.response?.data?.message || 'Silakan coba kembali.',
			});
		} finally {
			setDeletingId(null);
			setPendingDelete(null);
		}
	}, [pendingDelete]);

	const columns = useMemo(
		() => SidakLapanganColumns(requestDelete, deletingId, requestLetter),
		[deletingId, requestDelete, requestLetter],
	);

	return (
		<DashboardLayout>
			<div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<h2 className="text-2xl font-bold tracking-tight text-[#0B3C65]">Berita Acara Sidak</h2>
					<p className="mt-1 text-sm text-slate-600">
						Kelola hasil sidak yang terkait laporan masuk maupun sidak mandiri.
					</p>
				</div>
				<Link
					to="/dashboard/sidak-lapangan/tambah"
					className="inline-flex items-center justify-center rounded-xl bg-[#0B3C65] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#092f50]"
				>
					Buat Berita Acara
				</Link>
			</div>

			{errorMessage ? (
				<div className="rounded-xl border border-rose-100 bg-white p-5">
					<p className="text-sm text-rose-700" role="alert">{errorMessage}</p>
					<button
						type="button"
						onClick={retryLoad}
						className="mt-3 text-sm font-semibold text-[#0B3C65] underline"
					>
						Coba lagi
					</button>
				</div>
			) : isLoading ? (
				<p className="rounded-xl bg-white p-5 text-sm text-slate-600 flex items-center gap-2" role="status">
					<span className="h-5 w-5 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3C65]" />
					Memuat berita acara...
				</p>
			) : (
				<DataTable
					data={records}
					columns={columns}
					pageSizeOptions={[5, 10, 25, 50]}
					searchPlaceholder="Cari lokasi, nomor laporan, atau pihak yang ditemui"
					infoLabel="berita acara"
					emptyMessage="Belum ada berita acara sidak."
				/>
			)}
			<Toast
				isOpen={Boolean(toast)}
				type={toast?.type}
				title={toast?.title}
				message={toast?.message}
				onClose={() => setToast(null)}
			/>
			<Modal
				isOpen={Boolean(pendingDelete)}
				title="Konfirmasi Hapus Berita Acara"
				message={`Yakin ingin menghapus berita acara sidak tanggal ${pendingDelete ? formatDate(pendingDelete.tanggal_sidak) : ''}? Foto terkait juga akan dihapus dan tindakan ini tidak dapat dibatalkan.`}
				icon="trash"
				confirmText="Ya, Hapus"
				cancelText="Tidak, Batalkan"
				isLoading={Boolean(deletingId)}
				onConfirm={handleDelete}
				onClose={() => setPendingDelete(null)}
			/>
			<SuratEditorModal
				key={inspectionForLetter?.id_berita_acara ?? 'closed'}
				isOpen={Boolean(inspectionForLetter)}
				inspection={inspectionForLetter}
				onClose={() => setInspectionForLetter(null)}
			/>
		</DashboardLayout>
	);
}