import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/common/DashboardLayout';
import Icon from '../../components/common/Icon';
import { getMyLatestReport } from '../../services/reportService.js';
import ReportStatus from './components/ReportStatus.jsx';

// Memuat dan menampilkan status laporan terbaru milik pelapor.
export default function Status() {
	// Menyimpan laporan pelapor dan status pemuatan datanya.
	const [report, setReport] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState('');

	useEffect(() => {
		let isActive = true;

		getMyLatestReport()
			.then((response) => {
				if (isActive) setReport(response.report);
			})
			.catch((error) => {
				if (isActive) {
					setErrorMessage(error.response?.data?.message || 'Gagal memuat status laporan.');
				}
			})
			.finally(() => {
				if (isActive) setIsLoading(false);
			});

		return () => {
			isActive = false;
		};
	}, []);

	// Memuat ulang status laporan setelah permintaan sebelumnya gagal.
	async function retryLoadReport() {
		setIsLoading(true);
		setErrorMessage('');

		try {
			const response = await getMyLatestReport();
			setReport(response.report);
		} catch (error) {
			setErrorMessage(error.response?.data?.message || 'Gagal memuat status laporan.');
		} finally {
			setIsLoading(false);
		}
	}

	const content = isLoading ? (
		<p className="rounded-xl border border-slate-100 bg-white p-6 text-sm text-slate-600 flex items-center gap-2" role="status">
			<span className="h-5 w-5 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3C65]" />
			Memuat status laporan...
		</p>
	) : errorMessage ? (
		<div className="rounded-xl border border-rose-100 bg-white p-6">
			<p className="text-sm text-rose-700" role="alert">{errorMessage}</p>
			<button type="button" onClick={retryLoadReport} className="mt-3 text-sm font-semibold text-[#0B3C65] underline">
				Coba lagi
			</button>
		</div>
	) : !report ? (
		<div className="rounded-xl border border-slate-100 bg-white p-8 text-center shadow-sm">
			<Icon name="file-earmark-text" size={28} className="mx-auto text-slate-400" />
			<h2 className="mt-3 text-lg font-bold text-slate-800">Belum ada laporan</h2>
			<p className="mt-1 text-sm text-slate-500">Laporan yang Anda kirim akan tampil di halaman ini.</p>
		</div>
	) : (
		<ReportStatus report={report} />
	);

	return (
		<DashboardLayout>
			<div className="w-full space-y-5">
				<header>
					<h2 className="text-2xl font-bold tracking-tight text-[#0B3C65]">Status Laporan</h2>
					<p className="mt-1 text-sm text-slate-600">
						Status yang ditampilkan hanya untuk laporan terbaru milik akun Anda.
					</p>
				</header>
				{content}
			</div>
		</DashboardLayout>
	);
}