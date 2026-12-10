import Icon from '../../../components/common/Icon.jsx';

// Menampilkan pengaturan thumbnail dan visibilitas artikel.
export default function ArticlePublishingSidebar({ isEditing, article, thumbnail, setThumbnail, fieldErrors, setFieldErrors, canSetVisibility, visibility, setVisibility }) {
	return (
		<aside className="space-y-5">
			<section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
				<label htmlFor="thumbnail-artikel" className="flex items-center justify-between text-sm font-semibold text-[#0B3C65]">
					Thumbnail {!isEditing && <span className="text-rose-500">*</span>}
				</label>
				<label
					htmlFor="thumbnail-artikel"
					className="mt-3 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-sky-300 bg-slate-50 px-4 py-4 text-center transition hover:bg-sky-50"
				>
					<span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-lg text-sky-700">
						<Icon name="cloud-arrow-up" />
					</span>
					{isEditing && article?.image && !thumbnail && (
						<img
							src={article.image}
							alt={`Thumbnail ${article.judul}`}
							crossOrigin="use-credentials"
							className="mb-2 max-h-24 rounded-md object-contain"
						/>
					)}
					<span className="text-xs font-semibold text-[#0B3C65]">
						{thumbnail?.name ?? (isEditing ? 'Ganti thumbnail (opsional)' : 'Tarik berkas ke sini, atau telusuri')}
					</span>
					{isEditing && article?.image && !thumbnail && (
						<span className="mt-1 text-[11px] text-slate-500">Thumbnail saat ini sudah tersedia</span>
					)}
					<span className="mt-1 text-[11px] leading-4 text-slate-500">Format: JPG, PNG, atau WEBP<br />(Maks. 5MB, rasio ideal 16:9)</span>
				</label>
				<input
					id="thumbnail-artikel"
					name="thumbnail"
					type="file"
					required={!isEditing}
					accept="image/jpeg,image/png,image/webp"
					onChange={(event) => {
						setThumbnail(event.target.files?.[0] ?? null);
						setFieldErrors((current) => ({ ...current, thumbnail: undefined }));
					}}
					className="sr-only"
				/>
				{fieldErrors.thumbnail?.[0] && <p role="alert" className="mt-2 text-xs text-rose-600">{fieldErrors.thumbnail[0]}</p>}
			</section>

			{canSetVisibility && (
				<>
					<fieldset className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
						<h1 className="px-1 text-sm font-semibold mb-5 text-[#0B3C65]">Visibilitas</h1>
						<div className="mt-2 space-y-2">
							{[
								{ value: 'publik', title: 'Publik (Semua Civitas & Terbuka)', description: 'Dapat diakses oleh publik luas dan indeks mesin pencari.' },
								{ value: 'privasi', title: 'Privasi', description: 'Memerlukan autentikasi akun POLINELA untuk membaca.' },
							].map((option) => (
								<label key={option.value} className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-3">
									<input
										type="radio"
										name="visibility"
										value={option.value}
										checked={visibility === option.value}
										onChange={(event) => {
											setVisibility(event.target.value);
											setFieldErrors((current) => ({ ...current, visibility: undefined }));
										}}
										className="mt-0.5 accent-[#0B3C65]"
									/>
									<span>
										<span className="block text-xs font-semibold text-slate-700">{option.title}</span>
										<span className="mt-1 block text-[11px] leading-4 text-slate-500">{option.description}</span>
									</span>
								</label>
							))}
						</div>
					</fieldset>
					{fieldErrors.visibility?.[0] && <p role="alert" className="text-xs text-rose-600">{fieldErrors.visibility[0]}</p>}
				</>
			)}
		</aside>
	);
}