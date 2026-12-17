import { useState } from 'react';
import Skeleton from '../../../components/common/Skeleton.jsx';
import TrendPeriodControls from './TrendPeriodControls.jsx';
import { shiftIsoDate } from './dashboardFormatters.js';

const SERIES = [
	{ key: 'masuk', label: 'Laporan Masuk', color: 'bg-gray-300' },
	{ key: 'selesai', label: 'Laporan Selesai', color: 'bg-[#0B3C65]' },
	{ key: 'ditolak', label: 'Laporan Ditolak', color: 'bg-rose-600' },
];

// Membulatkan nilai puncak ke skala "nice" agar gridline sumbu Y selalu bilangan bulat.
function niceChartMax(peak) {
	if (peak <= 2) return 2;
	if (peak <= 5) return 5;
	if (peak <= 10) return 10;
	if (peak <= 20) return 20;
	if (peak <= 50) return 50;
	if (peak <= 100) return 100;
	if (peak <= 200) return 200;
	if (peak <= 500) return 500;
	return Math.ceil(peak / 100) * 100;
}

// Membentuk 5 interval gridline bilangan bulat dari 0 sampai max.
function buildGridLines(max) {
	return [0, 1, 2, 3, 4, 5].map((step) => Math.round((max * step) / 5));
}

// Menampilkan grafik perbandingan laporan berdasarkan periode dan kontrol filternya.
export default function ReportTrendChart({
	activeTab,
	mode,
	data,
	weekStart,
	month,
	year,
	availableYears,
	disabled,
	onWeekStartChange,
	onMonthChange,
	onYearChange,
	isLoading,
}) {
	const [hoveredIndex, setHoveredIndex] = useState(null);
	const trend = data.trend || [];
	const rawPeak = Math.max(1, ...trend.map((entry) => Math.max(entry.masuk || 0, entry.selesai || 0, entry.ditolak || 0)));
	const chartMax = niceChartMax(rawPeak);
	const gridLines = buildGridLines(chartMax).reverse();
	const periodLabel = data.period?.range_label || '';

	// Menyesuaikan tombol navigasi minggu dengan tanggal week_start yang aktif.
	const handlePrevWeek = () => onWeekStartChange(shiftIsoDate(weekStart, -7));
	const handleNextWeek = () => onWeekStartChange(shiftIsoDate(weekStart, 7));

	if (isLoading) {
		return (
			<div className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-xs" role="status" aria-busy="true">
				<span className="sr-only">Memuat tren laporan...</span>
				<div className="mb-6 flex flex-col gap-4">
					<div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
						<div>
							<Skeleton className="h-6 w-48" />
							<Skeleton className="mt-2 h-3 w-72 max-w-full" />
						</div>
						<div className="flex flex-wrap gap-5">
							<Skeleton className="h-4 w-28" />
							<Skeleton className="h-4 w-32" />
							<Skeleton className="h-4 w-28" />
						</div>
					</div>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex gap-2">
							<Skeleton className="h-9 w-9 rounded-lg" />
							<Skeleton className="h-9 w-36 rounded-lg" />
							<Skeleton className="h-9 w-9 rounded-lg" />
						</div>
						<Skeleton className="h-6 w-36 rounded-full" />
					</div>
				</div>
				<div className="flex items-end justify-between gap-2 px-2 pb-2 h-56">
					{['h-20', 'h-32', 'h-24', 'h-44', 'h-28', 'h-40', 'h-36'].map((height, index) => (
						<Skeleton key={index} className={`w-full max-w-6 rounded-t-md ${height}`} />
					))}
				</div>
			</div>
		);
	}

	return (
		<div className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-xs">
			<div className="flex flex-col gap-4 mb-6">
				<div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
					<div>
						<h1 className="font-bold text-[#0B3C65] text-lg">Tren Laporan {activeTab}</h1>
						<p className="text-xs text-gray-600 mt-1">
							Perbandingan laporan yang masih ditangani dengan laporan selesai pada periode{' '}
							<span className="font-semibold text-[#0B3C65]">{periodLabel || '—'}</span>.
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-gray-600">
						{SERIES.map((series) => (
							<div key={series.key} className="flex items-center space-x-2">
								<span className={`w-3 h-3 rounded ${series.color}`}></span>
								<span>{series.label}</span>
							</div>
						))}
					</div>
				</div>

				<div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
					<TrendPeriodControls
						mode={mode}
						weekStart={weekStart}
						month={month}
						year={year}
						availableYears={availableYears}
						disabled={disabled}
						onPrevWeek={handlePrevWeek}
						onNextWeek={handleNextWeek}
						onWeekStartChange={onWeekStartChange}
						onMonthChange={onMonthChange}
						onYearChange={onYearChange}
					/>
					{periodLabel && (
						<span className="max-w-full wrap-break-words rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-semibold text-[#315EAF]">
							{periodLabel}
						</span>
					)}
				</div>
			</div>

			{trend.length === 0 ? (
				<div className="grid h-56 place-items-center rounded-xl border border-dashed border-gray-200 text-sm text-gray-500">
					Belum ada data laporan pada periode ini.
				</div>
			) : (
			<div className="overflow-x-auto pb-1">
				<div className="min-w-140 sm:min-w-0 mt-3">
					<div className="flex">
						<div className="relative h-56 w-8 shrink-0 border-r border-r-gray-400">
							{gridLines.map((value, idx) => (
								<span
									key={idx}
									className="absolute right-2 translate-y-1/2 text-[11px] font-semibold text-gray-500"
									style={{ bottom: `${(value / chartMax) * 100}%` }}
								>
									{value}
								</span>
							))}
						</div>

						<div className="relative h-56 flex-1">
							{gridLines.map((value, idx) => (
								<div
									key={idx}
									className={`pointer-events-none absolute inset-x-0 border-b ${value !== 0 ? 'border-dashed border-gray-200' : 'border-gray-400'}`}
									style={{ bottom: `${(value / chartMax) * 100}%` }}
								/>
							))}

							<div className="relative z-10 flex h-full items-end justify-between gap-2">
								{trend.map((item, idx) => (
									<div
										key={idx}
										className="group relative flex h-full flex-1 items-end justify-center"
										onMouseEnter={() => setHoveredIndex(idx)}
										onMouseLeave={() => setHoveredIndex(null)}
									>
										{hoveredIndex === idx && (
											<div className="absolute top-0 left-1/2 z-20 mb-2 w-44 max-w-[calc(100vw-3rem)] -translate-x-1/2 rounded-lg border border-gray-200 bg-white p-2.5 shadow-lg text-left">
												<p className="text-[11px] font-bold text-[#0B3C65]">{item.range_label || item.label}</p>
												{SERIES.map((series) => (
													<p key={series.key} className="mt-0.5 flex items-center justify-between text-[11px] text-gray-600">
														<span className="flex items-center gap-1.5">
															<span className={`inline-block h-2 w-2 rounded-sm ${series.color}`} />
															{series.label}
														</span>
														<span className="font-bold text-[#17314D]">{item[series.key] ?? 0}</span>
													</p>
												))}
											</div>
										)}

										<div className="flex h-full w-full items-end justify-center space-x-1">
											{item.masuk > 0 && (
												<div
													className="w-3 bg-gray-300 rounded-t-md transition-all duration-300 group-hover:bg-gray-400"
													style={{ height: `${Math.max((item.masuk / chartMax) * 100, 4)}%` }}
												></div>
											)}
											{item.selesai > 0 && (
												<div
													className="w-3 bg-[#0B3C65] rounded-t-md transition-all duration-300 group-hover:bg-blue-900"
													style={{ height: `${Math.max((item.selesai / chartMax) * 100, 4)}%` }}
												></div>
											)}
											{item.ditolak > 0 && (
												<div
													className="w-3 bg-rose-600 rounded-t-md transition-all duration-300 group-hover:bg-rose-900"
													style={{ height: `${Math.max((item.ditolak / chartMax) * 100, 4)}%` }}
												></div>
											)}
										</div>
									</div>
								))}
							</div>
						</div>
					</div>

					<div className="mt-3 flex gap-2 pr-2">
						<div className="w-8 shrink-0" aria-hidden="true" />
						<div className="flex min-w-0 flex-1 justify-between gap-2">
							{trend.map((item, idx) => (
								<div key={idx} className="flex min-w-0 flex-1 flex-col items-center leading-tight">
									<span className="text-[11px] font-semibold text-gray-600 sm:text-xs">{item.label}</span>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
			)}
		</div>
	);
}