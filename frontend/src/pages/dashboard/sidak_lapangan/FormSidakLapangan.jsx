import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../../../components/common/DashboardLayout';
import Skeleton from '../../../components/common/Skeleton.jsx';
import Toast from '../../../components/common/Toast.jsx';
import { getReportsWithoutBeritaAcara } from '../../../services/reportService.js';
import {
	createFieldInspection,
	getFieldInspectionById,
	updateFieldInspection,
} from '../../../services/fieldInspectionService.js';
import FormFotoSidak from './FormFotoSidak.jsx';
import Icon from '../../../components/common/Icon.jsx';
import SuratEditorModal from '../penerbitan_surat/SuratEditorModal.jsx';

const emptyForm = {
	id_laporan: '',
	tanggal_sidak: '',
	waktu_sidak: '',
	lokasi_sidak: '',
	anggota_sidak: '',
	pihak_ditemui: '',
	kontak_pihak: '',
	uraian_temuan: '',
	barang_bukti: '',
	saksi: '',
	tingkat_pelanggaran: 'ringan',
};

// Menghasilkan tanggal lokal dalam format yang diterima input tanggal.
function today() {
	const date = new Date();
	date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
	return date.toISOString().slice(0, 10);
}

// Mengubah daftar nilai menjadi teks satu baris per item.
function linesToText(values = []) {
	return Array.isArray(values) ? values.join('\n') : '';
}

// Mengubah teks multi-baris menjadi daftar nilai yang sudah dibersihkan.
function parseLines(value) {
	return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

// Membentuk identitas foto dari nama, ukuran, dan waktu perubahan berkas.
function photoIdentity(photo) {
	return `${photo.name}:${photo.size}:${photo.lastModified}`;
}

// Menghubungkan label, pesan validasi, dan kontrol input berita acara.
function Field({ label, name, errors, children }) {
	return (
		<div>
			<label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
			{children}
			{errors[name]?.length > 0 && (
				<p className="mt-1 text-xs text-rose-700" role="alert">{errors[name][0]}</p>
			)}
		</div>
	);
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#0B3C65]';

// Mengelola data formulir berita acara sidak dan lampiran fotonya.
export default function FormSidakLapangan({ mode = 'create' }) {
	const { id } = useParams();
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const isEditing = mode === 'edit';
	const linkedReportId = searchParams.get('id_laporan');
	// Menyimpan data berita acara, laporan terkait, dan lampiran yang dipilih.
	const [form, setForm] = useState({ ...emptyForm, tanggal_sidak: today() });
	const [reports, setReports] = useState([]);
	const [inspection, setInspection] = useState(null);
	const [existingPhotos, setExistingPhotos] = useState([]);
	const [removedPhotoIndices, setRemovedPhotoIndices] = useState([]);
	const [newPhotos, setNewPhotos] = useState([]);
	const [fieldErrors, setFieldErrors] = useState({});
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [isSaving, setIsSaving] = useState(false);
	const [toast, setToast] = useState(null);
	const [isLetterModalOpen, setIsLetterModalOpen] = useState(false);
	const remainingPhotoSlots = Math.max(0, 5 - existingPhotos.length + removedPhotoIndices.length);
	const availablePhotoSlots = Math.max(0, remainingPhotoSlots - newPhotos.length);

	useEffect(() => {
		let isActive = true;

		Promise.all([
			getReportsWithoutBeritaAcara(),
			isEditing ? getFieldInspectionById(id) : Promise.resolve(null),
		])
			.then(([availableReports, inspection]) => {
				if (!isActive) return;
				const reportOptions = [...availableReports];
				if (inspection) {
					setInspection(inspection);
					if (
						inspection.id_laporan
						&& !reportOptions.some((report) => report.id_laporan === inspection.id_laporan)
					) {
						reportOptions.push({
							id_laporan: inspection.id_laporan,
							idTiket: `SPN-${String(inspection.id_laporan).padStart(6, '0')}`,
							kategori: 'Laporan tertaut',
							lokasi: inspection.laporan?.lokasi ?? 'Laporan sebelumnya',
							waktu_kejadian: `${inspection.tanggal_sidak}T${inspection.waktu_sidak}`,
							tingkat_pelanggaran: null,
						});
					}
					setForm({
						id_laporan: inspection.id_laporan ? String(inspection.id_laporan) : '',
						tanggal_sidak: inspection.tanggal_sidak,
						waktu_sidak: inspection.waktu_sidak,
						lokasi_sidak: inspection.lokasi_sidak,
						anggota_sidak: linesToText(inspection.anggota_sidak),
						pihak_ditemui: inspection.pihak_ditemui,
						kontak_pihak: inspection.kontak_pihak ?? '',
						uraian_temuan: inspection.uraian_temuan,
						barang_bukti: linesToText(inspection.barang_bukti),
						saksi: linesToText(inspection.saksi),
						tingkat_pelanggaran: inspection.tingkat_pelanggaran,
					});
					setExistingPhotos(inspection.foto_hasil);
				}
				setReports(reportOptions);
				if (!isEditing && linkedReportId) {
					const linkedReport = reportOptions.find(
						(report) => String(report.id_laporan) === linkedReportId,
					);
					if (linkedReport) {
						setForm((current) => ({
							...current,
							id_laporan: String(linkedReport.id_laporan),
							tanggal_sidak: linkedReport.waktu_kejadian?.slice(0, 10) || current.tanggal_sidak,
							waktu_sidak: linkedReport.waktu_kejadian?.slice(11, 16) || current.waktu_sidak,
							lokasi_sidak: linkedReport.lokasi || current.lokasi_sidak,
						}));
					}
				}
			})
			.catch((error) => {
				if (isActive) {
					setLoadError(error.response?.data?.message || 'Gagal memuat data formulir berita acara.');
				}
			})
			.finally(() => {
				if (isActive) setIsLoading(false);
			});

		return () => {
			isActive = false;
		};
	}, [id, isEditing, linkedReportId, reloadKey]);

	// Memuat ulang data setelah permintaan sebelumnya gagal.
	function retryLoad() {
		setIsLoading(true);
		setLoadError('');
		setReloadKey((key) => key + 1);
	}

	// Memperbarui bidang sesuai masukan terbaru.
	function updateField(name, value) {
		setForm((current) => ({ ...current, [name]: value }));
		setFieldErrors((current) => ({ ...current, [name]: undefined }));
	}

	// Mengubah pilihan foto removal.
	function togglePhotoRemoval(index) {
		if (removedPhotoIndices.includes(index)) {
			const photoCountAfterRestore = existingPhotos.length - removedPhotoIndices.length + 1;
			const slotsAfterRestore = Math.max(0, 5 - photoCountAfterRestore);
			if (newPhotos.length > slotsAfterRestore) {
				setFieldErrors((current) => ({
					...current,
					foto_hasil: [`Hapus ${newPhotos.length - slotsAfterRestore} foto dari antrean sebelum membatalkan penghapusan foto ini.`],
				}));
				return;
			}
		}

		setRemovedPhotoIndices((current) => current.includes(index)
			? current.filter((item) => item !== index)
			: [...current, index]);
		setFieldErrors((current) => Object.fromEntries(
			Object.entries(current).filter(([field]) => (
				field !== 'foto_hasil' && !field.startsWith('foto_hasil_hapus')
			)),
		));
	}

	// Menambahkan foto baru tanpa memasukkan berkas yang sudah dipilih sebelumnya.
	function addSelectedPhotos(selectedPhotos) {
		const knownPhotos = new Set(newPhotos.map(photoIdentity));
		const photosToAdd = selectedPhotos.filter((photo) => {
			const identity = photoIdentity(photo);
			if (knownPhotos.has(identity)) return false;
			knownPhotos.add(identity);
			return true;
		});

		if (photosToAdd.length === 0) {
			setFieldErrors((current) => ({
				...current,
				foto_hasil: ['Foto tersebut sudah ada dalam antrean.'],
			}));
			return;
		}
		if (photosToAdd.length > availablePhotoSlots) {
			setFieldErrors((current) => ({
				...current,
				foto_hasil: [`Anda hanya dapat menambahkan ${availablePhotoSlots} foto lagi.`],
			}));
			return;
		}

		setNewPhotos((current) => [...current, ...photosToAdd]);
		setFieldErrors((current) => ({ ...current, foto_hasil: undefined }));
	}

	// Menghapus new foto yang dipilih.
	function removeNewPhoto(photo) {
		setNewPhotos((current) => current.filter((item) => photoIdentity(item) !== photoIdentity(photo)));
		setFieldErrors((current) => ({ ...current, foto_hasil: undefined }));
	}

	// Mengisi data sidak terkait saat laporan yang ditautkan berubah.
	function handleReportChange(event) {
		const reportId = event.target.value;
		const report = reports.find((item) => String(item.id_laporan) === reportId);
		setForm((current) => ({
			...current,
			id_laporan: reportId,
			...(report ? {
				tanggal_sidak: report.waktu_kejadian.slice(0, 10),
				waktu_sidak: report.waktu_kejadian.slice(11, 16),
				lokasi_sidak: report.lokasi,
			} : {}),
		}));
		setFieldErrors((current) => ({ ...current, id_laporan: undefined }));
	}

	// Memvalidasi formulir, mengirim data ke layanan, lalu menampilkan hasilnya.
	async function handleSubmit(event) {
		event.preventDefault();
		setFieldErrors({});
		setToast(null);
		setIsSaving(true);

		const payload = {
			...form,
			id_laporan: form.id_laporan || null,
			anggota_sidak: parseLines(form.anggota_sidak),
			barang_bukti: parseLines(form.barang_bukti),
			saksi: parseLines(form.saksi),
			foto_hasil: newPhotos,
			...(isEditing ? { foto_hasil_hapus: removedPhotoIndices } : {}),
		};

		try {
			if (isEditing) {
				await updateFieldInspection(id, payload);
			} else {
				await createFieldInspection(payload);
			}
			navigate('/dashboard/sidak-lapangan', {
				replace: true,
				state: {
					toast: {
						type: 'success',
						title: isEditing ? 'Berita acara diperbarui' : 'Berita acara dibuat',
						message: 'Data berita acara sidak berhasil disimpan.',
					},
				},
			});
		} catch (error) {
			const errors = error.response?.data?.data?.errors;
			if (errors) {
				setFieldErrors(errors);
			} else {
				setToast({
					type: 'error',
					title: 'Berita acara gagal disimpan',
					message: error.response?.data?.message || 'Silakan coba kembali.',
				});
			}
		} finally {
			setIsSaving(false);
		}
	}

	if (isLoading) {
		return (
			<DashboardLayout>
				<div role="status" aria-label="Memuat formulir berita acara" aria-busy="true" className="mx-auto max-full">
					<span className="sr-only">Memuat formulir...</span>
					<div className="mb-6 flex items-start justify-between gap-4">
						<div>
							<Link to="/dashboard/sidak-lapangan" className="text-xs flex items-center gap-2 font-medium text-[#0B3C65] hover:underline">
								<Icon name="arrow-left-outline" />
								Kembali ke berita acara
							</Link>
							<h2 className="mt-3 text-2xl font-bold tracking-tight text-[#0B3C65]">
								{isEditing ? 'Edit Berita Acara Sidak' : 'Buat Berita Acara Sidak'}
							</h2>
							<p className="mt-1 text-sm text-slate-600">Pilih laporan jika sidak menindaklanjuti laporan masuk, atau biarkan kosong untuk sidak mandiri.</p>
						</div>
					</div>
					<div aria-hidden="true" className="space-y-5">
						<div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]">
							<section className="rounded-xl border-t-2 border-[#0B3C65] bg-white p-5 shadow-sm sm:p-6">
								<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
									<Skeleton className="h-12 w-12 shrink-0 rounded-md" />
									<div>
										<Skeleton className="h-5 w-48" />
										<Skeleton className="mt-2 h-3 w-64" />
									</div>
								</div>
								<div className="grid gap-5 md:grid-cols-2">
									{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((field) => (
										<div key={field} className={field === 0 || field === 7 || field === 10 ? 'md:col-span-2' : ''}>
											<Skeleton className="h-3 w-32" />
											<Skeleton className={`mt-2 w-full rounded-lg ${field === 4 || field === 7 || field === 8 || field === 9 ? 'h-28' : 'h-10'}`} />
										</div>
									))}
								</div>
							</section>
							<aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
								<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
									<Skeleton className="h-12 w-12 shrink-0 rounded-md" />
									<div>
										<Skeleton className="h-5 w-48" />
										<Skeleton className="mt-2 h-3 w-64" />
									</div>
								</div>
								<Skeleton className="h-5 w-36" />
								<Skeleton className="mt-4 h-32 w-full rounded-xl" />
								<Skeleton className="mt-3 h-3 w-3/4" />
							</aside>
						</div>
						<div className="flex justify-end gap-3">
							<Skeleton className="h-10 w-24 rounded-xl" />
							<Skeleton className="h-10 w-40 rounded-xl" />
						</div>
					</div>
				</div>
			</DashboardLayout>
		);
	}

	if (loadError) {
		return (
			<DashboardLayout>
				<div className="rounded-xl border border-rose-100 bg-white p-6">
					<p className="text-sm text-rose-700" role="alert">{loadError}</p>
					<button type="button" onClick={retryLoad} className="mt-3 text-sm font-semibold text-[#0B3C65] underline">
						Coba lagi
					</button>
					<Link to="/dashboard/sidak-lapangan" className="ml-4 text-sm font-medium text-sky-700 hover:underline">Kembali</Link>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="mx-auto max-full">
				<div className="mb-6 flex items-start justify-between gap-4">
					<div>
						<Link to="/dashboard/sidak-lapangan" className="text-xs flex items-center gap-2 font-medium text-[#0B3C65] hover:underline">
							<Icon name="arrow-left-outline" /> 
							Kembali ke berita acara
						</Link>
						<h2 className="mt-3 text-2xl font-bold tracking-tight text-[#0B3C65]">
							{isEditing ? 'Edit Berita Acara Sidak' : 'Buat Berita Acara Sidak'}
						</h2>
						<p className="mt-1 text-sm text-slate-600">Pilih laporan jika sidak menindaklanjuti laporan masuk, atau biarkan kosong untuk sidak mandiri.</p>
					</div>
					{isEditing && inspection && (
						<button
							type="button"
							onClick={() => setIsLetterModalOpen(true)}
							className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0B3C65] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#082F50]"
						>
							<Icon name="mail" />
							Penerbitan Surat
						</button>
					)}
				</div>

				<form onSubmit={handleSubmit} className="space-y-5">
					<div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]">
						<section className="rounded-xl border-t-2 border-[#0B3C65] bg-white p-5 shadow-sm sm:p-6">
							<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
								<span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#EFF5FF] text-[#0B3C65]">
									<Icon name="file-check" />
								</span>
								<div>
									<h3 className="text-lg font-bold text-[#163B5B]">Informasi Hasil Sidak</h3>
									<p className="mt-0.5 text-xs text-slate-500">Detail sidak lapangan dan identitas yang ada dilokasi</p>
								</div>
							</div>
							<div className="grid gap-5 md:grid-cols-2">
								<div className="md:col-span-2">
									<Field label="Berdasarkan laporan (opsional)" name="id_laporan" errors={fieldErrors}>
										<select id="id_laporan" value={form.id_laporan} onChange={handleReportChange} className={inputClass}>
											<option value="">Sidak mandiri / tanpa laporan</option>
											{reports.map((report) => (
												<option key={report.id_laporan} value={report.id_laporan}>
													{report.idTiket} — {report.kategori} — {report.lokasi}
												</option>
											))}
										</select>
									</Field>
								</div>
								<Field label="Tanggal sidak" name="tanggal_sidak" errors={fieldErrors}>
									<input id="tanggal_sidak" type="date" required value={form.tanggal_sidak} onChange={(event) => updateField('tanggal_sidak', event.target.value)} className={inputClass} />
								</Field>
								<Field label="Waktu sidak" name="waktu_sidak" errors={fieldErrors}>
									<input id="waktu_sidak" type="time" required value={form.waktu_sidak} onChange={(event) => updateField('waktu_sidak', event.target.value)} className={inputClass} />
								</Field>
								<Field label="Lokasi sidak" name="lokasi_sidak" errors={fieldErrors}>
									<input id="lokasi_sidak" required maxLength={255} value={form.lokasi_sidak} onChange={(event) => updateField('lokasi_sidak', event.target.value)} className={inputClass} placeholder="Gedung, area, atau lokasi lengkap" />
								</Field>
								<Field label="Anggota sidak (satu nama per baris)" name="anggota_sidak" errors={fieldErrors}>
									<textarea id="anggota_sidak" required rows={3} value={form.anggota_sidak} onChange={(event) => updateField('anggota_sidak', event.target.value)} className={inputClass} placeholder={'Nama anggota 1\nNama anggota 2'} />
								</Field>
								<Field label="Terlapor / pihak yang ditemui" name="pihak_ditemui" errors={fieldErrors}>
									<input id="pihak_ditemui" required maxLength={150} value={form.pihak_ditemui} onChange={(event) => updateField('pihak_ditemui', event.target.value)} className={inputClass} />
								</Field>
								<Field label="No. HP / kontak pihak" name="kontak_pihak" errors={fieldErrors}>
									<input id="kontak_pihak" type="tel" maxLength={30} value={form.kontak_pihak} onChange={(event) => updateField('kontak_pihak', event.target.value)} className={inputClass} placeholder="Opsional" />
								</Field>
								<div className="md:col-span-2">
									<Field label="Uraian temuan sidak" name="uraian_temuan" errors={fieldErrors}>
										<textarea id="uraian_temuan" required rows={5} maxLength={10000} value={form.uraian_temuan} onChange={(event) => updateField('uraian_temuan', event.target.value)} className={inputClass} />
									</Field>
								</div>
								<Field label="Daftar barang bukti (satu item per baris)" name="barang_bukti" errors={fieldErrors}>
									<textarea id="barang_bukti" rows={3} value={form.barang_bukti} onChange={(event) => updateField('barang_bukti', event.target.value)} className={inputClass} placeholder="Kosongkan jika tidak ada" />
								</Field>
								<Field label="Saksi yang menyaksikan sidak (satu nama per baris)" name="saksi" errors={fieldErrors}>
									<textarea id="saksi" rows={3} value={form.saksi} onChange={(event) => updateField('saksi', event.target.value)} className={inputClass} placeholder="Kosongkan jika tidak ada" />
								</Field>
								<div className="md:col-span-2">
									<Field label="Tingkat pelanggaran" name="tingkat_pelanggaran" errors={fieldErrors}>
										<select id="tingkat_pelanggaran" value={form.tingkat_pelanggaran} onChange={(event) => updateField('tingkat_pelanggaran', event.target.value)} className={inputClass}>
											<option value="ringan">Ringan</option>
											<option value="sedang">Sedang</option>
											<option value="berat">Berat</option>
										</select>
									</Field>
								</div>
							</div>
						</section>
						<aside className="min-w-0">
							<FormFotoSidak
								availablePhotoSlots={availablePhotoSlots}
								errors={fieldErrors}
								existingPhotos={existingPhotos}
								newPhotos={newPhotos}
								onRemoveNewPhoto={removeNewPhoto}
								onSelectPhotos={addSelectedPhotos}
								onTogglePhotoRemoval={togglePhotoRemoval}
								photoIdentity={photoIdentity}
								remainingPhotoSlots={remainingPhotoSlots}
								removedPhotoIndices={removedPhotoIndices}
							/>
						</aside>
					</div>

					<div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
						<Link to="/dashboard/sidak-lapangan" className="rounded-xl border border-slate-200 px-5 py-2.5 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50">
							Batal
						</Link>
						<button type="submit" disabled={isSaving} className="rounded-xl bg-[#0B3C65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#092f50] disabled:cursor-not-allowed disabled:opacity-60">
							{isSaving ? 'Menyimpan...' : 'Simpan Berita Acara'}
						</button>
					</div>
				</form>
			</div>
			<Toast
				isOpen={Boolean(toast)}
				type={toast?.type}
				title={toast?.title}
				message={toast?.message}
				onClose={() => setToast(null)}
			/>
			<SuratEditorModal
				key={isLetterModalOpen ? inspection?.id_berita_acara : 'closed'}
				isOpen={isLetterModalOpen && Boolean(inspection)}
				inspection={inspection}
				onClose={() => setIsLetterModalOpen(false)}
			/>
		</DashboardLayout>
	);
}