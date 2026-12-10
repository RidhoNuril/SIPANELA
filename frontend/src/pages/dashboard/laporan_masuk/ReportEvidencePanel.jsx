import Icon from '../../../components/common/Icon.jsx';
import { getReportEvidenceUrl } from '../../../services/reportService.js';

// Menampilkan lampiran bukti laporan dan kendali pratinjaunya.
export function ReportEvidencePanel({ report, onSelectImage, FormSectionTitle }) {
	return (
		<section className="rounded-xl bg-white shadow-sm p-6">
			<FormSectionTitle
				icon="image"
				title="Lampiran Bukti Foto"
				description="Dokumentasi visual kejadian terunggah"
			/>
			{report.bukti_pendukung?.length ? (
				<div className="grid gap-3 sm:grid-cols-2">
					{report.bukti_pendukung.map((evidence, index) => (
						<button
							key={evidence.id_bukti}
							type="button"
							onClick={() => {
								onSelectImage({
									src: getReportEvidenceUrl(evidence.id_bukti),
									alt: `Bukti laporan ${index + 1}`,
								});
							}}
							aria-label={`Lihat bukti laporan ${index + 1} dalam ukuran besar`}
							className="flex max-h-72 w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
						>
							<img
								crossOrigin="use-credentials"
								src={getReportEvidenceUrl(evidence.id_bukti)}
								alt={`Bukti laporan ${index + 1}`}
								className="max-h-72 w-full object-contain"
							/>
						</button>
					))}
				</div>
			) : (
				<p className="text-sm text-slate-500">Tidak ada lampiran bukti untuk laporan ini.</p>
			)}
		</section>
	);
}

// Menampilkan pratinjau bukti dalam ukuran besar beserta kendali zoom.
export function EvidenceLightbox({ selectedImage, imageZoom, setImageZoom, onClose }) {
	if (!selectedImage) return null;
	return (
		<div
			role="presentation"
			onClick={onClose}
			className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-[#082b49]/50 p-4"
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-label="Pratinjau bukti foto"
				onClick={(event) => event.stopPropagation()}
				className="relative flex max-h-full max-w-full flex-col items-center gap-3"
			>
				<button
					type="button"
					onClick={onClose}
					aria-label="Tutup pratinjau foto"
					className="absolute right-2 top-2 z-10 rounded-lg bg-black/40 p-2 text-white hover:bg-black/80 transition-colors"
				>
					<Icon name="x" />
				</button>
				<img
					crossOrigin="use-credentials"
					src={selectedImage.src}
					alt={selectedImage.alt}
					style={{ transform: `scale(${imageZoom})` }}
					className="max-h-[calc(100vh-15rem)] max-w-[calc(100vw-2rem)] rounded-lg object-contain transition-transform"
				/>
				<div className="z-10 flex items-center gap-2 rounded-lg bg-white p-2 shadow-lg">
					<button
						type="button"
						onClick={() => setImageZoom((zoom) => Math.max(1, zoom - 0.5))}
						disabled={imageZoom <= 1}
						aria-label="Perkecil foto"
						className="rounded px-3 py-1 text-lg font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
					>
						−
					</button>
					<span className="min-w-12 text-center text-sm text-slate-600">
						{Math.round(imageZoom * 100)}%
					</span>
					<button
						type="button"
						onClick={() => setImageZoom((zoom) => Math.min(2, zoom + 0.5))}
						disabled={imageZoom >= 2}
						aria-label="Perbesar foto"
						className="rounded px-3 py-1 text-lg font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
					>
						+
					</button>
				</div>
			</div>
		</div>
	);
}