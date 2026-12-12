import { Link } from 'react-router-dom';
import Icon from '../../../components/common/Icon.jsx';
import Skeleton from '../../../components/common/Skeleton.jsx';

const reportingSteps = [
	{
		number: '1',
		title: 'Penerimaan Aduan',
		description: 'Data masuk secara otomatis terenkripsi dan nomor tiket dibuat.',
		color: 'bg-[#28589A]',
	},
	{
		number: '2',
		title: 'Verifikasi Berkas',
		description: 'Validasi bukti awal dan telaah kelengkapan.',
		color: 'bg-[#28589A]',
	},
	{
		number: '3',
		title: 'Investigasi / Asesmen',
		description: 'Pemeriksaan lapangan dan koordinasi tim.',
		color: 'bg-[#D58A24]',
	},
	{
		number: '4',
		title: 'Tindakan / Selesai',
		description: 'Rekomendasi tindak lanjut dan resolusi resmi.',
		color: 'bg-[#168D63]',
	},
];

// Menampilkan ringkasan dan alur laporan untuk pelapor.
export default function ReporterDashboardPanel({ dashboardError, setReloadKey, reportStats, isLoadingReporterData, latestReport }) {
	return (
		<div className="w-full text-[#17314D]">
			<section className="relative min-h-49 overflow-hidden rounded-[11px] bg-[#0B3C65] px-6 py-7 text-white sm:px-7">
				<div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-60 border-[#BFD4F1]/10" />
				<div className="absolute bottom-32.5 right-[15%] h-72 w-72 rounded-full border-52 border-[#D3E1F5]/10" />

				<div className="relative z-10 max-w-140">
					<h1 className="text-[23px] font-extrabold leading-tight sm:text-[24px]">Selamat Datang di SIPANELA</h1>
					<p className="mt-2 max-w-full text-sm leading-[1.75] text-[#E6EEF8]">
						Pantau status laporan secara berkala, sampaikan informasi terduga
						penyalahgunaan zat/obat terlarang, serta bantu wujudkan lingkungan kampus
						bersih narkoba tanpa ragu.
					</p>
					<Link
						to="/lapor"
						className="mt-4 inline-flex h-9.75 items-center rounded-lg bg-white px-4 text-[12px] font-bold text-[#173E78] shadow-sm"
					>
						<Icon name="plus-lg" className="mr-2 text-sm" />
						Buat Laporan Baru
					</Link>
				</div>
			</section>

			{dashboardError && (
				<div className="mt-6 flex items-center justify-between rounded-[9px] border border-rose-100 bg-white px-4 py-3" role="alert">
					<p className="text-xs text-rose-700">{dashboardError}</p>
					<button
						type="button"
						onClick={() => setReloadKey((key) => key + 1)}
						className="ml-4 text-xs font-bold text-[#173E78] underline"
					>
						Coba lagi
					</button>
				</div>
			)}

			<section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{reportStats.map((stat) => (
					<div key={stat.label} className="min-h-26.75 rounded-[9px] border border-[#EDF1F4] bg-white p-6 shadow-[0_2px_6px_rgba(40,67,96,0.04)]">
						<div className="flex items-start justify-between">
							<span className="text-[12px] font-bold tracking-[0.08em] text-[#8793A2]">{stat.label}</span>
							<span className={`grid h-8 w-8 place-items-center rounded-full ${stat.iconClass}`}>
								<Icon name={stat.icon} className="text-[13px]" />
							</span>
						</div>
						<div className="mt-2 text-[26px] font-extrabold leading-none text-[#17314D]">
							{isLoadingReporterData ? <Skeleton className="h-7 w-20" /> : stat.value}
						</div>
						<p className={`mt-2 text-[12px] font-semibold flex items-center gap-2 ${stat.noteClass}`}>
							{stat.label === 'TOTAL ADUAN' && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#315EAF]" />}
							{isLoadingReporterData
								? <Skeleton className="h-3 w-24" />
								: stat.label === 'DALAM PROSES' && latestReport
									? `Tahap ${latestReport.status}`
									: stat.label === 'TOTAL ADUAN' && latestReport
										? `Laporan terakhir #${latestReport.id_laporan}`
										: stat.note}
						</p>
					</div>
				))}
			</section>

			<section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_217px]">
				<div className="rounded-[9px] border border-[#EDF1F4] bg-white p-6 shadow-[0_2px_6px_rgba(40,67,96,0.04)]">
					<h2 className="text-lg font-extrabold text-[#17314D]">Alur Penanganan Aduan Satgas P4GN POLINELA</h2>
					<p className="mt-1 text-xs leading-relaxed text-[#7E8A97]">
						Setiap laporan diklarifikasi secara objektif dan mengikuti alur protokol penanganan pelapor.
					</p>
					<div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
						{reportingSteps.map((step) => (
							<div key={step.number} className="rounded-lg border border-[#EDF1F4] px-3.5 py-3">
								<span className={`grid h-8 w-8 place-items-center rounded-[7px] text-[14px] font-extrabold text-white ${step.color}`}>{step.number}</span>
								<h3 className="mt-3 text-[14px]] font-extrabold leading-[1.35] text-[#17314D]">{step.title}</h3>
								<p className="mt-1.5 text-[12px] leading-[1.55] text-[#7E8A97]">{step.description}</p>
							</div>
						))}
					</div>
				</div>

				<aside className="rounded-[9px] border border-[#EDF1F4] bg-white p-6 shadow-[0_2px_6px_rgba(40,67,96,0.04)]">
					<div className="mb-4 flex items-start">
						<span className="mr-3 mt-0.5 grid h-7.75 w-7.75 shrink-0 place-items-center rounded-full bg-[#FFF0F2] text-[#EC6575]">
							<Icon name="telephone" className="text-[12px]" />
						</span>
						<div>
							<h2 className="text-[14px] font-extrabold leading-tight text-[#17314D]">Kontak Layanan Satgas</h2>
							<p className="mt-1 text-[12px] leading-[1.45] text-[#7E8A97]">Layanan warga pencegahan 24/7</p>
						</div>
					</div>
					<div className="flex items-start border-t border-[#EDF1F4] pt-3">
						<span className="mr-3 grid h-7.75 w-7.75 shrink-0 place-items-center rounded-full bg-[#EDF6FF] text-[#6579DA]">
							<Icon name="telephone" className="text-[12px]" />
						</span>
						<div>
							<h3 className="text-[14px] font-extrabold text-[#17314D]">Informasi Kontak Satgas</h3>
							<p className="mt-1 text-[12px] text-[#7E8A97]">(0721) 703955 / Ext. 1109</p>
						</div>
					</div>
				</aside>
			</section>
		</div>
	);
}