import { CASE_LETTER_TYPES, MAX_CASE_LETTERS_PER_INSPECTION } from './caseLetterConfig.js';
import Skeleton from '../../../components/common/Skeleton.jsx';

// Menampilkan pilihan jenis surat dan ketersediaan penerbitannya.
export default function LetterTypeSelector({ isEditing, type, issuedTypes, editingLetter, isAvailabilityLoading, availabilityError, isInspectionAtLimit, selectLetterType, setErrors, retryAvailabilityCheck, reportLetters, errors, tingkatPelanggaran }) {
	return (
		<>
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
									const isRecommended = item.recommendedLevels?.includes(tingkatPelanggaran);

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
												<span className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[#163B5B]">
													{item.label}
													{isRecommended && (
														<span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
															Rekomendasi
														</span>
													)}
												</span>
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
								<div className="mt-2" role="status" aria-label="Memeriksa surat yang sudah diterbitkan">
									<Skeleton className="h-3 w-52" />
								</div>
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
		</>
	);
}