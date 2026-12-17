import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../../components/common/Icon';
import DashboardLayout from '../../../components/common/DashboardLayout';
import Skeleton from '../../../components/common/Skeleton.jsx';
import Toast from '../../../components/common/Toast.jsx';
import { useAuth } from '../../../contexts/authContext.js';
import { EvidenceLightbox, ReportEvidencePanel } from './ReportEvidencePanel.jsx';
import {
	assignReportPetugas,
	getReportAssignees,
	getReportById,
	updateReport,
} from '../../../services/reportService.js';

const reportStatuses = [
	{ value: 'menunggu', label: 'Menunggu' },
	{ value: 'diverifikasi', label: 'Verifikasi' },
	{ value: 'investigasi', label: 'Investigasi' },
	{ value: 'selesai', label: 'Selesai' },
	{ value: 'ditolak', label: 'Ditolak' },
];
const statusProgression = ['menunggu', 'diverifikasi', 'investigasi', 'selesai'];

const statusDescriptions = {
	menunggu: 'Registrasi aduan baru',
	diverifikasi: 'Uji validitas bukti',
	investigasi: 'Penanganan laporan sedang berlangsung',
	selesai: 'Kasus dituntaskan',
	ditolak: 'Laporan tidak valid',
};

// Memformat waktu sesuai zona waktu dan lokal Indonesia.
function formatDateTime(value) {
	if (!value) return 'Tidak tersedia';
	return new Intl.DateTimeFormat('id-ID', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: 'Asia/Jakarta',
	}).format(new Date(value));
}

// Menyusun tautan WhatsApp untuk menghubungi pelapor yang nomornya valid.
function getWhatsAppUrl(phone, reporterName) {
	const digits = String(phone ?? '').replace(/\D/g, '');
	const whatsappNumber = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
	if (whatsappNumber.length < 9 || whatsappNumber.length > 15) return null;

	const message = `*SATGAS ANTI NARKOBA*
*POLITEKNIK NEGERI LAMPUNG*

Yth. Saudara/i *${reporterName}*,

Kami telah menerima laporan yang Saudara/i sampaikan. Untuk keperluan proses verifikasi dan tindak lanjut, kami memohon kesediaan Saudara/i untuk dimintai keterangan tambahan.

Silakan membalas pesan ini apabila Saudara/i bersedia untuk penjadwalan lebih lanjut. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.

Hormat kami,
*Satgas Anti Narkoba*
*Politeknik Negeri Lampung*`;
	return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

// Menyusun tautan pengingat WhatsApp untuk petugas yang nomornya valid.
function getPetugasReminderWhatsAppUrl(phone, ticketNumber, category) {
	const digits = String(phone ?? '').replace(/\D/g, '');
	const nationalNumber = digits.startsWith('62') ? digits.slice(2) : digits.replace(/^0/, '');
	const whatsappNumber = `62${nationalNumber}`;
	if (whatsappNumber.length < 9 || whatsappNumber.length > 15) return null;

	const message = `Pengingat penanganan laporan ${ticketNumber} (${category}). Mohon segera menindaklanjuti dan menangani kasus tersebut.`;
	return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

// Menampilkan nilai bidang laporan tanpa mengaktifkan penyuntingan langsung.
function ReadOnlyField({ label, value, icon, trailing, action }) {
	return (
		<div>
			<p className="mb-3 text-sm font-semibold text-[#163B5B]">{label}</p>
			<div
				className={`flex min-h-10 items-center justify-between rounded-lg bg-[#EFF5FF] text-sm text-slate-700 ${action ? 'p-0' : 'gap-2 px-3 py-2'
					}`}
			>
				<span className={`flex min-w-0 items-center gap-2 ${action ? 'px-3 py-2' : ''}`}>
					{icon && <Icon name={icon} className="shrink-0 text-slate-500" />}
					<span className="truncate">{value || 'Tidak tersedia'}</span>
				</span>
				{trailing && (
					<span className="shrink-0 rounded bg-white px-2 py-1 text-[10px] text-slate-500">
						{trailing}
					</span>
				)}
				{action}
			</div>
		</div>
	);
}

// Memberi judul dan keterangan pada kelompok bidang dalam formulir.
function FormSectionTitle({ icon, title, description }) {
	return (
		<div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
			<div className="flex min-w-0 items-center gap-2">
				<span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#EFF5FF] text-[#0B3C65]">
					<Icon name={icon} />
				</span>
				<div>
					<h3 className="text-lg font-bold text-[#163B5B]">{title}</h3>
					{description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
				</div>
			</div>
		</div>
	);
}

// Memuat detail laporan dan mengelola pembaruan status serta penugasan.
export default function DetailLaporanMasuk() {
	const { ticketId } = useParams();
	const navigate = useNavigate();
	const { user } = useAuth();
	const isSuperAdmin = user?.role === 'superadmin';
	// Menyimpan laporan terpilih, status penanganan, dan data petugas.
	const [report, setReport] = useState(null);
	const [status, setStatus] = useState('menunggu');
	const [foundStatus, setFoundStatus] = useState('menunggu');
	const [petugas, setPetugas] = useState('');
	const [tingkatPenanganan, setTingkatPenanganan] = useState('');
	const [assignees, setAssignees] = useState([]);
	const [catatanPelapor, setCatatanPelapor] = useState('');
	const [catatanPetugas, setCatatanPetugas] = useState('');
	const reportKey = `${ticketId}:${isSuperAdmin}`;
	const [loadedReportKey, setLoadedReportKey] = useState(null);
	const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);
	const isLoading = loadedReportKey !== reportKey;
	const [isSaving, setIsSaving] = useState(false);
	const [isAssigning, setIsAssigning] = useState(false);
	const [errorMessage, setErrorMessage] = useState('');
	const [toast, setToast] = useState(null);
	const [selectedImage, setSelectedImage] = useState(null);
	const [imageZoom, setImageZoom] = useState(1);
	const whatsappUrl = report ? getWhatsAppUrl(report.no_hp, report.pelapor) : null;
	const petugasReminderWhatsappUrl = report?.id_petugas
		? getPetugasReminderWhatsAppUrl(
			report.petugas_no_hp,
			report.idTiket || `SPN-${String(report.id_laporan).padStart(6, '0')}`,
			report.kategori,
		)
		: null;
	const beritaAcara = report?.berita_acara_sidak?.[0] ?? null;
	// Jika radio 'ditolak' dipilih, gunakan foundStatus sebagai titik acuan urutan agar tidak -1
	const referenceStatus = status === 'ditolak' ? foundStatus : status;
	const currentStatusIndex = statusProgression.indexOf(referenceStatus);
	const nextStatus = currentStatusIndex >= 0 ? statusProgression[currentStatusIndex + 1] : null;
	const previousStatus = currentStatusIndex >= 0 ? statusProgression[currentStatusIndex - 1] : null;
	const createBeritaAcaraPath = report
		? `/dashboard/sidak-lapangan/tambah?id_laporan=${encodeURIComponent(report.id_laporan)}`
		: '/dashboard/sidak-lapangan/tambah';

	useEffect(() => {
		let isActive = true;

		Promise.all([
			getReportById(ticketId),
			isSuperAdmin ? getReportAssignees() : Promise.resolve([]),
		])
			.then(([foundReport, users]) => {
				if (!isActive) return;
				setReport(foundReport);
				setErrorMessage('');
				setFoundStatus(foundReport.status ?? 'menunggu');
				setStatus(foundReport.status ?? 'menunggu');
				setPetugas(foundReport.id_petugas ? String(foundReport.id_petugas) : '');
				setTingkatPenanganan(foundReport.tingkat_penanganan ?? '');
				setAssignees(users);
			})
			.catch((error) => {
				if (isActive) {
					setReport(null);
					setErrorMessage(error.response?.data?.message || 'Detail laporan gagal dimuat.');
				}
			})
			.finally(() => {
				if (isActive) setLoadedReportKey(reportKey);
			});

		return () => {
			isActive = false;
		};
	}, [isSuperAdmin, reportKey, ticketId]);

	useEffect(() => {
		if (!selectedImage) return;

		// Menangani tombol keyboard untuk navigasi atau penutupan dialog.
		const handleKeyDown = (event) => {
			if (event.key === 'Escape') setSelectedImage(null);
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [selectedImage]);

	// Memvalidasi formulir, mengirim data ke layanan, lalu menampilkan hasilnya.
	const handleSubmit = async (event) => {
		event.preventDefault();

		const updates = {
			status,
			catatan_pelapor: catatanPelapor,
			catatan_petugas: catatanPetugas,
		};

		setIsSaving(true);
		setErrorMessage('');
		setToast(null);
		try {
			const updatedReport = await updateReport(report.id_laporan, updates);
			setReport(updatedReport);
			setStatus(updatedReport.status ?? status);
			setFoundStatus(updatedReport.status ?? foundStatus);
			setCatatanPelapor('');
			setCatatanPetugas('');
			setToast({
				type: 'success',
				title: 'Riwayat verifikasi ditambahkan',
				message: 'Status dan catatan baru berhasil disimpan.',
			});
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Gagal menyimpan laporan',
				message: error.response?.data?.message || 'Silakan coba kembali.',
			});
		} finally {
			setIsSaving(false);
		}
	};

	// Menyimpan penugasan petugas melalui layanan laporan.
	const handleAssignSubmit = async (event) => {
		event.preventDefault();
		setIsAssigning(true);
		setToast(null);

		try {
			const updatedReport = await assignReportPetugas(
				report.id_laporan,
				petugas || null,
				tingkatPenanganan || null,
			);
			setReport(updatedReport);
			setPetugas(updatedReport.id_petugas ? String(updatedReport.id_petugas) : '');
			setTingkatPenanganan(updatedReport.tingkat_penanganan ?? '');
			setToast({
				type: 'success',
				title: 'Penugasan diperbarui',
				message: 'Penugasan petugas berhasil disimpan.',
			});
		} catch (error) {
			setPetugas('');
			setTingkatPenanganan('');
			setToast({
				type: 'error',
				title: 'Gagal menyimpan penugasan',
				message: error.response?.data?.message || 'Silakan coba kembali.',
			});
		} finally {
			setIsAssigning(false);
		}
	};

	return (
		<DashboardLayout>
			{isLoading ? (
				<div role="status" aria-label="Memuat detail laporan" aria-busy="true">
					<span className="sr-only">Memuat detail laporan...</span>
					<header className="mb-5">
						<button
							type="button"
							onClick={() => navigate('/dashboard/laporan')}
							className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-[#0B3C65] hover:underline"
						>
							<Icon name="arrow-left-outline" />
							Kembali ke Laporan Masuk
						</button>
						<h2 className="text-2xl font-bold tracking-tight text-[#0B3C65]">Edit Data Laporan Masuk</h2>
						<p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
							Perbarui dan sesuaikan rincian informasi laporan dugaan tindak penyalahgunaan atau
							peredaran di lingkungan kampus POLINELA.
						</p>
					</header>
					<div aria-hidden="true" className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]">
						<div className="min-w-0 space-y-5">
							<section className="rounded-xl border-t-2 border-[#0B3C65] bg-white p-6 shadow-sm">
								<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
									<Skeleton className="h-12 w-12 shrink-0 rounded-md" />
									<div>
										<Skeleton className="h-5 w-48" />
										<Skeleton className="mt-2 h-3 w-64" />
									</div>
								</div>
								<Skeleton className="h-8 w-64" />
								<div className="mt-4 grid gap-3 sm:grid-cols-2">
									{[0, 1, 2, 3].map((field) => (
										<div key={field}>
											<Skeleton className="h-3 w-36" />
											<Skeleton className="mt-2 h-10 w-full rounded-lg" />
										</div>
									))}
								</div>
								<Skeleton className="mt-4 h-10 w-full rounded-lg" />
								<Skeleton className="mt-4 h-10 w-full rounded-lg" />
								<Skeleton className="mt-4 h-20 w-full rounded-lg" />
							</section>
							<section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
								<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
									<Skeleton className="h-12 w-12 shrink-0 rounded-md" />
									<div>
										<Skeleton className="h-5 w-48" />
										<Skeleton className="mt-2 h-3 w-64" />
									</div>
								</div>
								<div className="mt-5 space-y-4">
									{[0, 1].map((entry) => (
										<div key={entry} className="border-l-2 border-[#D8E7F5] pl-4">
											<Skeleton className="h-4 w-36" />
											<Skeleton className="mt-2 h-3 w-48" />
											<Skeleton className="mt-3 h-3 w-full" />
											<Skeleton className="mt-2 h-3 w-4/5" />
										</div>
									))}
								</div>
							</section>
						</div>
						<div className="space-y-4">
							<section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
								<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
									<Skeleton className="h-12 w-12 shrink-0 rounded-md" />
									<div>
										<Skeleton className="h-5 w-48" />
										<Skeleton className="mt-2 h-3 w-64" />
									</div>
								</div>
								<Skeleton className="h-8 w-48" />
								<Skeleton className="mt-4 h-10 w-full rounded-lg" />
								<Skeleton className="mt-3 h-10 w-full rounded-lg" />
								<Skeleton className="mt-3 h-10 w-full rounded-lg" />
							</section>
							<section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
								<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
									<Skeleton className="h-12 w-12 shrink-0 rounded-md" />
									<div>
										<Skeleton className="h-5 w-48" />
										<Skeleton className="mt-2 h-3 w-64" />
									</div>
								</div>
								<Skeleton className="h-8 w-40" />
								<Skeleton className="mt-4 h-10 w-full rounded-lg" />
								<Skeleton className="mt-3 h-24 w-full rounded-lg" />
							</section>
						</div>
					</div>
				</div>
			) : !report ? (
				<div>
					<p role="alert" className="mb-4 text-sm text-rose-600">
						{errorMessage || 'Laporan tidak ditemukan.'}
					</p>
					<button
						type="button"
						onClick={() => navigate('/dashboard/laporan')}
						className="rounded-lg bg-[#0B3C65] px-4 py-2 text-xs font-semibold text-white"
					>
						Kembali ke Laporan Masuk
					</button>
				</div>
			) : (
				<>
					<header className="mb-5">
						<button
							type="button"
							onClick={() => navigate('/dashboard/laporan')}
							className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-[#0B3C65] hover:underline"
						>
							<Icon name="arrow-left-outline" />
							Kembali ke Laporan Masuk
						</button>
						<h2 className="text-2xl font-bold tracking-tight text-[#0B3C65]">
							Edit Data Laporan Masuk
						</h2>
						<p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
							Perbarui dan sesuaikan rincian informasi laporan dugaan tindak penyalahgunaan atau
							peredaran di lingkungan kampus POLINELA.
						</p>
					</header>
					<div className="w-full min-w-0">
						<div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]">
							<div className="min-w-0">
								<section className="rounded-xl border-t-2 min-w-0 border-[#0B3C65] bg-white p-6 shadow-sm mb-5">
									<FormSectionTitle
										icon="clipboard2-check"
										title="Informasi Utama Laporan"
										description="Detail kronologi dan identitas pelapor terverifikasi"
									/>

									<div className="space-y-3">
										<div className="grid gap-3 sm:grid-cols-2">
											<ReadOnlyField label="ID Tiket Aduan" value={report.idTiket} icon="lock-keyhole" trailing="Terkunci" />
											<ReadOnlyField label="Waktu Pelaporan Masuk" value={formatDateTime(report.waktu)} icon="clock" />
										</div>
										<div className="grid gap-3 sm:grid-cols-2">
											<ReadOnlyField label="Pelapor" value={report.pelapor} />
											<div>
												<ReadOnlyField
													label="Nomor Pelapor"
													value={report.no_hp}
													action={
														whatsappUrl && (
															<a
																href={whatsappUrl}
																target="_blank"
																rel="noopener noreferrer"
																aria-label="Hubungi pelapor melalui WhatsApp"
																title="Hubungi pelapor melalui WhatsApp"
																className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-r-lg bg-green-800 px-2.5 text-xs font-semibold text-white hover:bg-green-700"
															>
																<Icon name="telephone" />
																Hubungi
															</a>
														)
													}
												/>
												{!whatsappUrl && (
													<p className="mt-1 text-xs text-slate-500">
														Nomor pelapor tidak valid untuk WhatsApp.
													</p>
												)}
											</div>
										</div>
										<div className="rounded-lg bg-[#EFF5FF] px-3 py-2 text-[12px] leading-relaxed flex items-center text-[#0B3C65] mb-5">
											<Icon name="shield-check" className="mr-1.5 w-5 h-5 text-[#0B3C65]" />
											Kerahasiaan data pelapor dilindungi dan undang-undang perlindungan saksi/pelapor internal POLINELA.
										</div>

										<div className="grid gap-3 sm:grid-cols-2">
											<ReadOnlyField label="Kategori Dugaan Kasus" value={report.kategori} />
											<ReadOnlyField label="Waktu Kejadian" value={formatDateTime(report.waktu_kejadian)} />
										</div>

										<ReadOnlyField label="Lokasi Kejadian (Area Kampus)" value={report.lokasi} icon="geo-alt" />

										<ReadOnlyField label="Detail Kronologi Aduan" value={report.deskripsi_kejadian} />

									</div>
								</section>
								<section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
									<FormSectionTitle
										icon="clock"
										title="Riwayat Penanganan"
										description="Catatan status tersimpan sebagai riwayat audit"
									/>
									{report.riwayat_verifikasi?.length ? (
										<div>
											<ol className="space-y-4">
												{(isHistoryExpanded
													? report.riwayat_verifikasi
													: report.riwayat_verifikasi.slice(0, 3)
												).map((entry, index) => {
													const entryStatus = reportStatuses.find(
														(item) => item.value === entry.status_verifikasi
													);
													const isLatest = index === 0;

													return (
														<li
															key={`${entry.tanggal_verifikasi}-${index}`}
															className={
																isLatest
																	? 'rounded-r-lg border-l-4 border-amber-400 bg-amber-50 p-3.5'
																	: 'border-l-2 border-[#D8E7F5] pl-4'
															}
														>
															<div className="flex flex-wrap items-center justify-between gap-2">
																<h4 className="text-sm font-bold text-[#163B5B]">
																	{entryStatus?.label ?? entry.status_verifikasi}
																</h4>
																<time className="text-xs text-slate-500">
																	{formatDateTime(entry.tanggal_verifikasi)}
																</time>
															</div>
															<p className="mt-1 text-xs text-slate-500">
																Petugas: {entry.petugas || 'Tidak diketahui'}
															</p>
															<p className="mt-3 text-xs font-semibold text-slate-700">
																Catatan untuk Pelapor
															</p>
															<p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
																{entry.catatan_pelapor || '—'}
															</p>
															<p className="mt-3 text-xs font-semibold text-slate-700">
																Catatan untuk Petugas
															</p>
															<p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
																{entry.catatan_petugas || '—'}
															</p>
														</li>
													);
												})}
											</ol>

											{report.riwayat_verifikasi.length > 3 && (
												<button
													type="button"
													onClick={() => setIsHistoryExpanded((prev) => !prev)}
													className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#163B5B] hover:underline"
												>
													{isHistoryExpanded
														? 'Sembunyikan riwayat sebelumnya'
														: `Tampilkan semua riwayat (${report.riwayat_verifikasi.length - 3} lainnya)`}
												</button>
											)}
										</div>
									) : (
										<p className="text-sm text-slate-500">Belum ada riwayat verifikasi.</p>
									)}

								</section>
							</div>

							<div className="min-w-0 space-y-4">
								<section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
									<FormSectionTitle
										icon="users-round"
										title="Penugasan Petugas"
										description="Atur petugas yang bertanggung jawab menangani laporan"
									/>

									{isSuperAdmin ? (
										<form onSubmit={handleAssignSubmit}>
											<label className="block">
												<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">
													Petugas yang Ditugaskan
												</span>
												<select
													value={petugas}
													onChange={(event) => setPetugas(event.target.value)}
													className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-400"
												>
													<option value="">-- Belum ditugaskan --</option>
													{assignees.map((assignee) => (
														<option key={assignee.id_users} value={assignee.id_users}>
															{assignee.name}
														</option>
													))}
												</select>
											</label>
											<label className="mt-3 block">
												<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">
													Urgensi Penanganan
												</span>
												<select
													value={tingkatPenanganan}
													onChange={(event) => setTingkatPenanganan(event.target.value)}
													className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-400"
													required
												>
													<option value="">-- Belum ditentukan --</option>
													<option value="rendah">Rendah</option>
													<option value="sedang">Sedang</option>
													<option value="tinggi">Tinggi</option>
												</select>
											</label>
											<button
												type="submit"
												disabled={isAssigning}
												className="mt-3 flex w-full items-center justify-center rounded-lg bg-[#0B3C65] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#082F50] disabled:cursor-not-allowed disabled:opacity-60"
											>
												{isAssigning ? 'Menyimpan Penugasan...' : 'Simpan Penugasan'}
											</button>
										</form>
									) : (
										<>
											<div className="mb-3">
												<ReadOnlyField label="Nama Petugas" value={report.petugas} />
											</div>
											<ReadOnlyField label="Urgensi Penanganan" value={tingkatPenanganan} />
										</>
									)}

									{(petugasReminderWhatsappUrl && isSuperAdmin) && (
										<a
											href={petugasReminderWhatsappUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
										>
											<Icon name="telephone" />
											Kirim Pengingat WhatsApp
										</a>
									)}
								</section>

								<section className="rounded-xl bg-white shadow-sm p-6">
									<FormSectionTitle
										icon="arrow-right-outline"
										title="Status Penanganan Laporan"
										description="Tahapan alur resolusi laporan"
									/>

									<form id="report-status-form" onSubmit={handleSubmit}>
										<fieldset>
											<legend className="mb-2 text-sm font-semibold text-[#163B5B]">
												Ubah Status Laporan
											</legend>
											<div className="grid sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
												{reportStatuses
													.filter((reportStatus) => (reportStatus.value !== 'ditolak' || isSuperAdmin))
													.map((reportStatus) => {
														const val = reportStatus.value;

														const checkIsDisabled = () => {
															// 'menunggu' selalu disabled
															if (val === 'menunggu') return true;
															
															// Opsi 'ditolak' selalu bisa dipilih (tidak ikut aturan next/previous)
															if (val === 'ditolak') return false;
															
															// Opsi 'verifikasi' di disabled jika bukan superadmin
															if (val === 'diverifikasi' && !isSuperAdmin) return true;

															// Opsi 'investigasi' di disabled jika status laporan di database menunggu
															if (val === 'investigasi' && foundStatus === 'menunggu' ) return true;
															
															// Opsi 'investigasi' di disabled jika status laporan di database ditolak
															if (val === 'investigasi' && foundStatus === 'ditolak') return true;

															// Opsi 'selesai' wajib ada beritaAcara dan status telah di investigasi
															if (val === 'selesai' && !beritaAcara && foundStatus === 'investigasi') return true;

															// Opsi 'selesai' di disabled jika status masih di verifikasi harus investigasi terlebih dahulu
															if (val === 'selesai' && foundStatus === 'diverifikasi') return true;

															// Jika database berstatus 'ditolak' dan radio masih 'ditolak',
															// buka akses ke status proses (selain 'selesai') agar bisa dipulihkan oleh superadmin
															if (foundStatus === 'ditolak' && status === 'ditolak' && isSuperAdmin) {
																return val === 'selesai';
															}

															// Aturan urutan dinamis: hanya bisa maju 1 langkah (nextStatus),
															// juga bisa mundur 1 langkah ke status sebelumnya (previousStatus)
															const isAllowedStep =
																val === status ||
																val === nextStatus ||
																val === previousStatus;

															return !isAllowedStep;
														};

														const isDisabled = checkIsDisabled();

														return (
															<label
																key={val}
																className={`flex items-center gap-2 rounded-lg border p-2.5 text-sm ${isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
																	} ${status === val
																		? 'border-sky-200 bg-[#EFF5FF] text-[#163B5B]'
																		: 'border-transparent bg-white text-slate-600'
																	}`}
															>
																<input
																	type="radio"
																	name="report-status"
																	value={val}
																	checked={status === val}
																	disabled={isDisabled}
																	onChange={() => setStatus(val)}
																	className="mt-0.5 accent-[#0B3C65]"
																/>
																<div className="relative w-full">
																	<span className="font-semibold block">{reportStatus.label}</span>
																	<span className="mt-0.5 block text-slate-600 text-[10px]">
																		{statusDescriptions[val]}
																	</span>
																	{foundStatus === val && (
																		<span className="absolute top-0 right-0 text-xs bg-amber-100 text-amber-800 font-semibold px-1.5 py-0.5 rounded-lg">Saat ini</span>
																	)}
																</div>
															</label>
														);
													})}
											</div>


										</fieldset>
										<div className={`mt-4 rounded-lg p-3 text-sm ${beritaAcara ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
											<p className="font-medium">
												{beritaAcara
													? 'Berita Acara sudah dibuat. '
													: 'Status selesai baru bisa dipilih setelah melakukan investigasi dan membuat berita acara. '}
												<Link
													to={beritaAcara
														? `/dashboard/sidak-lapangan/${beritaAcara.id_berita_acara}/edit`
														: createBeritaAcaraPath}
													className="mt-1 inline-block font-semibold underline underline-offset-2"
												>
													{beritaAcara ? 'Lihat Berita Acara' : 'Buat Berita Acara'}
												</Link>
											</p>
										</div>

										<label className="mt-4 block">
											<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">
												Catatan untuk Pelapor
												<span className='text-rose-600'> *</span>
											</span>
											<textarea
												value={catatanPelapor}
												onChange={(event) => setCatatanPelapor(event.target.value)}
												rows={3}
												required
												placeholder="Tuliskan informasi perkembangan yang dapat disampaikan kepada pelapor..."
												className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm leading-relaxed text-slate-700 outline-none placeholder:text-slate-400 focus:border-sky-400"
											/>
										</label>

										<label className="mt-4 block mb-3">
											<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">
												Catatan untuk Petugas
											</span>
											<textarea
												value={catatanPetugas}
												onChange={(event) => setCatatanPetugas(event.target.value)}
												rows={3}
												placeholder="Catatan internal petugas (tidak ditampilkan kepada pelapor)..."
												className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm leading-relaxed text-slate-700 outline-none placeholder:text-slate-400 focus:border-sky-400"
											/>
										</label>
										<button
											type="submit"
											disabled={isSaving}
											className="flex items-center justify-center rounded-lg w-full bg-[#0B3C65] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#082F50] disabled:cursor-not-allowed disabled:opacity-60"
										>
											{isSaving ? 'Memperbarui...' : 'Perbarui Status'}
										</button>
									</form>
								</section>

								<ReportEvidencePanel
									report={report}
									FormSectionTitle={FormSectionTitle}
									onSelectImage={(image) => {
										setSelectedImage(image);
										setImageZoom(1);
									}}
								/>
							</div>
						</div>
					</div>
				</>
			)}
			<EvidenceLightbox
				selectedImage={selectedImage}
				imageZoom={imageZoom}
				setImageZoom={setImageZoom}
				onClose={() => setSelectedImage(null)}
			/>
			<Toast
				isOpen={Boolean(toast)}
				type={toast?.type}
				title={toast?.title}
				message={toast?.message}
				onClose={() => setToast(null)}
			/>
		</DashboardLayout>
	);
}