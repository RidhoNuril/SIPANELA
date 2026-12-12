import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/common/DashboardLayout';
import Icon from '../../components/common/Icon';
import { getMyLatestReport } from '../../services/reportService.js';
import Skeleton from '../../components/common/Skeleton.jsx';
import ReportStatus from './components/ReportStatus.jsx';

function ReportStatusSkeleton() {
	return (
		<div role="status" aria-label="Memuat status laporan" aria-busy="true" className="space-y-4">
			<span className="sr-only">Memuat status laporan...</span>
			<section aria-hidden="true" className="relative overflow-hidden rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
				<div className="flex items-start justify-between gap-4">
					<div className="w-full">
						<Skeleton className="h-3 w-44" />
						<Skeleton className="mt-3 h-7 w-3/4" />
					</div>
					<Skeleton className="h-6 w-20 shrink-0 rounded-full" />
				</div>
				<div className="mt-4 grid gap-4 border-t border-blue-100 pt-4 sm:grid-cols-3">
					{[0, 1, 2].map((item) => (
						<div key={item} className="flex items-center gap-2.5">
							<Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
							<div className="w-full">
								<Skeleton className="h-3 w-20" />
								<Skeleton className="mt-2 h-3 w-3/4" />
							</div>
						</div>
					))}
				</div>
			</section>
			<div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]">
				<section className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
					<Skeleton className="h-8 w-48" />
					<Skeleton className="mt-2 h-3 w-2/3" />
					<div className="mt-5 space-y-5">
						{[0, 1, 2, 3].map((item) => (
							<div key={item} className="flex gap-3">
								<Skeleton className="h-6 w-6 shrink-0 rounded-full" />
								<div className="w-full">
									<Skeleton className="h-4 w-32" />
									<Skeleton className="mt-2 h-3 w-full" />
								</div>
							</div>
						))}
					</div>
					<div className="mt-5 border-t border-slate-100 pt-4">
						<Skeleton className="h-4 w-36" />
						<Skeleton className="mt-2 h-3 w-full" />
						<Skeleton className="mt-2 h-3 w-4/5" />
					</div>
				</section>
				<aside className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5" aria-hidden="true">
					<Skeleton className="h-5 w-36" />
					<Skeleton className="mt-3 h-48 w-full rounded-lg" />
					<Skeleton className="mt-3 h-3 w-16" />
				</aside>
			</div>
		</div>
	);
}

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

	const content = isLoading ? <ReportStatusSkeleton /> : errorMessage ? (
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