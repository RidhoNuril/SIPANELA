import Icon from '../../../components/common/Icon.jsx';
import { MONTH_NAMES, formatWeekRangeLabel } from './dashboardFormatters.js';

// Menampilkan kontrol filter periode sesuai mode grafik yang aktif (harian, mingguan, bulanan).
export default function TrendPeriodControls({
	mode,
	weekStart,
	month,
	year,
	availableYears,
	disabled,
	onPrevWeek,
	onNextWeek,
	onWeekStartChange,
	onMonthChange,
	onYearChange,
}) {
	if (mode === 'daily') {
		return (
			<div className="flex min-w-0 flex-wrap items-center gap-2">
				<button
					type="button"
					onClick={onPrevWeek}
					disabled={disabled}
					aria-label="Minggu sebelumnya"
					className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white text-[#0B3C65] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Icon name="chevron-left" className="text-sm" />
				</button>

				<label className="relative min-w-0">
					<span className="sr-only">Pilih minggu</span>
					<input
						type="date"
						value={weekStart}
						onChange={(event) => onWeekStartChange(event.target.value)}
						disabled={disabled}
						className="h-9 max-w-full rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 outline-none focus:border-[#0B3C65] disabled:cursor-not-allowed disabled:opacity-60"
					/>
				</label>

				<button
					type="button"
					onClick={onNextWeek}
					disabled={disabled}
					aria-label="Minggu berikutnya"
					className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white text-[#0B3C65] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Icon name="chevron-right" className="text-sm" />
				</button>

				<span className="ml-1 min-w-0 wrap-break-words text-xs font-semibold text-gray-600">
					{formatWeekRangeLabel(weekStart)}
				</span>
			</div>
		);
	}

	const years = availableYears?.length ? availableYears : [year];
	const yearOptions = years.includes(year) ? years : [year, ...years];

	if (mode === 'weekly') {
		return (
			<div className="flex min-w-0 flex-wrap items-center gap-2">
				<label className="relative min-w-0">
					<span className="sr-only">Pilih bulan</span>
					<select
						value={month}
						onChange={(event) => onMonthChange(Number(event.target.value))}
						disabled={disabled}
						className="h-9 max-w-full rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 outline-none focus:border-[#0B3C65] disabled:cursor-not-allowed disabled:opacity-60"
					>
						{MONTH_NAMES.map((name, index) => (
							<option key={name} value={index + 1}>{name}</option>
						))}
					</select>
				</label>

				<label className="relative min-w-0">
					<span className="sr-only">Pilih tahun</span>
					<select
						value={year}
						onChange={(event) => onYearChange(Number(event.target.value))}
						disabled={disabled}
						className="h-9 max-w-full rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 outline-none focus:border-[#0B3C65] disabled:cursor-not-allowed disabled:opacity-60"
					>
						{yearOptions.map((option) => (
							<option key={option} value={option}>{option}</option>
						))}
					</select>
				</label>
			</div>
		);
	}

	return (
		<div className="flex min-w-0 flex-wrap items-center gap-2">
			<label className="relative min-w-0">
				<span className="sr-only">Pilih tahun</span>
				<select
					value={year}
					onChange={(event) => onYearChange(Number(event.target.value))}
					disabled={disabled}
					className="h-9 max-w-full rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 outline-none focus:border-[#0B3C65] disabled:cursor-not-allowed disabled:opacity-60"
				>
					{yearOptions.map((option) => (
						<option key={option} value={option}>{option}</option>
					))}
				</select>
			</label>
		</div>
	);
}
