import { useEffect, useState } from 'react';
import Icon from '../../../components/common/Icon.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Skeleton from '../../../components/common/Skeleton.jsx';
import Toast from '../../../components/common/Toast.jsx';
import { deleteCaseLetter, downloadCaseLetterDocx, getCaseLetters } from '../../../services/caseLetterService.js';
import { getCaseLetterType } from './caseLetterConfig.js';

// Memformat tanggal untuk tampilan atau keluaran dokumen.
function formatDate(value) {
	if (!value) return '-';
	return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`));
}

// Memuat arsip surat untuk berita acara dan meneruskan aksi sunting atau hapus.
export default function ArsipSuratKasus({ inspectionId, onEdit, onDeleted }) {
	// Menyimpan daftar surat arsip dan status pemuatan data.
	const [letters, setLetters] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [pendingDelete, setPendingDelete] = useState(null);
	const [deletingId, setDeletingId] = useState(null);
	const [downloadingId, setDownloadingId] = useState(null);
	const [toast, setToast] = useState(null);

	useEffect(() => {
		let isActive = true;
		getCaseLetters(inspectionId)
			.then((items) => {
				if (isActive) setLetters(items.surat);
			})
			.catch((error) => {
				if (isActive) {
					setErrorMessage(error.response?.message || 'Gagal memuat arsip surat kasus.');
				}
			})
			.finally(() => {
				if (isActive) setIsLoading(false);
			});

		return () => {
			isActive = false;
		};
	}, [reloadKey, inspectionId]);

	// Memuat ulang data setelah permintaan sebelumnya gagal.
	function retryLoad() {
		setIsLoading(true);
		setErrorMessage('');
		setReloadKey((key) => key + 1);
	}

	// Menangani interaksi delete pada komponen.
	async function handleDelete() {
		if (!pendingDelete) return;
		setDeletingId(pendingDelete.id_surat);

		try {
			await deleteCaseLetter(pendingDelete.id_surat);
			setLetters((current) => current.filter((letter) => letter.id_surat !== pendingDelete.id_surat));
			onDeleted(pendingDelete.id_surat);
			setToast({
				type: 'success',
				title: 'Surat dihapus',
				message: 'Surat kasus berhasil dihapus dari arsip.',
			});
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Surat gagal dihapus',
				message: error.response?.data?.message || 'Silakan coba kembali.',
			});
		} finally {
			setDeletingId(null);
			setPendingDelete(null);
		}
	}

	async function handleDownloadDocx(letter) {
		setDownloadingId(letter.id_surat);
		try {
			await downloadCaseLetterDocx(letter.id_surat, letter.nomor_surat);
			setToast({
				type: 'success',
				title: 'Dokumen Word diunduh',
				message: 'Dokumen surat kasus berhasil diunduh.',
			});
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Dokumen Word gagal diunduh',
				message: error.response?.data?.message || 'Silakan coba kembali.',
			});
		} finally {
			setDownloadingId(null);
		}
	}

	return (
		<div className="space-y-4">
			<div>
				<h3 className="font-bold text-[#163B5B]">Surat yang Diterbitkan</h3>
				<p className="mt-1 text-xs text-slate-500">
					Setiap surat ditampilkan sebagai kartu. Gunakan tombol pada kartu untuk mengubah atau mengunduh surat.
				</p>
			</div>

			{errorMessage ? (
				<div className="rounded-xl border border-rose-100 bg-white p-5">
					<p className="text-sm text-rose-700" role="alert">{errorMessage}</p>
					<button type="button" onClick={retryLoad} className="mt-3 text-sm font-semibold text-[#0B3C65] underline">
						Coba lagi
					</button>
				</div>
			) : isLoading ? (
				<div role="status" aria-label="Memuat arsip surat" aria-busy="true" className="grid gap-4 lg:grid-cols-2">
					<span className="sr-only">Memuat arsip surat...</span>
					{[0, 1].map((card) => (
						<article key={card} aria-hidden="true" className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
							<div className="flex items-center justify-between gap-3 bg-[#0B3C65] px-6 py-3">
								<Skeleton className="h-4 w-40 bg-slate-300" />
								<Skeleton className="h-3 w-24 bg-slate-300" />
							</div>
							<div className="flex h-full flex-col justify-between p-6">
								<div className="mb-2">
									<Skeleton className="mt-2 h-4 w-36" />
									<div className="mt-4 mb-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-3">
										{[0, 1, 2, 3].map((row) => (
											<div key={row} className="contents">
												<Skeleton className="h-3 w-20" />
												<Skeleton className="h-3 w-3/4" />
											</div>
										))}
									</div>
								</div>
								<div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
									<Skeleton className="h-9 w-24 rounded-lg" />
									<Skeleton className="h-9 w-28 rounded-lg" />
								</div>
							</div>
						</article>
					))}
				</div>
			) : letters.length ? (
				<div className="grid gap-4 lg:grid-cols-2">
					{letters.map((letter) => {
						const type = getCaseLetterType(letter.jenis_surat);
						// ambil data surat
						const data = letter.data_surat ?? {};
						return (
							<article key={letter.id_surat} className="flex flex-col rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
								<div className="flex items-center flex-wrap justify-between gap-3 bg-[#0B3C65] py-3 px-6">
									<div className="min-w-0">
										<span className="inline-flex text-sm font-semibold text-white">
											{type.label}
										</span>
									</div>
									<span className="shrink-0 text-xs text-white">{formatDate(letter.tanggal_surat)}</span>
								</div>

								<div className="p-6 flex flex-col justify-between h-full">
									<div className="mb-2">
										<h4 className="mt-2 wrap-break-words text-sm font-bold text-[#163B5B]">{letter.nomor_surat}</h4>
										<dl className="mt-4 mb-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
											<dt className="text-slate-500">Nama Terlapor</dt>
											<dd className="truncate font-medium text-slate-700" title={data.pihak_terkait || data.nama_mahasiswa}>
												{data.nama_mahasiswa || data.pihak_terkait || '-'}
											</dd>
											<dt className="text-slate-500">NPM / NIP</dt>
											<dd className="truncate text-slate-700" title={data.npm_prodi}>{data.npm_prodi || '-'}</dd>
											{type.value == "surat_pernyataan_wajib_lapor" && (
												<>
													<dt className="text-slate-500">Waktu wajib lapor</dt>
													<dd className="truncate text-slate-700" title={data.waktu_wajib_lapor}>{data.hari_wajib_lapor + ', ' + data.waktu_wajib_lapor || '-'}</dd>
												</>
											)}
											{type.value == "surat_berita_acara_pemeriksaan" && (
												<>
													<dt className="text-slate-500">Lokasi sidak</dt>
													<dd className="truncate text-slate-700" title={data.waktu_tempat_kejadian}>{data.waktu_tempat_kejadian || '-'}</dd>
													<dt className="text-slate-500">Kategori</dt>
													<dd className="truncate text-slate-700" title={data.kategori_temuan}>{data.kategori_temuan || '-'}</dd>
												</>
											)}
											{type.value == "surat_peringatan" && (
												<>
													<dt className="text-slate-500">Peringatan</dt>
													<dd className="truncate text-slate-700" title={data.tingkat_peringatan}>{data.tingkat_peringatan || '-'}</dd>
												</>
											)}
											{(type.value == "surat_panggilan_klarifikasi" || type.value == "surat_pemanggilan") && (
												<>
													<dt className="text-slate-500">
														{(type.value == "surat_pemanggilan") ? "Waktu Panggilan" : 'Waktu Klarifikasi'}
														</dt>
													<dd className="truncate text-slate-700" title={data.tanggal_agenda}>
														{formatDate(data.tanggal_agenda) + ', Pukul '  + data.waktu_agenda || '-'}
													</dd>
													<dt className="text-slate-500">
														{(type.value == "surat_pemanggilan") ? "Lokasi Panggilan" : 'Lokasi Klarifikasi'}
													</dt>
													<dd className="truncate text-slate-700" title={data.lokasi_agenda}>
														{ data.lokasi_agenda || '-'}
													</dd>
												</>
											)}
											{type.value == "surat_rujukan_konseling_rehab" && (
												<>
													<dt className="text-slate-500">Tempat Rehab</dt>
													<dd className="truncate text-slate-700" title={data.tujuan_rujukan}>{data.tujuan_rujukan || '-'}</dd>
													<dt className="text-slate-500">Alamat Rehab</dt>
													<dd className="truncate text-slate-700" title={data.alamat_rujukan}>{data.alamat_rujukan || '-'}</dd>
												</>
											)}
										</dl>
									</div>

									<div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
										<div className="flex items-center gap-3">
											<button
												type="button"
												onClick={() => onEdit(letter)}
												className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3C65] hover:underline"
											>
												<Icon name="pencil" />
												Edit
											</button>
											<button
												type="button"
												disabled={deletingId === letter.id_surat}
												onClick={() => setPendingDelete(letter)}
												className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline disabled:opacity-50"
											>
												<Icon name="trash" />
												Hapus
											</button>
										</div>
										<div className="flex flex-wrap items-center gap-2">
											<button
												type="button"
												disabled={downloadingId === letter.id_surat}
												onClick={() => handleDownloadDocx(letter)}
												className="inline-flex items-center gap-2 rounded-lg border border-[#0B3C65] px-3 py-2 text-xs font-semibold text-[#0B3C65] hover:bg-slate-50 disabled:opacity-50"
											>
												<Icon name="download" />
												{downloadingId === letter.id_surat ? 'Menyiapkan Word...' : 'Download Word (.docx)'}
											</button>
										</div>
									</div>
								</div>
							</article>
						);
					})}
				</div>
			) : (
				<div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
					<Icon name="file-text" className="mx-auto text-2xl text-slate-400" />
					<p className="mt-3 text-sm font-semibold text-[#163B5B]">Belum ada surat di arsip</p>
					<p className="mt-1 text-xs text-slate-500">Surat yang diterbitkan akan tersimpan dan tampil di sini.</p>
				</div>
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
				title="Konfirmasi Hapus Surat"
				message={`Yakin ingin menghapus ${pendingDelete?.nomor_surat ?? 'surat ini'} dari arsip? Tindakan ini tidak dapat dibatalkan.`}
				icon="trash"
				confirmText="Ya, Hapus"
				cancelText="Tidak, Batalkan"
				isLoading={Boolean(deletingId)}
				onConfirm={handleDelete}
				onClose={() => setPendingDelete(null)}
			/>
		</div>
	);
}