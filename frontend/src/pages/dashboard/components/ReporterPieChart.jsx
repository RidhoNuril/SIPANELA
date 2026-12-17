import { useState } from 'react';
import Skeleton from '../../../components/common/Skeleton.jsx';

const BUCKET_COLORS = {
	mahasiswa: '#0B3C65',
	dosen: '#315EAF',
	karyawan: '#22A96B',
	lainnya: '#94A3B8',
};

// Menampilkan diagram lingkaran (donut) persentase pelapor berdasarkan kategori jabatan.
export default function ReporterPieChart({ data, periodLabel, isLoading }) {
	const [activeKey, setActiveKey] = useState(null);
	const entries = data.reporter_distribution || [];
	const total = data.reporter_total || entries.reduce((sum, entry) => sum + (entry.jumlah || 0), 0);
	const radius = 64;
	const circumference = 2 * Math.PI * radius;
	const hasData = total > 0;

	if (isLoading) {
		return (
			<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs h-full" role="status" aria-busy="true">
				<span className="sr-only">Memuat persentase pelapor...</span>
				<div className="mb-4">
					<Skeleton className="h-6 w-44" />
					<Skeleton className="mt-2 h-3 w-64 max-w-full" />
				</div>
				<div className="flex flex-col items-center gap-6 sm:flex-row">
					<Skeleton className="h-44 w-44 shrink-0 rounded-full" />
					<ul className="w-full space-y-2">
						{[0, 1, 2].map((index) => (
							<li key={index} className="flex items-center justify-between rounded-lg px-3 py-2">
								<Skeleton className="h-4 w-28" />
								<Skeleton className="h-4 w-24" />
							</li>
						))}
					</ul>
				</div>
			</div>
		);
	}

	const segments = entries
		.filter((entry) => entry.jumlah > 0)
		.reduce((result, entry) => {
			const fraction = entry.jumlah / total;
			const offset = result.length
				? result[result.length - 1].dashOffset - result[result.length - 1].dashLength
				: 0;
			return [
				...result,
				{
					...entry,
					fraction,
					color: BUCKET_COLORS[entry.key] || '#94A3B8',
					dashLength: fraction * circumference,
					dashOffset: offset,
				},
			];
		}, []);

	const hovered = activeKey ? entries.find((entry) => entry.key === activeKey) : null;

	return (
		<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs h-full">
			<div className="mb-4">
				<h2 className="font-bold text-[#0B3C65] text-lg">Persentase Pelapor</h2>
				<p className="text-xs text-gray-600 mt-1">
					Distribusi pelapor berdasarkan jabatan
					{periodLabel ? (
						<>
							{' '}pada periode <span className="font-semibold text-[#0B3C65]">{periodLabel}</span>
						</>
					) : null}
					.
				</p>
			</div>

			{!hasData ? (
				<div className="grid h-56 place-items-center rounded-xl border border-dashed border-gray-200 text-sm text-gray-500">
					Belum ada data pelapor pada periode ini.
				</div>
			) : (
				<div className="flex flex-col items-center gap-6 sm:flex-row">
					<div className="relative shrink-0">
						<svg viewBox="0 0 180 180" className="h-54 w-54 -rotate-90">
							<circle cx="90" cy="90" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="28" />
							{segments.map((segment) => (
								<circle
									key={segment.key}
									cx="90"
									cy="90"
									r={radius}
									fill="none"
									stroke={segment.color}
									strokeWidth={activeKey === segment.key ? 32 : 28}
									strokeDasharray={`${segment.dashLength} ${circumference - segment.dashLength}`}
									strokeDashoffset={segment.dashOffset}
									className="cursor-pointer transition-all duration-200"
									onMouseEnter={() => setActiveKey(segment.key)}
									onMouseLeave={() => setActiveKey(null)}
									onFocus={() => setActiveKey(segment.key)}
									onBlur={() => setActiveKey(null)}
									tabIndex={0}
									role="img"
									aria-label={`${segment.label}: ${segment.jumlah} pelapor (${segment.persentase}%)`}
								/>
							))}
						</svg>
						<div className="absolute inset-0 grid place-items-center text-center pointer-events-none">
							<div>
								<p className="text-2xl font-extrabold leading-none text-[#17314D]">
									{hovered ? `${hovered.persentase}%` : total}
								</p>
								<p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
									{hovered ? hovered.label : 'Total Pelapor'}
								</p>
							</div>
						</div>
					</div>

					<ul className="w-full space-y-2">
						{entries.map((entry) => (
							<li
								key={entry.key}
								onMouseEnter={() => setActiveKey(entry.key)}
								onMouseLeave={() => setActiveKey(null)}
								className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
									activeKey === entry.key ? 'border-[#BFD4F1] bg-[#F5F8FF]' : 'border-transparent'
								}`}
							>
								<span className="flex items-center gap-2 font-semibold text-gray-700">
									<span
										className="inline-block h-3 w-3 rounded-sm"
										style={{ backgroundColor: BUCKET_COLORS[entry.key] || '#94A3B8' }}
									/>
									{entry.label}
								</span>
								<span className="text-right text-gray-600">
									<span className="font-bold text-[#17314D]">{entry.jumlah}</span>
									{' '}pelapor ({entry.persentase}%)
								</span>
							</li>
						))}
					</ul>
				</div>
			)}
		</div>
	);
}

				