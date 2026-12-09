// Menampilkan grafik perbandingan laporan berdasarkan periode.
export default function ReportTrendChart({ activeTab, data, chartPeak, chartGridLines }) {
	return (
		<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs">
			<div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
				<div>
					<h1 className="font-bold text-[#0B3C65] text-lg">Tren Laporan {activeTab}</h1>
					<p className="text-xs text-gray-600 mt-0.5">Perbandingan laporan yang masih ditangani dengan laporan selesai pada periode ini.</p>
				</div>

				<div className="flex items-center space-x-6 text-xs font-medium text-gray-600">
					<div className="flex items-center space-x-2">
						<span className="w-3 h-3 rounded bg-[#0B3C65]"></span>
						<span>Laporan Selesai</span>
					</div>
					<div className="flex items-center space-x-2">
						<span className="w-3 h-3 rounded bg-rose-600"></span>
						<span>Laporan Ditolak</span>
					</div>
					<div className="flex items-center space-x-2">
						<span className="w-3 h-3 rounded bg-gray-300"></span>
						<span>Laporan Masuk</span>
					</div>
				</div>
			</div>

			<div className="relative pt-6 pb-2">
				<div className="absolute inset-x-0 top-6 bottom-10 flex flex-col justify-between pointer-events-none">
					{chartGridLines.slice(0, 3).map((value, idx) => (
						<div key={idx} className="border-b border-dashed border-gray-100 w-full relative">
							<span className="absolute -top-3 right-0 text-[10px] text-gray-300 font-semibold">{value}</span>
						</div>
					))}
				</div>

				<div className="flex justify-between items-end h-48 px-8 relative z-10">
					{data.chart.map((item, idx) => (
						<div key={idx} className="flex flex-col items-center flex-1 h-full justify-end group">
							<div className="flex items-end justify-center space-x-1.5 w-full h-full">
								{item.masuk > 0 && (
									<div
										className="w-3.5 bg-gray-300 rounded-t-md transition-all duration-300 group-hover:bg-gray-400"
										style={{ height: `${Math.max((item.masuk / chartPeak) * 100, 4)}%` }}
										title={`Laporan Masuk: ${item.masuk}`}
									></div>
								)}
								{item.selesai > 0 && (
									<div
										className="w-3.5 bg-[#0B3C65] rounded-t-md transition-all duration-300 group-hover:bg-blue-900"
										style={{ height: `${Math.max((item.selesai / chartPeak) * 100, 4)}%` }}
										title={`Laporan Selesai: ${item.selesai}`}
									></div>
								)}
								{item.ditolak > 0 && (
									<div
										className="w-3.5 bg-rose-600 rounded-t-md transition-all duration-300 group-hover:bg-rose-900"
										style={{ height: `${Math.max((item.ditolak / chartPeak) * 100, 4)}%` }}
										title={`Laporan Ditolak: ${item.ditolak}`}
									></div>
								)}
							</div>
							<span className="text-xs font-semibold text-gray-600 mt-3">{item.label}</span>
						</div>
					))}
				</div>

				<div className="border-t border-gray-200 mt-2 flex justify-between items-center pt-2">
					<span className="text-[10px] text-transparent">0</span>
					<span className="text-[10px] text-gray-600 font-semibold">0</span>
				</div>
			</div>
		</div>
	);
}