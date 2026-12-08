import Icon from '../../../components/common/Icon';
import FotoSidakPreview from './FotoSidakPreview.jsx';

const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5';

// Memilih, meninjau, dan menghapus foto pendukung berita acara sidak.
export default function FormFotoSidak({
	availablePhotoSlots,
	errors,
	existingPhotos,
	newPhotos,
	onRemoveNewPhoto,
	onSelectPhotos,
	onTogglePhotoRemoval,
	photoIdentity,
	remainingPhotoSlots,
	removedPhotoIndices,
}) {
	const photoRemovalError = Object.entries(errors)
		.find(([field]) => field === 'foto_hasil_hapus' || field.startsWith('foto_hasil_hapus.'))?.[1]?.[0];

	return (
		<section className="rounded-xl bg-white p-5 shadow-sm sm:p-6">
			<div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
				<span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#EFF5FF] text-[#0B3C65]">
					<Icon name="image" />
				</span>
				<div>
					<h3 className="text-lg font-bold text-[#163B5B]">Foto Hasil Sidak</h3>
					<p className="mt-0.5 text-xs text-slate-500">Dokumentasi visual hasil pemeriksaan lapangan</p>
				</div>
			</div>

			<div className="space-y-4">
				<label htmlFor="foto_hasil" className="block">
					<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">
						Pilih foto (maksimal {remainingPhotoSlots} tambahan; JPG/PNG/WEBP/HEIC/HEIF, 10 MB per foto)
					</span>
					<input
						id="foto_hasil"
						type="file"
						accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
						multiple
						disabled={availablePhotoSlots === 0}
						onChange={(event) => {
							const selectedPhotos = Array.from(event.target.files ?? []);
							event.currentTarget.value = '';
							if (selectedPhotos.length > 0) onSelectPhotos(selectedPhotos);
						}}
						className={inputClass}
					/>
				</label>

				{errors.foto_hasil?.length > 0 && (
					<p className="text-xs text-rose-700" role="alert">{errors.foto_hasil[0]}</p>
				)}

				<div className="space-y-1 text-xs leading-relaxed text-slate-500">
					<p>Pilih beberapa foto sekaligus dengan Ctrl (Windows/Linux) atau Command (Mac), atau Shift untuk memilih rentang. Membuka pemilih berkas lagi akan menambahkan foto ke antrean.</p>
					<p>Foto lama yang ditandai akan dihapus saat disimpan. Maksimal 5 foto dapat dipertahankan atau ditambahkan.</p>
					<p>{remainingPhotoSlots === 0
						? 'Batas maksimal 5 foto tercapai; tandai foto lama untuk dihapus jika ingin menggantinya.'
						: `Sisa slot foto baru: ${availablePhotoSlots}. Foto diunggah setelah tombol Simpan ditekan.`}</p>
				</div>

				{existingPhotos.length > 0 && (
					<div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-xs font-semibold text-slate-700">
								Foto tersimpan ({existingPhotos.length})
							</p>
							<FotoSidakPreview
								photos={existingPhotos}
								buttonLabel={`Lihat ${existingPhotos.length} foto`}
								className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-sky-700 hover:bg-slate-50"
							/>
						</div>
						<ul className="mt-3 space-y-2">
							{existingPhotos.map((photo) => {
								const isMarkedForRemoval = removedPhotoIndices.includes(photo.index);
								return (
									<li
										key={photo.index}
										className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs ${isMarkedForRemoval ? 'border-rose-200 bg-rose-50' : 'border-slate-200 bg-white'}`}
									>
										<span className={isMarkedForRemoval ? 'text-rose-700 line-through' : 'text-slate-700'}>
											Foto {photo.index + 1}{isMarkedForRemoval ? ' — akan dihapus saat disimpan' : ''}
										</span>
										<button
											type="button"
											onClick={() => onTogglePhotoRemoval(photo.index)}
											className={`shrink-0 font-semibold hover:underline ${isMarkedForRemoval ? 'text-[#0B3C65]' : 'text-rose-700'}`}
										>
											{isMarkedForRemoval ? 'Batalkan' : 'Tandai hapus'}
										</button>
									</li>
								);
							})}
						</ul>
						{photoRemovalError && <p className="mt-2 text-xs text-rose-700" role="alert">{photoRemovalError}</p>}
					</div>
				)}

				<div className="rounded-lg bg-[#EFF5FF] p-3" aria-live="polite">
					<p className="text-xs font-semibold text-slate-700">
						{newPhotos.length ? `${newPhotos.length} foto baru dipilih:` : 'Belum ada foto baru dipilih.'}
					</p>
					{newPhotos.length > 0 && (
						<ul className="mt-2 space-y-1 text-xs text-slate-600">
							{newPhotos.map((photo) => (
								<li key={photoIdentity(photo)} className="flex items-center justify-between gap-3">
									<span className="truncate">{photo.name}</span>
									<button
										type="button"
										onClick={() => onRemoveNewPhoto(photo)}
										className="shrink-0 font-semibold text-rose-700 hover:underline"
									>
										Hapus
									</button>
								</li>
							))}
						</ul>
					)}
				</div>
			</div>
		</section>
	);
}