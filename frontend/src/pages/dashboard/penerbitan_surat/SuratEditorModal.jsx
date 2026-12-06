import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Icon from '../../../components/common/Icon.jsx';
import Toast from '../../../components/common/Toast.jsx';
import {
	createCaseLetter,
	getCaseLetters,
	getNextLetterNumber,
	updateCaseLetter,
} from '../../../services/caseLetterService.js';
import ArsipSuratKasus from './ArsipSuratKasus.jsx';
import {
	CASE_LETTER_TYPES,
	getCaseLetterFields,
	getCaseLetterType,
	MAX_CASE_LETTERS_PER_INSPECTION,
} from './caseLetterConfig.js';
import FotoSidakPreview from '../sidak_lapangan/FotoSidakPreview.jsx';

const BAP_TYPE = 'surat_berita_acara_pemeriksaan';
const MAX_BAP_PHOTOS = 5;

function inspectionDateTime(inspection) {
	const date = inspection?.tanggal_sidak
		? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' })
			.format(new Date(`${inspection.tanggal_sidak}T00:00:00`))
		: '';
	return [date, inspection?.waktu_sidak, inspection?.lokasi_sidak].filter(Boolean).join(', ');
}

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
	};

	return Object.fromEntries(
		getCaseLetterFields(type)
			.filter((field) => Object.hasOwn(values, field.name))
			.map((field) => [field.name, values[field.name]]),
	);
}

function localDate() {
	const date = new Date();
	date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
	return date.toISOString().slice(0, 10);
}

const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#0B3C65]';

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

export default function SuratEditorModal({ isOpen, inspection, onClose }) {
	const dialogRef = useRef(null);
	const titleId = useId();
	const [activeView, setActiveView] = useState('form');
	const [editingLetter, setEditingLetter] = useState(null);
	const isEditing = Boolean(editingLetter);
	const [type, setType] = useState(CASE_LETTER_TYPES[0].value);
	const typeRef = useRef(CASE_LETTER_TYPES[0].value);
	const numberRequestRef = useRef(0);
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
	const [isNumberLoading, setIsNumberLoading] = useState(false);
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
	const selectedEvidenceCount = selectedExistingPhotoIds.length + selectedInspectionPhotoIndices.length;
	const photoError = Object.entries(errors)
		.find(([field]) => (
			field === 'foto_bukti'
			|| field.startsWith('foto_bukti.')
			|| field.startsWith('foto_bukti_upload')
		))?.[1];

	const selectLetterType = useCallback((nextType, preserveCurrentData = true, autoFillNumber = true) => {
		const typeChanged = typeRef.current !== nextType;
		const hasNumberField = getCaseLetterFields(nextType).some((field) => field.name === 'nomor_surat');
		const requestId = numberRequestRef.current + 1;
		numberRequestRef.current = requestId;
		setIsNumberLoading(hasNumberField && autoFillNumber);
		typeRef.current = nextType;
		setType(nextType);
		setData((current) => ({
			...getPrefilledData(nextType, inspection),
			...(preserveCurrentData ? current : {}),
			...(typeChanged && hasNumberField ? { nomor_surat: '' } : {}),
		}));
		if (hasNumberField && autoFillNumber) {
			getNextLetterNumber(nextType)
				.then(({ nomor_surat: number }) => {
					if (numberRequestRef.current !== requestId || typeRef.current !== nextType) return;
					setData((current) => current.nomor_surat ? current : { ...current, nomor_surat: number });
				})
				.catch((error) => {
					if (numberRequestRef.current !== requestId || typeRef.current !== nextType) return;
					setToast({
						type: 'error',
						title: 'Nomor surat gagal diisi otomatis',
						message: error.response?.data?.message || 'Silakan isi nomor surat secara manual.',
					});
				})
				.finally(() => {
					if (numberRequestRef.current === requestId) setIsNumberLoading(false);
				});
		}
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

	function updateValue(name, value) {
		setData((current) => ({ ...current, [name]: value }));
		setErrors((current) => ({ ...current, [`data_surat.${name}`]: undefined }));
	}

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

	function startEditingLetter(letterToEdit) {
		setEditingLetter(letterToEdit);
		selectLetterType(letterToEdit.jenis_surat, false, false);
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

	function removeEvidencePhoto(photo) {
		setNewEvidencePhotos((current) => current.filter((item) => item !== photo));
		setErrors((current) => ({ ...current, foto_bukti: undefined }));
	}

	function retryAvailabilityCheck() {
		setLoadedInspectionId(null);
		setAvailabilityIssue(null);
		setAvailabilityReloadKey((key) => key + 1);
	}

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
					aria-busy={isAvailabilityLoading || isNumberLoading || isSaving}
					className="flex max-h-[92vh] flex-col overflow-hidden rounded-2xl bg-white"
				>
					<header className="flex items-start justify-between gap-4 border-b border-slate-100 bg-[#EFF5FF] px-5 py-4 sm:px-7">
						<div className="flex items-start gap-3">
							<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#0B3C65]">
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
							className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-[#0B3C65] disabled:opacity-50"
						>
							<Icon name="x" />
						</button>
					</header>

					<nav aria-label="Konten surat" className="flex gap-2 border-b border-slate-100 px-5 py-3 sm:px-7">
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
								{!isEditing && (
									<section className="rounded-xl border border-slate-100 p-4 sm:p-5">
										<div className="mb-5 flex justify-between flex-wrap">
											<div>
												<h3 className="font-bold text-[#163B5B] text-lg">Jenis dan Identitas Surat</h3>
												<p className="mt-1 text-xs text-slate-500">Nomor surat dibuat otomatis setelah surat disimpan.</p>
											</div>
											<p className="mt-1 text-xs font-medium text-[#0B3C65]">
												Surat untuk berita acara ini: {reportLetters.length}/{MAX_CASE_LETTERS_PER_INSPECTION}
											</p>
										</div>
										<div className="grid gap-4 sm:grid-cols-2">
											<fieldset className="sm:col-span-2">
												<legend className="mb-2 text-sm font-semibold text-[#163B5B]">Pilih Jenis Surat</legend>
												<div className="grid gap-3 md:grid-cols-2">
													{CASE_LETTER_TYPES.map((item) => {
														const isAlreadyIssued = issuedTypes.has(item.value)
															&& item.value !== editingLetter?.jenis_surat;
														const availabilityUnknown = isAvailabilityLoading || Boolean(availabilityError);

														return (
															<label
																key={item.value}
																className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${(type === item.value && !isInspectionAtLimit)
																		? 'border-[#0B3C65] bg-[#EFF5FF]'
																		: 'border-slate-200 bg-white hover:border-sky-200 hover:bg-slate-50'
																	}`}
															>
																<input
																	type="radio"
																	name="jenis_surat"
																	value={item.value}
																	checked={type === item.value && !isInspectionAtLimit}
																	disabled={
																		isAlreadyIssued
																		|| (availabilityUnknown && (!isEditing || item.value !== type))
																	}
																	onChange={() => {
																		selectLetterType(item.value);
																		setErrors((current) => ({ ...current, jenis_surat: undefined }));
																	}}
																	className="mt-1 h-4 w-4 shrink-0 accent-[#0B3C65] disabled:cursor-not-allowed"
																/>
																<span className={isAlreadyIssued ? 'opacity-50' : ''}>
																	<span className="block text-sm font-semibold text-[#163B5B]">{item.label}</span>
																	<span className="mt-1 block text-xs leading-relaxed text-slate-500">{item.description}</span>
																	{isAlreadyIssued && (
																		<span className="mt-1 block text-[11px] font-semibold text-amber-700">Sudah diterbitkan</span>
																	)}
																</span>
															</label>
														);
													})}
												</div>
												{errors.jenis_surat && <p className="mt-2 text-xs text-rose-700" role="alert">{errors.jenis_surat}</p>}
												{isAvailabilityLoading && (
													<p className="mt-2 text-xs text-slate-500" role="status">Memeriksa surat yang sudah diterbitkan...</p>
												)}
												{availabilityError && (
													<div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-rose-700" role="alert">
														<span>{availabilityError}</span>
														<button type="button" onClick={retryAvailabilityCheck} className="font-semibold underline">Coba lagi</button>
													</div>
												)}
												{!isEditing && isInspectionAtLimit && !isAvailabilityLoading && !availabilityError && (
													<p className="mt-4 text-xs font-semibold text-rose-700" role="status">
														Maksimal 6 surat sudah diterbitkan. Lakukan perubahan atau penghapusan melalui arsip surat.
													</p>
												)}
											</fieldset>
										</div>
									</section>
								)}

								{/* Tampilkan form jika surat tidak limit atau sedang proses edit */}
								{(!isInspectionAtLimit || isEditing) && (
									<section className="rounded-xl border border-slate-100 p-4 sm:p-5">
										<div className="mb-5">
											<h3 className="font-bold text-[#163B5B] text-lg">{isEditing ? 'Edit' : ''} Informasi {currentType.label}</h3>
											<p className="mt-1 text-xs text-amber-700">Beberapa input terisi otomatis, dapat diubah sebelum menerbitkan atau setelah diterbitkan.</p>
										</div>
										<div className="grid gap-4 sm:grid-cols-2">
											<label className="block">
												<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">Tanggal Surat<span className="text-rose-600"> *</span></span>
												<input
													required
													type="date"
													value={date}
													onChange={(event) => setDate(event.target.value)}
													className={inputClass}
												/>
											</label>
											{fields.map((field) => (
												<div key={field.name} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
													<Field
														field={field}
														value={data[field.name]}
														error={errors[`data_surat.${field.name}`]}
														onChange={updateValue}
													/>
												</div>
											))}
										</div>
									</section>
								)}

								{isBap && (
									<section className="rounded-xl border border-slate-100 p-4 sm:p-5">
										<div className="mb-4">
											<h3 className="font-bold text-[#163B5B]">Foto Barang Bukti</h3>
											<p className="mt-1 text-xs text-slate-500">
												Pilih foto dari berita acara atau unggah foto pengganti. Maksimal 5 foto, 10 MB per foto.
											</p>
										</div>

										{isEditing ? (
											existingEvidencePhotos.length > 0 ? (
												<div className="mb-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
													<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
														<p className="text-xs font-semibold text-slate-700">
															Foto tersimpan ({existingEvidencePhotos.length})
														</p>
														<FotoSidakPreview
															photos={existingEvidencePhotos}
															buttonLabel={`Lihat ${existingEvidencePhotos.length} foto`}
															className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-sky-700 hover:bg-slate-50"
														/>
													</div>
													<ul className="space-y-2">
														{existingEvidencePhotos.map((photo) => (
															<li key={photo.id}>
																<label className="flex items-center gap-2 text-xs text-slate-700">
																	<input
																		type="checkbox"
																		checked={selectedExistingPhotoIds.includes(photo.id)}
																		onChange={() => toggleExistingPhoto(photo.id)}
																		className="h-4 w-4 accent-[#0B3C65]"
																	/>
																	<span>Gunakan foto {photo.index + 1}</span>
																</label>
															</li>
														))}
													</ul>
												</div>
											) : (
												<p className="mb-4 text-xs text-slate-500">
													Tidak ada foto unggahan tersimpan; foto berita acara dapat dipilih di bawah.
												</p>
											)
										) : (
											(inspection?.foto_hasil ?? []).length > 0 ? (
												<div className="mb-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
													<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
														<p className="text-xs font-semibold text-slate-700">
															Foto dari berita acara ({inspection.foto_hasil.length})
														</p>
														<FotoSidakPreview
															photos={inspection.foto_hasil}
															buttonLabel={`Lihat ${inspection.foto_hasil.length} foto`}
															className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-sky-700 hover:bg-slate-50"
														/>
													</div>
													<ul className="space-y-2">
														{inspection.foto_hasil.map((photo) => (
															<li key={photo.index}>
																<label className="flex items-center gap-2 text-xs text-slate-700">
																	<input
																		type="checkbox"
																		checked={selectedInspectionPhotoIndices.includes(photo.index)}
																		onChange={() => toggleInspectionPhoto(photo.index)}
																		className="h-4 w-4 accent-[#0B3C65]"
																	/>
																	<span>Gunakan foto {photo.index + 1} dari berita acara</span>
																</label>
															</li>
														))}
													</ul>
												</div>
											) : (
												<p className="mb-4 text-xs text-slate-500">Berita acara ini belum memiliki foto.</p>
											)
										)}

										{isEditing && (inspection?.foto_hasil ?? []).length > 0 && (
											<div className="mb-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
												<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
													<p className="text-xs font-semibold text-slate-700">
														Pilih kembali foto dari berita acara ({inspection.foto_hasil.length})
													</p>
													<FotoSidakPreview
														photos={inspection.foto_hasil}
														buttonLabel={`Lihat ${inspection.foto_hasil.length} foto`}
														className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-sky-700 hover:bg-slate-50"
													/>
												</div>
												<ul className="space-y-2">
													{inspection.foto_hasil.map((photo) => (
														<li key={photo.index}>
															<label className="flex items-center gap-2 text-xs text-slate-700">
																<input
																	type="checkbox"
																	checked={selectedInspectionPhotoIndices.includes(photo.index)}
																	onChange={() => toggleInspectionPhoto(photo.index)}
																	className="h-4 w-4 accent-[#0B3C65]"
																/>
																<span>Gunakan foto {photo.index + 1} dari berita acara</span>
															</label>
														</li>
													))}
												</ul>
											</div>
										)}

										<label className="block">
											<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">Unggah foto baru</span>
											<input
												type="file"
												accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
												multiple
												disabled={selectedEvidenceCount + newEvidencePhotos.length >= MAX_BAP_PHOTOS}
												onChange={(event) => {
													const files = Array.from(event.target.files ?? []);
													event.currentTarget.value = '';
													if (files.length > 0) addEvidencePhotos(files);
												}}
												className={inputClass}
											/>
										</label>

										{newEvidencePhotos.length > 0 && (
											<ul className="mt-3 space-y-2 rounded-lg bg-[#EFF5FF] p-3 text-xs text-slate-700">
												{newEvidencePhotos.map((photo) => (
													<li key={`${photo.name}:${photo.size}:${photo.lastModified}`} className="flex items-center justify-between gap-3">
														<span className="truncate">{photo.name}</span>
														<button
															type="button"
															onClick={() => removeEvidencePhoto(photo)}
															className="shrink-0 font-semibold text-rose-700 hover:underline"
														>
															Hapus
														</button>
													</li>
												))}
											</ul>
										)}

										<p className="mt-2 text-xs text-slate-500">
											{selectedEvidenceCount + newEvidencePhotos.length}/{MAX_BAP_PHOTOS} foto dipilih.
											Foto yang tidak dicentang tidak akan disertakan.
										</p>
										{photoError && <p className="mt-2 text-xs text-rose-700" role="alert">{photoError}</p>}
									</section>
								)}

								{errors.id_berita_acara && <p className="text-sm text-rose-700" role="alert">{errors.id_berita_acara}</p>}

								{/* Loading form */}
								{(isAvailabilityLoading || isNumberLoading) && (
									<div
										className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-white/85 px-6 text-center backdrop-blur-[5px]"
										role="status"
										aria-live="polite"
									>
										<span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3C65]" />
										<span className="text-sm font-semibold text-[#163B5B]">
											{isAvailabilityLoading
												? 'Memuat informasi surat dan memeriksa jenis yang tersedia...'
												: 'Menyiapkan nomor surat...'}
										</span>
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
