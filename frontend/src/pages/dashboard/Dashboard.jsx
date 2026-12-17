import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/common/DashboardLayout';
import Icon from '../../components/common/Icon';
import { useAuth } from '../../contexts/authContext.js';
import { getMyLatestReport } from '../../services/reportService.js';
import { getSatisfactionSurveys } from '../../services/surveyService.js';
import Skeleton from '../../components/common/Skeleton.jsx';
import ReportTrendChart from './components/ReportTrendChart.jsx';
import ReporterDashboardPanel from './components/ReporterDashboardPanel.jsx';
import ReporterPieChart from './components/ReporterPieChart.jsx';
import ReportCategoryChart from './components/ReportCategoryChart.jsx';
import { getMondayIso, parseIsoDate } from './components/dashboardFormatters.js';
import {
	getDashboardStatistics,
	getDashboardAssignees,
	DASHBOARD_PERIODS,
	DASHBOARD_MODE_BY_TAB,
	EMPTY_DASHBOARD_STATISTICS,
} from '../../services/dashboardService.js';

const emptyReportStats = [
	{
		label: 'TOTAL ADUAN',
		value: 0,
		icon: 'clipboard-list',
		iconClass: 'bg-[#EAF1FF] text-[#315EAF]',
		note: 'Laporan terakhir akun ini',
		noteClass: 'text-[#315EAF]',
	},
	{
		label: 'DALAM PROSES',
		value: 0,
		icon: 'clock',
		iconClass: 'bg-[#FFF6E8] text-[#D08A16]',
		note: 'Tahap investigasi',
		noteClass: 'text-[#CB7C13]',
	},
	{
		label: 'LAPORAN SELESAI',
		value: 0,
		icon: 'circle-check-outline',
		iconClass: 'bg-[#EAF9F2] text-[#22A96B]',
		note: 'Tuntas Ditangani',
		noteClass: 'text-[#1C9B61]',
	},
	{
		label: 'LAPORAN DITOLAK',
		value: 0,
		icon: 'x',
		iconClass: 'bg-rose-100 text-rose-600',
		note: 'Laporan Ditolak',
		noteClass: 'text-rose-600',
	},
	{
		label: 'SURVEY KEPUASAN',
		value: 0,
		icon: 'verified-badge',
		iconClass: 'bg-[#EEF0FF] text-[#5C75D8]',
		note: 'Menunggu Ulasan',
		noteClass: 'text-[#536EC8]',
	},
];



// Menampilkan ringkasan dashboard sesuai peran pengguna.
function Dashboard() {
	const { user } = useAuth();
	// Menyimpan statistik dashboard dan pesan kesalahan dari pemuatan data.
	const [reportStats, setReportStats] = useState(emptyReportStats);
	const [dashboardError, setDashboardError] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [latestReport, setLatestReport] = useState(null);
	const [isLoadingReporterData, setIsLoadingReporterData] = useState(false);
	const [activeTab, setActiveTab] = useState('Harian');
	const [data, setData] = useState(EMPTY_DASHBOARD_STATISTICS);
	const [isLoadingStaffData, setIsLoadingStaffData] = useState(false);
	const [staffDashboardError, setStaffDashboardError] = useState('');
	const [assignees, setAssignees] = useState([]);
	const [weekStart, setWeekStart] = useState(() => getMondayIso(new Date()));
	const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth() + 1);
	const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());

	useEffect(() => {
		let isActive = true;

		// Memuat statistik staf hanya untuk peran superadmin dan petugas.
		async function loadStaffDashboard() {
			if (!['superadmin', 'petugas'].includes(user?.role)) return;

			setIsLoadingStaffData(true);
			setStaffDashboardError('');

			try {
				const mode = DASHBOARD_MODE_BY_TAB[activeTab] || 'daily';
				const filters = { mode, weekStart, month: selectedMonth, year: selectedYear };
				const requests = [getDashboardStatistics(filters)];
				if (user.role === 'superadmin') requests.push(getDashboardAssignees());
				const [statistics, users = []] = await Promise.all(requests);
				if (!isActive) return;

				setData({ ...EMPTY_DASHBOARD_STATISTICS, ...statistics });
				setAssignees(users);
			} catch (error) {
				if (isActive) {
					setStaffDashboardError(error.response?.data?.message || 'Gagal memuat data dashboard.');
					setData(EMPTY_DASHBOARD_STATISTICS);
				}
			} finally {
				if (isActive) setIsLoadingStaffData(false);
			}
		}

		loadStaffDashboard();

		return () => {
			isActive = false;
		};
	}, [activeTab, weekStart, selectedMonth, selectedYear, reloadKey, user?.role]);

	useEffect(() => {
		let isActive = true;

		// Memuat ringkasan dashboard sesuai peran dan mencegah pembaruan setelah halaman ditinggalkan.
		async function loadDashboardData() {
			setDashboardError('');

			if (user?.role !== 'pelapor') {
				return;
			}

			setIsLoadingReporterData(true);

			try {
				const [reportResponse, surveys] = await Promise.all([
					getMyLatestReport(),
					getSatisfactionSurveys(),
				]);

				if (!isActive) return;

				const summary = reportResponse.summary || {};
				const waitingSurveys = surveys.filter((survey) => survey.sudahDiisi === false).length;
				const latest = reportResponse.report || null;

				setLatestReport(latest);

				setReportStats([
					{ ...emptyReportStats[0], value: summary.total ?? 0 },
					{ ...emptyReportStats[1], value: summary.in_process ?? 0 },
					{ ...emptyReportStats[2], value: summary.completed ?? 0 },
					{ ...emptyReportStats[3], value: summary.denied ?? 0 },
					{ ...emptyReportStats[4], value: waitingSurveys },
				]);
			} catch (error) {
				if (isActive) {
					setDashboardError(error.response?.data?.message || 'Gagal memuat data dashboard.');
					setLatestReport(null);
					setReportStats(emptyReportStats);
				}
			} finally {
				if (isActive) setIsLoadingReporterData(false);
			}
		}

		loadDashboardData();

		return () => {
			isActive = false;
		};
	}, [reloadKey, user?.role]);

	const activeMode = DASHBOARD_MODE_BY_TAB[activeTab] || 'daily';

	// Menormalkan tanggal pilihan pengguna ke hari Senin pada minggu tersebut.
	const handleWeekStartChange = (value) => {
		if (value) setWeekStart(getMondayIso(parseIsoDate(value)));
	};
	const handleMonthChange = (value) => setSelectedMonth(value);
	const handleYearChange = (value) => setSelectedYear(value);

	return (
		<DashboardLayout>

			{(user?.role == 'superadmin' || user?.role == 'petugas') && (
				<>
					<section className="relative min-h-49 overflow-hidden rounded-[11px] bg-[#0B3C65] px-6 py-7 mb-5 text-white sm:px-7">
						<div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-60 border-[#BFD4F1]/10" />
						<div className="absolute bottom-32.5 right-[15%] h-72 w-72 rounded-full border-52 border-[#D3E1F5]/10" />

						<div className="relative z-10 max-w-140">
							<h1 className="text-[23px] font-extrabold leading-tight sm:text-[24px]">Selamat Datang di SIPANELA</h1>
							<p className="mt-2 max-w-full text-sm leading-[1.75] text-[#E6EEF8]">
								Kelola dan verifikasi seluruh laporan masuk secara menyeluruh, koordinasikan tindak lanjut penanganan penyalahgunaan zat/obat terlarang, serta kendalikan sistem demi mewujudkan lingkungan kampus bersih narkoba.
							</p>
						</div>
					</section>
					<div className="flex flex-col md:flex-row md:items-center justify-end mb-8 gap-4">
						{/* Timeframe Selector Pill */}
						<div className="bg-white p-1 rounded-xl border border-gray-200 shadow-xs flex items-center space-x-1 self-start md:self-auto">
							{DASHBOARD_PERIODS.map((tab) => (
								<button
									key={tab}
									onClick={() => setActiveTab(tab)}
									disabled={isLoadingStaffData}
									className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60 ${activeTab === tab ? 'bg-[#0B3C65] text-white' : 'bg-transparent text-gray-600 hover:bg-gray-50'
										}`}
								>
									{tab}
								</button>
							))}
						</div>
					</div>

					{staffDashboardError && (
						<div className="mb-6 flex items-center justify-between rounded-xl border border-rose-100 bg-white p-4" role="alert">
							<p className="text-sm text-rose-700">{staffDashboardError}</p>
							<button type="button" onClick={() => setReloadKey((key) => key + 1)} className="ml-4 text-sm font-semibold text-[#0B3C65] underline">
								Coba lagi
							</button>
						</div>
					)}

					{isLoadingStaffData ? (
						<div role="status" aria-label="Memuat statistik laporan" aria-busy="true">
							<span className="sr-only">Memuat statistik laporan...</span>
							<div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
								{[
									{ label: 'TOTAL LAPORAN MASUK', icon: 'box-arrow-in-down', iconClass: 'bg-blue-50 text-blue-600' },
									{ label: 'TOTAL LAPORAN SELESAI', icon: 'check-circle-fill', iconClass: 'bg-emerald-50 text-emerald-600' },
									{ label: 'TOTAL LAPORAN DITOLAK', icon: 'x', iconClass: 'bg-rose-50 text-rose-600' },
									{ label: 'TOTAL KESELURUHAN LAPORAN', icon: 'exclamation-triangle-fill', iconClass: 'bg-amber-50 text-amber-600' },
								].map((card) => (
									<div key={card.label} className="relative flex min-h-36 flex-col justify-between overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-xs">
										<div className="flex items-start justify-between">
											<span className="text-xs font-bold tracking-wider text-gray-600">{card.label}</span>
											<div className={`flex h-8 w-8 items-center justify-center rounded-full ${card.iconClass}`}>
												<Icon name={card.icon} />
											</div>
										</div>
										<div className="mt-6">
											<Skeleton className="h-10 w-20" />
										</div>
									</div>
								))}
							</div>
							<ReportTrendChart
								activeTab={activeTab}
								mode={activeMode}
								data={data}
								weekStart={weekStart}
								month={selectedMonth}
								year={selectedYear}
								availableYears={data.available_years}
								disabled
								isLoading
								onWeekStartChange={handleWeekStartChange}
								onMonthChange={handleMonthChange}
								onYearChange={handleYearChange}
							/>

							<div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
								<ReporterPieChart data={data} periodLabel={data.period?.range_label} isLoading />
								<ReportCategoryChart data={data} periodLabel={data.period?.range_label} isLoading />
							</div>
						</div>
					) : (
					<>
					{/* Metric Cards Grid */}
					<div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
						{/* Card 1 */}
						<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs relative overflow-hidden flex flex-col justify-between">
							<div className="flex justify-between items-start">
								<span className="text-xs font-bold text-gray-600 tracking-wider">TOTAL LAPORAN MASUK</span>
								<div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
									<Icon name="box-arrow-in-down" />
								</div>
							</div>
							<div className="mt-6">
								<span className="text-4xl font-semibold text-[#0B3C65]">{data.cards.masuk}</span>
							</div>
						</div>

						{/* Card 2 */}
						<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs relative overflow-hidden flex flex-col justify-between">
							<div className="flex justify-between items-start">
								<span className="text-xs font-bold text-gray-600 tracking-wider">TOTAL LAPORAN SELESAI</span>
								<div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
									<Icon name="check-circle-fill" />
								</div>
							</div>
							<div className="mt-6">
								<span className="text-4xl font-semibold text-[#0B3C65]">{data.cards.selesai}</span>
							</div>
						</div>

						{/* Card 3 */}
						<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs relative overflow-hidden flex flex-col justify-between">
							<div className="flex justify-between items-start">
								<span className="text-xs font-bold text-gray-600 tracking-wider">TOTAL LAPORAN DITOLAK</span>
								<div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
									<Icon name="x" />
								</div>
							</div>
							<div className="mt-6">
								<span className="text-4xl font-semibold text-[#0B3C65]">{data.cards.ditolak}</span>
							</div>
						</div>

						{/* Card 4 */}
						<div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-xs relative overflow-hidden flex flex-col justify-between">
							<div className="flex justify-between items-start">
								<span className="text-xs font-bold text-gray-600 tracking-wider">TOTAL KESELURUHAN LAPORAN</span>
								<div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
									<Icon name="exclamation-triangle-fill" />
								</div>
							</div>
							<div className="mt-6">
								<span className="text-4xl font-semibold text-[#0B3C65]">{data.cards.total}</span>
							</div>
						</div>
					</div>

					<ReportTrendChart
						activeTab={activeTab}
						mode={activeMode}
						data={data}
						weekStart={weekStart}
						month={selectedMonth}
						year={selectedYear}
						availableYears={data.available_years}
						disabled={isLoadingStaffData}
						isLoading={isLoadingStaffData}
						onWeekStartChange={handleWeekStartChange}
						onMonthChange={handleMonthChange}
						onYearChange={handleYearChange}
					/>

					<div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
						<ReporterPieChart data={data} periodLabel={data.period?.range_label} isLoading={isLoadingStaffData} />
						<ReportCategoryChart data={data} periodLabel={data.period?.range_label} isLoading={isLoadingStaffData} />
					</div>
					</>
					)}
				</>
			)}

			{user?.role == 'pelapor' && (
				<ReporterDashboardPanel
					dashboardError={dashboardError}
					setReloadKey={setReloadKey}
					reportStats={reportStats}
					isLoadingReporterData={isLoadingReporterData}
					latestReport={latestReport}
				/>
			)}
		</DashboardLayout>
	);
}

export default Dashboard;