import FotoSidakPreview from '../sidak_lapangan/FotoSidakPreview.jsx';

// Mengelola pemilihan foto bukti untuk surat berita acara pemeriksaan.
export default function LetterEvidenceForm({ isBap, isEditing, inspection, evidencePhotos, toggleInspectionPhoto, toggleExistingPhoto, addEvidencePhotos, removeEvidencePhoto, maxPhotos, photoError, inputClass }) {
	const {
		existingEvidencePhotos,
		selectedExistingPhotoIds,
		selectedInspectionPhotoIndices,
		selectedEvidenceCount,
		newEvidencePhotos,
	} = evidencePhotos;
	const MAX_BAP_PHOTOS = maxPhotos;

	return (
		<>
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
		</>
	);
}