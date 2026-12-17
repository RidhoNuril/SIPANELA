import { useState } from 'react';
import Skeleton from '../../../components/common/Skeleton.jsx';

// Menampilkan grafik batang horizontal jumlah laporan per kategori jenis laporan.
export default function ReportCategoryChart({ data, periodLabel, isLoading }) {
	const [activeId, setActiveId] = useState(null);
	const entries = data.category_distribution || [];
	const total = entries.reduce((sum, entry) => sum + (entry.jumlah || 0), 0);
	const maxValue = Math.max(1, ...entries.map((entry) => entry.jumlah || 0));

	return (
		<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs">
			<div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
				<div>
					{isLoading ? (
						<>
											<Skeleton className="h-6 w-44" />
											<Skeleton className="mt-2 h-3 w-64 max-w-full" />
						</>
					) : (
						<>
							<h2 className="font-bold text-[#0B3C65] text-lg">Laporan per Kategori</h2>
							<p className="text-xs text-gray-600 mt-1">
								Jumlah laporan masuk untuk masing-masing kategori
								{periodLabel ? (
									<>
										{' '}pada periode <span className="font-semibold text-[#0B3C65]">{periodLabel}</span>
									</>
								) : null}
								.
							</p>
						</>
					)}
				</div>
				{isLoading ? (
					<Skeleton className="h-6 w-32 shrink-0 rounded-full" />
				) : (
					<span className="shrink-0 rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-semibold text-[#315EAF]">
						Total {total} laporan
					</span>
				)}
			</div>

			{isLoading ? (
				<ul className="space-y-4" aria-hidden="true">
					{[0, 1, 2, 3].map((index) => (
						<li key={index}>
							<div className="mb-1.5 flex items-start justify-between gap-3">
								<Skeleton className="h-4 w-36" />
								<Skeleton className="h-4 w-24" />
							</div>
							<Skeleton className="h-3 w-full rounded-full" />
						</li>
					))}
				</ul>
			) : entries.length === 0 ? (
				<div className="grid h-40 place-items-center rounded-xl border border-dashed border-gray-200 text-sm text-gray-500">
					Belum ada data kategori pada periode ini.
				</div>
			) : (
				<ul className="space-y-4">
					{entries.map((entry) => {
						const value = entry.jumlah || 0;
						const percentage = total > 0 ? (value / total) * 100 : 0;
						const width = value > 0 ? Math.max((value / maxValue) * 100, 3) : 0;
						const isActive = activeId === entry.id_jenis;

						return (
							<li
								key={entry.id_jenis}
								className="group"
								onMouseEnter={() => setActiveId(entry.id_jenis)}
								onMouseLeave={() => setActiveId(null)}
							>
								<div className="mb-1.5 flex items-start justify-between gap-3">
									<span className="text-sm font-semibold text-gray-700 wrap-break-words">{entry.nama_jenis}</span>
									<span className="shrink-0 text-sm font-bold text-[#17314D]">
										{value}
										<span className="ml-1 text-xs font-medium text-gray-500">({percentage.toFixed(1)}%)</span>
									</span>
								</div>
								<div
									className="relative h-3 w-full overflow-hidden rounded-full bg-gray-100"
									title={`${entry.nama_jenis}: ${value} laporan`}
								>
									<div
										className={`h-full rounded-full transition-all duration-300 ${isActive ? 'bg-[#315EAF]' : 'bg-[#0B3C65]'}`}
										style={{ width: `${width}%` }}
									/>
								</div>
								{isActive && (
									<p className="mt-1.5 text-[11px] text-gray-500">
										{entry.nama_jenis}: {value} laporan ({percentage.toFixed(1)}% dari total periode).
									</p>
								)}
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
