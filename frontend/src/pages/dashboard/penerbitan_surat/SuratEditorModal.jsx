import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Icon from '../../../components/common/Icon.jsx';
import Skeleton from '../../../components/common/Skeleton.jsx';
import Toast from '../../../components/common/Toast.jsx';
import {
	createCaseLetter,
	getCaseLetters,
	updateCaseLetter,
} from '../../../services/caseLetterService.js';
import ArsipSuratKasus from './ArsipSuratKasus.jsx';
import LetterEvidenceForm from './LetterEvidenceForm.jsx';
import LetterTypeSelector from './LetterTypeSelector.jsx';
import LetterDetailsForm from './LetterDetailsForm.jsx';
import {
	CASE_LETTER_TYPES,
	getCaseLetterFields,
	getCaseLetterType,
	MAX_CASE_LETTERS_PER_INSPECTION,
} from './caseLetterConfig.js';

const BAP_TYPE = 'surat_berita_acara_pemeriksaan';
const MAX_BAP_PHOTOS = 5;

// Menggabungkan tanggal, waktu, dan lokasi sidak untuk ditampilkan.
function inspectionDateTime(inspection) {
	const date = inspection?.tanggal_sidak
		? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' })
			.format(new Date(`${inspection.tanggal_sidak}T00:00:00`))
		: '';
	return [date, inspection?.waktu_sidak, inspection?.lokasi_sidak].filter(Boolean).join(', ');
}

// Menentukan format nomor surat awal berdasarkan jenis surat.
function getDefaultLetterNumber(type) {
	const year = new Date().getFullYear();
	if (type === BAP_TYPE) return `0001/BAP/SATGAS-AN/${year}`;
	if (type === 'surat_pernyataan_wajib_lapor') return `0001/SPWL/SATGAS-AN/${year}`;
	if (type === 'surat_pemanggilan') return `0001/SPO/SATGAS-AN/${year}`;
	if (type === 'surat_rujukan_konseling_rehab') return `0001/SRK/SATGAS-AN/${year}`;
	if (type === 'surat_panggilan_klarifikasi') return `0001/SPK/SATGAS-AN/${year}`;
	if (type === 'surat_peringatan') return `0001/SP/SATGAS-AN/${year}`;
	return '';
}

// Mengisi bidang surat dengan informasi yang tersedia dari berita acara.
function getPrefilledData(type, inspection) {
	const name = inspection?.pihak_ditemui ?? '';
	const description = inspection?.uraian_temuan ?? '';
	const evidence = Array.isArray(inspection?.barang_bukti)
		? inspection.barang_bukti.join('\n')
		: inspection?.barang_bukti ?? '';
	const category = inspection?.tingkat_pelanggaran
		? `${inspection.tingkat_pelanggaran[0].toLocaleUpperCase('id-ID')}${inspection.tingkat_pelanggaran.slice(1)}`
		: '';
	const values = {
		nomor_surat: '0001/SP/SATGAS-AN/2026',
		pihak_terkait: name,
		nama_mahasiswa: name,
		alasan_pemanggilan: description,
		isi_surat: description,
		keterangan_singkat: description,
		pernyataan: description,
		tanggal_agenda: inspection?.tanggal_sidak ?? '',
		waktu_agenda: inspection?.waktu_sidak ?? '',
		lokasi_agenda: inspection?.lokasi_sidak ?? '',
		kategori_temuan: category,
		waktu_tempat_kejadian: inspectionDateTime(inspection),
		barang_bukti: evidence,
		penandatangan: 'Ketua Satgas'
	};

	return Object.fromEntries(
		getCaseLetterFields(type)
			.filter((field) => Object.hasOwn(values, field.name))
			.map((field) => [field.name, values[field.name]]),
	);
}

// Menghasilkan tanggal lokal untuk nilai awal formulir.
function localDate() {
	const date = new Date();
	date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
	return date.toISOString().slice(0, 10);
}

const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#0B3C65]';

// Menghubungkan nilai, pesan kesalahan, dan perubahan pada satu bidang surat.
function Field({ field, value, error, onChange }) {
	const fieldId = `letter-${field.name}`;
	const commonProps = {
		id: fieldId,
		name: field.name,
		required: Boolean(field.required),
		value: value ?? '',
		placeholder: field.placeholder,
		onChange: (event) => onChange(field.name, event.target.value),
		className: inputClass,
		'aria-invalid': Boolean(error),
	};

	return (
		<label className="block">
			<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">
				{field.label}{field.required && <span className="text-rose-600"> *</span>}
			</span>
			{field.type === 'textarea' ? (
				<textarea {...commonProps} rows={3} />
			) : field.type === 'select' ? (
				<select {...commonProps}>
					<option value="">Pilih {field.label.toLocaleLowerCase('id-ID')}</option>
					{field.options.map((option) => <option key={option} value={option}>{option}</option>)}
				</select>
			) : (
				<input {...commonProps} type={field.type ?? 'text'} maxLength={5000} />
			)}
			{error && <span className="mt-1 block text-xs text-rose-700" role="alert">{error}</span>}
		</label>
	);
}

// Mengelola penerbitan surat, pemilihan bukti, dan arsip surat.
export default function SuratEditorModal({ isOpen, inspection, onClose }) {
	const dialogRef = useRef(null);
	const titleId = useId();
	// Menyimpan tampilan aktif, surat yang disunting, dan nilai formulir penerbitan.
	const [activeView, setActiveView] = useState('form');
	const [editingLetter, setEditingLetter] = useState(null);
	const isEditing = Boolean(editingLetter);
	const [type, setType] = useState(CASE_LETTER_TYPES[0].value);
	const typeRef = useRef(CASE_LETTER_TYPES[0].value);
	const [date, setDate] = useState(localDate());
	const [data, setData] = useState(() => getPrefilledData(CASE_LETTER_TYPES[0].value, inspection));
	const [errors, setErrors] = useState({});
	const [selectedInspectionPhotoIndices, setSelectedInspectionPhotoIndices] = useState(
		() => (inspection?.foto_hasil ?? []).map((photo) => photo.index),
	);
	const [existingEvidencePhotos, setExistingEvidencePhotos] = useState([]);
	const [selectedExistingPhotoIds, setSelectedExistingPhotoIds] = useState([]);
	const [newEvidencePhotos, setNewEvidencePhotos] = useState([]);
	const [isSaving, setIsSaving] = useState(false);
	const [toast, setToast] = useState(null);
	const [issuedLetters, setIssuedLetters] = useState([]);
	const [loadedInspectionId, setLoadedInspectionId] = useState(null);
	const [availabilityIssue, setAvailabilityIssue] = useState(null);
	const [availabilityReloadKey, setAvailabilityReloadKey] = useState(0);
	const fields = getCaseLetterFields(type);
	const currentType = getCaseLetterType(type);
	const record = editingLetter ?? inspection;
	const inspectionId = editingLetter?.id_berita_acara ?? inspection?.id_berita_acara;
	const reportContext = editingLetter?.laporan ?? inspection?.laporan;
	const reportLetters = issuedLetters.filter((letter) => String(letter.id_berita_acara) === String(inspectionId));
	const issuedTypes = new Set(reportLetters.map((letter) => letter.jenis_surat));
	const isAvailabilityLoading = String(loadedInspectionId) !== String(inspectionId);
	const availabilityError = String(availabilityIssue?.inspectionId) === String(inspectionId)
		? availabilityIssue?.message
		: '';
	const isInspectionAtLimit = reportLetters.length >= MAX_CASE_LETTERS_PER_INSPECTION;
	const isBap = type === BAP_TYPE;
	const violationLevel = inspection?.tingkat_pelanggaran
		? `${inspection.tingkat_pelanggaran[0]}${inspection.tingkat_pelanggaran.slice(1)}`
		: 'Belum ditentukan';
	const selectedEvidenceCount = selectedExistingPhotoIds.length + selectedInspectionPhotoIndices.length;
	const photoError = Object.entries(errors)
		.find(([field]) => (
			field === 'foto_bukti'
			|| field.startsWith('foto_bukti.')
			|| field.startsWith('foto_bukti_upload')
		))?.[1];

	const selectLetterType = useCallback((nextType, preserveCurrentData = true) => {
		const typeChanged = typeRef.current !== nextType;
		const hasNumberField = getCaseLetterFields(nextType).some((field) => field.name === 'nomor_surat');
		typeRef.current = nextType;
		setType(nextType);
		setData((current) => ({
			...getPrefilledData(nextType, inspection),
			...(preserveCurrentData ? current : {}),
			...(typeChanged && hasNumberField && preserveCurrentData
				? { nomor_surat: getDefaultLetterNumber(nextType) }
				: {}),
		}));
	}, [inspection]);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;

		if (isOpen && !dialog.open) dialog.showModal();
		if (!isOpen && dialog.open) dialog.close();
	}, [isOpen]);

	useEffect(() => {
		if (!isOpen || !inspectionId) return undefined;
		let isActive = true;

		getCaseLetters(inspectionId)
			.then((items) => {
				if (!isActive) return;
				setIssuedLetters(items.surat);
				if (!editingLetter) {
					const usedTypes = new Set(items.surat.map((letter) => letter.jenis_surat));
					const currentType = typeRef.current;
					const nextType = usedTypes.has(currentType)
						? CASE_LETTER_TYPES.find((item) => !usedTypes.has(item.value))?.value ?? currentType
						: currentType;
					if (nextType !== currentType) selectLetterType(nextType);
				}
				setLoadedInspectionId(inspectionId);
			})
			.catch((error) => {
				if (!isActive) return;
				setAvailabilityIssue({
					inspectionId,
					message: error.response?.data?.message || 'Jenis surat yang sudah diterbitkan gagal diperiksa.',
				});
				setLoadedInspectionId(inspectionId);
			});

		return () => {
			isActive = false;
		};
	}, [availabilityReloadKey, editingLetter, isOpen, inspectionId, selectLetterType]);

	// Memperbarui value sesuai masukan terbaru.
	function updateValue(name, value) {
		setData((current) => ({ ...current, [name]: value }));
		setErrors((current) => ({ ...current, [`data_surat.${name}`]: undefined }));
	}

	// Mengembalikan seluruh bidang dan lampiran ke nilai awal.
	function resetForm() {
		setEditingLetter(null);
		selectLetterType(CASE_LETTER_TYPES[0].value, false);
		setDate(localDate());
		setErrors({});
		setExistingEvidencePhotos([]);
		setSelectedExistingPhotoIds([]);
		setSelectedInspectionPhotoIndices((inspection?.foto_hasil ?? []).map((photo) => photo.index));
		setNewEvidencePhotos([]);
	}

	// Mengisi formulir dengan data surat terpilih untuk proses penyuntingan.
	function startEditingLetter(letterToEdit) {
		setEditingLetter(letterToEdit);
		selectLetterType(letterToEdit.jenis_surat, false);
		setDate(letterToEdit.tanggal_surat);
		setData({
			...letterToEdit.data_surat,
			...((letterToEdit.jenis_surat === 'surat_berita_acara_pemeriksaan' || letterToEdit.jenis_surat === 'surat_pernyataan_wajib_lapor')
				? { nomor_surat: letterToEdit.data_surat?.nomor_surat || letterToEdit.nomor_surat }
				: {}),
		});
		const photos = letterToEdit.foto_bukti ?? [];
		const inspectionPhotos = photos.filter((photo) => photo.source === 'berita_acara');
		const uploadedPhotos = photos.filter((photo) => photo.source !== 'berita_acara');
		setExistingEvidencePhotos(uploadedPhotos);
		setSelectedExistingPhotoIds(uploadedPhotos.map((photo) => photo.id));
		setSelectedInspectionPhotoIndices(inspectionPhotos.map((photo) => photo.source_index ?? photo.index));
		setNewEvidencePhotos([]);
		setErrors({});
		setActiveView('form');
	}

	// Mengubah pilihan sidak foto.
	function toggleInspectionPhoto(index) {
		const selected = selectedInspectionPhotoIndices.includes(index);
		if (!selected && selectedEvidenceCount + newEvidencePhotos.length >= MAX_BAP_PHOTOS) {
			setErrors((current) => ({
				...current,
				foto_bukti: [`Maksimal ${MAX_BAP_PHOTOS} foto bukti dapat disertakan.`],
			}));
			return;
		}

		setSelectedInspectionPhotoIndices((current) => {
			return selected ? current.filter((item) => item !== index) : [...current, index];
		});
		setErrors((current) => ({ ...current, foto_bukti: undefined }));
	}

	// Mengubah pilihan existing foto.
	function toggleExistingPhoto(photoId) {
		const selected = selectedExistingPhotoIds.includes(photoId);
		if (!selected && selectedEvidenceCount + newEvidencePhotos.length >= MAX_BAP_PHOTOS) {
			setErrors((current) => ({
				...current,
				foto_bukti: [`Maksimal ${MAX_BAP_PHOTOS} foto bukti dapat disertakan.`],
			}));
			return;
		}

		setSelectedExistingPhotoIds((current) => {
			return selected ? current.filter((item) => item !== photoId) : [...current, photoId];
		});
		setErrors((current) => ({ ...current, foto_bukti: undefined }));
	}

	// Membatasi jumlah foto bukti dan menambahkan berkas yang masih muat.
	function addEvidencePhotos(files) {
		const photosToAdd = Array.from(files);
		const availableSlots = Math.max(0, MAX_BAP_PHOTOS - selectedEvidenceCount - newEvidencePhotos.length);
		if (photosToAdd.length > availableSlots) {
			setErrors((current) => ({
				...current,
				foto_bukti: [`Anda hanya dapat menambahkan ${availableSlots} foto lagi (maksimal ${MAX_BAP_PHOTOS} foto).`],
			}));
			return;
		}

		setNewEvidencePhotos((current) => [...current, ...photosToAdd]);
		setErrors((current) => ({ ...current, foto_bukti: undefined }));
	}

	// Menghapus bukti foto yang dipilih.
	function removeEvidencePhoto(photo) {
		setNewEvidencePhotos((current) => current.filter((item) => item !== photo));
		setErrors((current) => ({ ...current, foto_bukti: undefined }));
	}

	// Memeriksa kembali jenis surat yang sudah diterbitkan.
	function retryAvailabilityCheck() {
		setLoadedInspectionId(null);
		setAvailabilityIssue(null);
		setAvailabilityReloadKey((key) => key + 1);
	}

	// Memvalidasi formulir, mengirim data ke layanan, lalu menampilkan hasilnya.
	async function handleSubmit(event) {
		event.preventDefault();
		setIsSaving(true);
		setErrors({});
		setToast(null);

		const payload = {
			jenis_surat: type,
			tanggal_surat: date,
			data_surat: data,
			foto_bukti: isBap
				? [
					...selectedExistingPhotoIds.map((id) => ({ source: 'existing', id })),
					...selectedInspectionPhotoIndices.map((index) => ({ source: 'berita_acara', index })),
				]
				: [],
			...(!isEditing ? { id_berita_acara: inspection.id_berita_acara } : {}),
		};
		const photoFiles = isBap ? newEvidencePhotos : [];

		try {
			let savedLetter;
			if (isEditing) {
				savedLetter = await updateCaseLetter(editingLetter.id_surat, payload, photoFiles);
			} else {
				savedLetter = await createCaseLetter(payload, photoFiles);
			}
			setIssuedLetters((current) => isEditing
				? current.map((letter) => letter.id_surat === savedLetter.surat.id_surat ? savedLetter.surat : letter)
				: [...current, savedLetter.surat]);
			resetForm();
			setActiveView('archive');
			setToast({
				type: 'success',
				title: isEditing ? 'Surat diperbarui' : 'Surat berhasil diterbitkan',
				message: savedLetter?.message,
			});
		} catch (error) {
			const validationErrors = error.response?.data?.data?.errors;
			if (validationErrors) {
				setErrors(Object.fromEntries(
					Object.entries(validationErrors).map(([field, messages]) => [field, messages?.[0]]),
				));
			} else {
				setToast({
					type: 'error',
					title: 'Surat gagal disimpan',
					message: error.response?.data?.message || 'Silakan coba kembali.',
				});
			}
		} finally {
			setIsSaving(false);
		}
	}

	if (!isOpen) return null;
	const isArchiveVisible = activeView === 'archive';

	return (
		<>
			<dialog
				ref={dialogRef}
				aria-labelledby={titleId}
				onCancel={(event) => {
					event.preventDefault();
					if (!isSaving) onClose();
				}}
				className="m-auto max-h-[92vh] w-[calc(100%-1rem)] max-w-4xl overflow-hidden rounded-2xl border-0 bg-transparent p-0 text-[#163B5B] shadow-2xl backdrop:bg-[#082b49]/55 sm:w-[calc(100%-2rem)]"
			>
				<div
					aria-busy={isAvailabilityLoading || isSaving}
					className="flex max-h-[92vh] flex-col overflow-hidden rounded-2xl bg-white"
				>
					<header className="flex items-start justify-between gap-4 border-b border-slate-100 bg-[#EFF5FF] px-5 py-4 sm:px-7">
						<div className="flex items-start gap-3">
							<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B3C65] text-white">
								<Icon name="mail" className="text-lg" />
							</span>
							<div>
								<h2 id={titleId} className="text-lg font-bold sm:text-xl">
									{isArchiveVisible ? 'Arsip Surat' : isEditing ? 'Edit Surat' : 'Penerbitan Surat'}
								</h2>
								<p className="mt-1 text-xs text-slate-600">
									{record?.idTiket ?? `BA-${inspectionId}`} · {reportContext?.kategori ?? 'Berita Acara Sidak'}
								</p>
							</div>
						</div>
						<button
							type="button"
							onClick={onClose}
							disabled={isSaving}
							aria-label="Tutup formulir"
							className="rounded-lg p-2 text-slate-800 hover:bg-white transition-all duration-200 disabled:opacity-50"
						>
							<Icon name="x" />
						</button>
					</header>

					<nav aria-label="Konten surat" className="flex gap-2 items-center sm:justify-between flex-wrap-reverse border-b border-slate-100 px-5 py-3 sm:px-7">
						<div className='flex gap-2'>
							<button
								type="button"
								onClick={() => setActiveView('form')}
								aria-current={!isArchiveVisible ? 'page' : undefined}
								className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${!isArchiveVisible
									? 'bg-[#0B3C65] text-white'
									: 'text-slate-600 hover:bg-[#EFF5FF] hover:text-[#0B3C65]'
									}`}
							>
								Penerbitan Surat
							</button>
							<button
								type="button"
								onClick={() => {
									setActiveView('archive')
									if (isEditing) {
										resetForm();
									}
								}}
								aria-current={isArchiveVisible ? 'page' : undefined}
								className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isArchiveVisible
									? 'bg-[#0B3C65] text-white'
									: 'text-slate-600 hover:bg-[#EFF5FF] hover:text-[#0B3C65]'
									}`}
							>
								Arsip Surat ({reportLetters.length})
							</button>
						</div>
						<p className="text-xs font-medium text-slate-700 sm:mb-0 sm:p-0 mb-2 p-2">
							Tingkat Pelanggaran : <span className={`capitalize px-2.5 py-1 rounded-lg ${violationLevel == 'ringan' ? 'bg-emerald-100 text-emerald-800' : (violationLevel == 'sedang') ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>{violationLevel}</span>
						</p>
					</nav>

					{isArchiveVisible ? (
						<div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
							<ArsipSuratKasus
								inspectionId={inspection.id_berita_acara}
								onEdit={startEditingLetter}
								onDeleted={(letterId) => setIssuedLetters((current) => (
									current.filter((letter) => letter.id_surat !== letterId)
								))}
							/>
						</div>
					) : (
						<form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
							<div className="relative min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">

								{/* Pilihan template surat tidak muncul jika proses edit */}
								<LetterTypeSelector
									isEditing={isEditing}
									type={type}
									issuedTypes={issuedTypes}
									editingLetter={editingLetter}
									isAvailabilityLoading={isAvailabilityLoading}
									availabilityError={availabilityError}
									isInspectionAtLimit={isInspectionAtLimit}
									selectLetterType={selectLetterType}
									setErrors={setErrors}
									retryAvailabilityCheck={retryAvailabilityCheck}
									reportLetters={reportLetters}
									errors={errors}
									tingkatPelanggaran={inspection?.tingkat_pelanggaran}
								/>
								<LetterDetailsForm
									isInspectionAtLimit={isInspectionAtLimit}
									isEditing={isEditing}
									currentType={currentType}
									date={date}
									setDate={setDate}
									fields={fields}
									data={data}
									errors={errors}
									updateValue={updateValue}
									Field={Field}
									inputClass={inputClass}
								/>
								<LetterEvidenceForm
									isBap={isBap}
									isEditing={isEditing}
									inspection={inspection}
									evidencePhotos={{
										existingEvidencePhotos,
										selectedExistingPhotoIds,
										selectedInspectionPhotoIndices,
										selectedEvidenceCount,
										newEvidencePhotos,
									}}
									toggleInspectionPhoto={toggleInspectionPhoto}
									toggleExistingPhoto={toggleExistingPhoto}
									addEvidencePhotos={addEvidencePhotos}
									removeEvidencePhoto={removeEvidencePhoto}
									maxPhotos={MAX_BAP_PHOTOS}
									photoError={photoError}
									inputClass={inputClass}
								/>
								{errors.id_berita_acara && <p className="text-sm text-rose-700" role="alert">{errors.id_berita_acara}</p>}

								{/* Loading form */}
								{isAvailabilityLoading && (
									<div
										className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-white/85 px-6 text-center backdrop-blur-[5px]"
										role="status"
										aria-live="polite"
									>
										<span className="sr-only">Memuat informasi surat dan memeriksa jenis yang tersedia...</span>
										<div aria-hidden="true" className="w-full max-w-md space-y-3">
											<Skeleton className="mx-auto h-6 w-44" />
											<Skeleton className="h-10 w-full rounded-lg" />
											<Skeleton className="h-10 w-5/6 rounded-lg" />
											<Skeleton className="h-24 w-full rounded-lg" />
										</div>
									</div>
								)}
							</div>

							<footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
								<button
									type="button"
									onClick={() => {
										if (isEditing) {
											resetForm();
											setActiveView('archive');
										} else {
											onClose();
										}
									}}
									disabled={isSaving}
									className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
								>
									{isEditing ? 'Kembali ke Arsip' : 'Batal'}
								</button>
								<button
									type="submit"
									disabled={
										isSaving
										|| (!isEditing && (isAvailabilityLoading || Boolean(availabilityError) || isInspectionAtLimit))
									}
									className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B3C65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#082F50] disabled:cursor-not-allowed disabled:opacity-60"
								>
									<Icon name="mail" />
									{isSaving ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : `Terbitkan ${currentType.label}`}
								</button>
							</footer>
						</form>
					)}
				</div>
				<Toast
					isOpen={Boolean(toast)}
					type={toast?.type}
					title={toast?.title}
					message={toast?.message}
					onClose={() => setToast(null)}
				/>
			</dialog>
		</>
	);
}