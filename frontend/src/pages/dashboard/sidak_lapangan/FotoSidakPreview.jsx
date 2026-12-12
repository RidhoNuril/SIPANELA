import { useEffect, useState } from 'react';
import Icon from '../../../components/common/Icon.jsx';
import Skeleton from '../../../components/common/Skeleton.jsx';
import { getFieldInspectionPhoto } from '../../../services/fieldInspectionService.js';

// Membuka galeri foto sidak dengan navigasi dan kendali keyboard.
export default function FotoSidakPreview({ photos = [], buttonLabel = 'Lihat foto', className = '' }) {
	// Menyimpan status pratinjau dan indeks foto yang sedang ditampilkan.
	const [isOpen, setIsOpen] = useState(false);
	const [activeIndex, setActiveIndex] = useState(0);
	const [previewSession, setPreviewSession] = useState(0);
	const [loadedPhoto, setLoadedPhoto] = useState(null);
	const [failedRequest, setFailedRequest] = useState('');
	const currentPhoto = photos[activeIndex];
	const currentUrl = currentPhoto?.url ?? '';
	const requestKey = `${currentUrl}:${previewSession}`;

	useEffect(() => {
		if (!isOpen || !currentUrl) return undefined;

		let isActive = true;
		let objectUrl = '';

		getFieldInspectionPhoto(currentUrl)
			.then((photo) => {
				if (!photo.type.startsWith('image/')) {
					throw new Error('Respons foto tidak valid.');
				}

				objectUrl = URL.createObjectURL(photo);
				if (isActive) {
					setLoadedPhoto({ requestKey, url: objectUrl });
					setFailedRequest('');
				} else {
					URL.revokeObjectURL(objectUrl);
				}
			})
			.catch(() => {
				if (isActive) setFailedRequest(requestKey);
			});

		return () => {
			isActive = false;
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [currentUrl, isOpen, requestKey]);

	useEffect(() => {
		if (!isOpen) return undefined;

		// Menangani tombol keyboard untuk navigasi atau penutupan dialog.
		function handleKeyDown(event) {
			if (event.key === 'Escape') {
				setIsOpen(false);
			} else if (photos.length > 1 && event.key === 'ArrowRight') {
				setActiveIndex((index) => (index + 1) % photos.length);
			} else if (photos.length > 1 && event.key === 'ArrowLeft') {
				setActiveIndex((index) => (index - 1 + photos.length) % photos.length);
			}
		}

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [isOpen, photos.length]);

	// Membuka pratinjau dari foto pertama pada sesi tampilan yang baru.
	function openPreview() {
		setPreviewSession((session) => session + 1);
		setIsOpen(true);
	}

	// Berpindah ke foto sebelumnya dengan perulangan ke foto terakhir.
	function showPrevious() {
		setActiveIndex((index) => (index - 1 + photos.length) % photos.length);
	}

	// Berpindah ke foto berikutnya dengan perulangan kembali ke foto pertama.
	function showNext() {
		setActiveIndex((index) => (index + 1) % photos.length);
	}

	const isLoading = isOpen && loadedPhoto?.requestKey !== requestKey && failedRequest !== requestKey;

	return (
		<>
			<button
				type="button"
				disabled={photos.length === 0}
				onClick={openPreview}
				className={className}
			>
				{buttonLabel}
			</button>
			{isOpen && (
				<div
					role="dialog"
					aria-modal="true"
					aria-label="Preview foto hasil sidak"
					onClick={(event) => {
						if (event.target === event.currentTarget) setIsOpen(false);
					}}
					className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/90 p-4"
				>
					<div className="relative flex max-h-full w-full max-w-6xl flex-col items-center">
						<div className="mb-4 flex w-full items-center justify-between text-white">
							<p className="text-sm font-medium">
								{photos.length > 1 ? `Foto ${activeIndex + 1} dari ${photos.length}` : 'Foto hasil sidak'}
							</p>
							<button
								type="button"
								onClick={() => setIsOpen(false)}
								aria-label="Tutup preview foto"
								className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
							>
								<Icon name="x-lg" className="h-5 w-5" />
							</button>
						</div>
						<div className="flex min-h-64 w-full flex-1 items-center justify-center gap-3">
							{photos.length > 1 && (
								<button
									type="button"
									onClick={showPrevious}
									aria-label="Foto sebelumnya"
									className="shrink-0 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
								>
									<Icon name="chevron-left" className="h-6 w-6" />
								</button>
							)}
							<div className="flex min-h-64 flex-1 items-center justify-center">
								{loadedPhoto?.requestKey === requestKey ? (
									<img
										src={loadedPhoto.url}
										alt={`Foto hasil sidak ${activeIndex + 1}`}
										className="max-h-[78vh] max-w-full rounded-lg object-contain"
									/>
								) : failedRequest === requestKey ? (
									<p className="text-sm text-white" role="alert">Foto gagal dimuat. Tutup lalu coba lagi.</p>
								) : isLoading ? (
									<div role="status" aria-label="Memuat foto" aria-busy="true" className="flex min-h-64 w-full items-center justify-center">
										<span className="sr-only">Memuat foto...</span>
										<Skeleton className="aspect-video max-h-[78vh] w-full max-w-3xl rounded-lg" />
									</div>
								) : null}
							</div>
							{photos.length > 1 && (
								<button
									type="button"
									onClick={showNext}
									aria-label="Foto berikutnya"
									className="shrink-0 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
								>
									<Icon name="chevron-right" className="h-6 w-6" />
								</button>
							)}
						</div>
					</div>
				</div>
			)}
		</>
	);
}