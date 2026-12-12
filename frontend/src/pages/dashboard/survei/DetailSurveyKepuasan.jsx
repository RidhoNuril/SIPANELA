import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DashboardLayout from '../../../components/common/DashboardLayout';
import Toast from '../../../components/common/Toast.jsx';
import Icon from '../../../components/common/Icon.jsx';
import Skeleton from '../../../components/common/Skeleton.jsx';
import {
	getSatisfactionSurvey,
	submitSatisfactionSurvey,
} from '../../../services/surveyService.js';

const QUESTIONS = [
	'Bagaimana tingkat kepuasan Anda terhadap kemudahan aplikasi SIPANELA dalam membantu proses pelaporan kasus penyalahgunaan atau peredaran narkoba?',
	'Seberapa puas Anda terhadap kesigapan Satgas dalam menindaklanjuti laporan dugaan penyalahgunaan atau peredaran narkoba?',
	'Bagaimana penilaian Anda terhadap kecepatan dan kejelasan proses penanganan laporan kasus narkoba melalui SIPANELA?',
];

// Menampilkan jawaban dan skor survei kepuasan untuk laporan terpilih.
export default function DetailSurveyKepuasan() {
	const { ticketId } = useParams();
	const navigate = useNavigate();
	// Menyimpan jawaban survei, skor tiap aspek, dan status pengiriman.
	const [surveyData, setSurveyData] = useState(null);
	const [ratings, setRatings] = useState([null, null, null]);
	const [loadedTicketId, setLoadedTicketId] = useState(null);
	const isLoading = loadedTicketId !== ticketId;
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState('');
	const [toast, setToast] = useState(null);

	useEffect(() => {
		let isActive = true;

		getSatisfactionSurvey(ticketId)
			.then((data) => {
				if (!isActive) return;
				setSurveyData(data);
				setErrorMessage('');
				setRatings(
					Array.isArray(data.survey?.ratings) && data.survey.ratings.length === QUESTIONS.length
						? data.survey.ratings
						: [null, null, null],
				);
			})
			.catch((error) => {
				if (isActive) {
					setSurveyData(null);
					setRatings([null, null, null]);
					setErrorMessage(error.response?.data?.message || 'Survei tidak dapat dibuka.');
				}
			})
			.finally(() => {
				if (isActive) setLoadedTicketId(ticketId);
			});

		return () => {
			isActive = false;
		};
	}, [ticketId]);

	// Memperbarui rating sesuai masukan terbaru.
	const updateRating = (questionIndex, rating) => {
		setRatings((currentRatings) =>
			currentRatings.map((currentRating, index) =>
				index === questionIndex ? rating : currentRating,
			),
		);
		setErrorMessage('');
		setToast(null);
	};

	// Memvalidasi formulir, mengirim data ke layanan, lalu menampilkan hasilnya.
	const handleSubmit = async (event) => {
		event.preventDefault();

		if (!surveyData?.can_submit) {
			return;
		}

		if (ratings.some((rating) => rating === null)) {
			setErrorMessage('Silakan isi semua penilaian sebelum mengirim survei.');
			return;
		}

		setIsSubmitting(true);
		setErrorMessage('');
		setToast(null);

		try {
			const response = await submitSatisfactionSurvey(ticketId, ratings);
			setSurveyData((current) => ({
				...current,
				survey: response.survey,
				can_submit: false,
			}));
			setToast({
				type: 'success',
				title: 'Survei terkirim',
				message: 'Terima kasih atas penilaian Anda.',
			});
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Survei gagal dikirim',
				message: error.response?.data?.message || 'Silakan coba kembali.',
			});
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<DashboardLayout>
			<div>
				<div className="mb-5">
					<button
						type="button"
						onClick={() => navigate('/dashboard/survey')}
						className="mb-4 text-[12px] font-semibold text-[#0B3C65] hover:underline flex items-center"
					>
						<Icon name="arrow-left-outline" className="mr-1" />
						Kembali ke halaman survei
					</button>
					<h2 className="text-2xl font-bold tracking-tight text-[#0B3C65]">
						Survei Kepuasan Pelaporan
					</h2>
					<p className="mt-1 text-sm text-slate-600">Berikan penilaian Anda terhadap layanan pelaporan dan penanganan Satgas Anti Narkoba POLINELA.
					</p>
				</div>

				{isLoading ? (
					<div role="status" aria-label="Memuat detail survei" aria-busy="true" className="mx-auto max-w-120 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
						<span className="sr-only">Memuat detail survei...</span>
						<Skeleton className="h-4 w-32" />
						<Skeleton className="mt-2 h-9 w-full rounded-lg" />
						<Skeleton className="mt-3 h-3 w-48" />
						<div className="my-3 border-t border-slate-100" />
						<div className="space-y-4">
							{[0, 1, 2].map((question) => (
								<fieldset key={question} aria-hidden="true" className="min-w-0">
									<Skeleton className="mb-3 h-4 w-3/4" />
									<div className="grid grid-cols-5 gap-2">
										{[0, 1, 2, 3, 4].map((rating) => (
											<div key={rating}>
												<Skeleton className="h-10 w-full rounded-md" />
												<Skeleton className="mx-auto mt-1 h-3 w-4/5" />
											</div>
										))}
									</div>
								</fieldset>
							))}
						</div>
						<div className="mt-3 border-t border-slate-100 pt-4">
							<Skeleton className="h-10 w-full rounded-lg" />
						</div>
					</div>
				) : !surveyData ? (
					<p className="rounded-xl bg-white p-5 text-sm text-rose-700" role="alert">
						{errorMessage || 'Survei tidak dapat dibuka.'}
					</p>
				) : (
				<form
					onSubmit={handleSubmit}
					className="mx-auto max-w-120 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
				>
					<label
						htmlFor="survey-ticket"
						className="mb-1 block text-[14px] font-bold text-[#344054]"
					>
						ID Tiket Laporan
					</label>
					<input
						id="survey-ticket"
						type="text"
						value={surveyData.report.idTiket}
						readOnly
						className="w-full rounded-lg bg-[#edf4ff] px-3 py-2 text-xs font-semibold text-slate-600 outline-none"
					/>

					{surveyData.survey && (
						<p className="mt-2 text-xs text-slate-500">
							Survei dikirim pada {new Intl.DateTimeFormat('id-ID', {
								dateStyle: 'medium',
								timeStyle: 'short',
							}).format(new Date(surveyData.survey.tanggal_pengisian))}
						</p>
					)}

					{!surveyData.can_submit && (
						<p className="mt-3 rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
							Jawaban ini hanya dapat dilihat dan tidak dapat diubah.
						</p>
					)}

					<div className="my-3 border-t border-slate-100" />

					<div className="space-y-4">
						{QUESTIONS.map((question, questionIndex) => (
							<fieldset key={question} className="min-w-0">
								<legend className="mb-3 px-1 text-[14px] font-semibold leading-[1.4] text-[#344054]">
									<span className="mr-1">{questionIndex + 1}.</span>
									{question}
								</legend>
								<div
									role="radiogroup"
									aria-label={`Penilaian pertanyaan ${questionIndex + 1}`}
									className="grid grid-cols-5 gap-2"
								>
									{[1, 2, 3, 4, 5].map((rating) => (
										<label key={rating} className="cursor-pointer">
											<div className="flex-col text-center">
												<div>
													<input
														type="radio"
														name={`rating-${questionIndex}`}
														value={rating}
														checked={ratings[questionIndex] === rating}
														onChange={() => updateRating(questionIndex, rating)}
														required={surveyData.can_submit}
														disabled={!surveyData.can_submit || isSubmitting}
														className="peer sr-only"
													/>
													<span className="flex h-10 items-center justify-center rounded-md border border-[#d5dfeb] bg-white text-[14px] font-medium text-[#53647a] transition-colors peer-checked:border-[#0B3C65] peer-checked:bg-[#0B3C65] peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0B3C65]">
														{rating}
													</span>
												</div>
												<span className="mt-1 text-[12px] text-[#8292a5]">
													{['Sangat Tidak Puas', 'Tidak Puas', 'Cukup Puas', 'Puas', 'Sangat Puas'][rating - 1]}
												</span>
											</div>
										</label>
									))}
								</div>
							</fieldset>
						))}
					</div>

					<div className="mt-3 border-t border-slate-100 pt-4">
						{errorMessage && (
							<p role="alert" className="mb-3 text-xs font-medium text-rose-600">
								{errorMessage}
							</p>
						)}
						{surveyData.can_submit && (
							<button
								type="submit"
								disabled={isSubmitting}
								className="w-full rounded-lg bg-[#0B3C65] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#092f50] disabled:cursor-not-allowed disabled:opacity-60"
							>
								{isSubmitting ? 'Mengirim...' : 'Kirim Survei'}
							</button>
						)}
					</div>
				</form>
				)}
			</div>
			<Toast
				isOpen={Boolean(toast)}
				type={toast?.type}
				title={toast?.title}
				message={toast?.message}
				onClose={() => setToast(null)}
			/>
		</DashboardLayout>
	);
}