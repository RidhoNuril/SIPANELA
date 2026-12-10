import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../../components/common/DashboardLayout';
import DataTable from '../../../components/common/DataTable';
import { useAuth } from '../../../contexts/authContext.js';
import { getSatisfactionSurveys } from '../../../services/surveyService.js';
import SurveyKepuasanColumns from './SurveyKepuasanColumns';

// Memuat survei kepuasan dan mengarahkan petugas ke detail hasilnya.
export default function SurveyKepuasan() {
	const { user } = useAuth();
	// Menyimpan daftar survei dan status pemuatan dari API.
	const [surveys, setSurveys] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const columns = useMemo(() => SurveyKepuasanColumns(), []);

	useEffect(() => {
		let isActive = true;

		getSatisfactionSurveys()
			.then((results) => {
				if (isActive) setSurveys(results);
			})
			.catch((error) => {
				if (isActive) {
					setErrorMessage(error.response?.data?.message || 'Gagal memuat survei kepuasan.');
				}
			})
			.finally(() => {
				if (isActive) setIsLoading(false);
			});

		return () => {
			isActive = false;
		};
	}, [reloadKey]);

	// Memuat ulang daftar survei setelah permintaan sebelumnya gagal.
	function retryLoadSurveys() {
		setIsLoading(true);
		setErrorMessage('');
		setReloadKey((key) => key + 1);
	}

	return (
		<DashboardLayout>
			<div className="space-y-6">
				<div>
					<h2 className="text-2xl font-bold tracking-tight text-[#0B3C65]">
						Survei Kepuasan Pelaporan
					</h2>
					<p className="mt-1 text-sm text-slate-600">
						{user?.role === 'pelapor'
							? 'Isi survei untuk laporan Anda yang telah selesai atau lihat jawaban yang sudah dikirim.'
							: 'Lihat survei yang telah dikirim untuk laporan yang menjadi cakupan Anda.'}
					</p>
				</div>

				{errorMessage ? (
					<div className="rounded-xl border border-rose-100 bg-white p-5">
						<p role="alert" className="text-sm text-rose-700">{errorMessage}</p>
						<button type="button" onClick={retryLoadSurveys} className="mt-3 text-sm font-semibold text-[#0B3C65] underline">
							Coba lagi
						</button>
					</div>
				) : isLoading ? (
					<p className="rounded-xl bg-white p-5 text-sm text-slate-600 flex items-center gap-2" role="status">
						<span className="h-5 w-5 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3C65]" />
						Memuat survei...
					</p>
				) : (
					<DataTable
						data={surveys}
						columns={columns}
						initialPageSize={5}
						infoLabel="survei laporan"
						emptyMessage={user?.role === 'pelapor'
							? 'Belum ada laporan Anda yang berstatus selesai.'
							: 'Belum ada survei yang tersedia.'}
					/>
				)}
			</div>
		</DashboardLayout>
	);
}