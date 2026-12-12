import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../../components/common/DashboardLayout.jsx';
import Icon from '../../../components/common/Icon.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Skeleton from '../../../components/common/Skeleton.jsx';
import Toast from '../../../components/common/Toast.jsx';
import { CASE_LETTER_TYPES, getCaseLetterFields } from '../penerbitan_surat/caseLetterConfig.js';
import {
	createCaseLetterTemplate,
	deleteCaseLetterTemplate,
	downloadCaseLetterTemplate,
	getCaseLetterTemplates,
	updateCaseLetterTemplate,
} from '../../../services/caseLetterTemplateService.js';

const BASE_VARIABLES = [
	'nomor_surat',
	'tanggal_surat',
	'id_tiket',
	'lokasi_kasus',
	'kategori_kasus',
];

function getTemplateVariables(type) {
	const variables = [
		...BASE_VARIABLES,
		...getCaseLetterFields(type).map((field) => field.name),
	];
	if (type === 'surat_berita_acara_pemeriksaan') {
		variables.push('foto_bukti');
		variables.push(...Array.from({ length: 5 }, (_, index) => `foto_bukti_${index + 1}`));
	}

	return [...new Set(variables)];
}

function getErrorMessage(error, fallback) {
	return error.response?.data?.errors?.template?.[0]
		|| error.response?.data?.errors?.jenis_surat?.[0]
		|| error.response?.data?.message
		|| fallback;
}

function formatUpdatedAt(value) {
	if (!value) return 'Belum pernah diperbarui';
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return 'Tanggal pembaruan tidak tersedia';
	return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export default function KelolaTemplateSurat() {
	const [templates, setTemplates] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [selectedType, setSelectedType] = useState(CASE_LETTER_TYPES[0].value);
	const [selectedFile, setSelectedFile] = useState(null);
	const [isSaving, setIsSaving] = useState(false);
	const [downloadingType, setDownloadingType] = useState(null);
	const [pendingDelete, setPendingDelete] = useState(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [toast, setToast] = useState(null);

	function reloadTemplates() {
		setIsLoading(true);
		setErrorMessage('');
		setReloadKey((key) => key + 1);
	}

	useEffect(() => {
		let isActive = true;
		getCaseLetterTemplates()
			.then((items) => {
				if (isActive) setTemplates(items);
			})
			.catch((error) => {
				if (isActive) setErrorMessage(getErrorMessage(error, 'Gagal memuat daftar template surat.'));
			})
			.finally(() => {
				if (isActive) setIsLoading(false);
			});

		return () => {
			isActive = false;
		};
	}, [reloadKey]);

	const templateByType = useMemo(
		() => new Map(templates.map((template) => [template.jenis_surat, template])),
		[templates],
	);
	const selectedTemplate = templateByType.get(selectedType);

	async function handleUpload(event) {
		event.preventDefault();
		if (!selectedFile) return;
		const form = event.currentTarget;

		setIsSaving(true);
		setToast(null);
		try {
			if (selectedTemplate?.available) {
				await updateCaseLetterTemplate(selectedType, selectedFile);
			} else {
				await createCaseLetterTemplate(selectedType, selectedFile);
			}
			form.reset();
			setSelectedFile(null);
			reloadTemplates();
			setToast({
				type: 'success',
				title: selectedTemplate?.available ? 'Template diperbarui' : 'Template diunggah',
				message: 'Template DOCX berhasil disimpan.',
			});
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Template gagal disimpan',
				message: getErrorMessage(error, 'Periksa file lalu coba kembali.'),
			});
		} finally {
			setIsSaving(false);
		}
	}

	async function handleDownload(type) {
		setDownloadingType(type);
		try {
			await downloadCaseLetterTemplate(type);
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Template gagal diunduh',
				message: getErrorMessage(error, 'Silakan coba kembali.'),
			});
		} finally {
			setDownloadingType(null);
		}
	}

	async function handleDelete() {
		if (!pendingDelete) return;
		setIsDeleting(true);
		try {
			await deleteCaseLetterTemplate(pendingDelete.jenis_surat);
			reloadTemplates();
			setToast({
				type: 'success',
				title: 'Template dihapus',
				message: 'File template surat berhasil dihapus.',
			});
		} catch (error) {
			setToast({
				type: 'error',
				title: 'Template gagal dihapus',
				message: getErrorMessage(error, 'Silakan coba kembali.'),
			});
		} finally {
			setPendingDelete(null);
			setIsDeleting(false);
		}
	}

	return (
		<DashboardLayout>
			<div className="mb-6">
				<h2 className="text-2xl font-bold tracking-tight text-[#0B3C65]">Kelola Template Surat</h2>
				<p className="mt-1 text-sm text-slate-600">
					Unggah dan kelola file DOCX yang digunakan saat mengunduh surat kasus.
				</p>
			</div>

			<section className="mb-8 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6">
				<h3 className="font-bold text-[#163B5B]">Unggah atau perbarui template</h3>
				<p className="mt-1 text-sm text-slate-500">
					Satu template aktif digunakan untuk setiap jenis surat. File baru akan mengganti template aktif.
				</p>
				<form onSubmit={handleUpload} className="mt-5 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
					<label className="block">
						<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">Jenis surat</span>
						<select
							value={selectedType}
							onChange={(event) => setSelectedType(event.target.value)}
							className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#0B3C65]"
						>
							{CASE_LETTER_TYPES.map((type) => (
								<option key={type.value} value={type.value}>{type.label}</option>
							))}
						</select>
					</label>
					<label className="block">
						<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">File template (.docx)</span>
						<input
							required
							type="file"
							accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
							onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
							className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#0B3C65]"
						/>
					</label>
					<button
						type="submit"
						disabled={!selectedFile || isSaving}
						className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B3C65] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#082F50] disabled:cursor-not-allowed disabled:opacity-50"
					>
						<Icon name="cloud-upload-outline" />
						{isSaving ? 'Menyimpan...' : selectedTemplate?.available ? 'Perbarui Template' : 'Unggah Template'}
					</button>
				</form>
				<p className="mt-3 text-xs text-slate-500">Format DOCX valid, ukuran maksimal 10 MB.</p>
			</section>

			<div className="mb-4">
				<h3 className="font-bold text-[#163B5B]">Status template per jenis surat</h3>
			</div>
			{errorMessage ? (
				<div className="rounded-xl border border-rose-100 bg-white p-5">
					<p className="text-sm text-rose-700" role="alert">{errorMessage}</p>
					<button
						type="button"
						onClick={reloadTemplates}
						className="mt-3 text-sm font-semibold text-[#0B3C65] underline"
					>
						Coba lagi
					</button>
				</div>
			) : isLoading ? (
				<div role="status" aria-label="Memuat template" aria-busy="true" className="grid gap-4 lg:grid-cols-2">
					<span className="sr-only">Memuat template...</span>
					{[0, 1, 2, 3].map((card) => (
						<article key={card} aria-hidden="true" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
							<div className="flex flex-wrap items-start justify-between gap-3">
								<div className="w-full max-w-56">
									<Skeleton className="h-5 w-3/4" />
									<Skeleton className="mt-2 h-3 w-2/3" />
								</div>
								<Skeleton className="h-6 w-24 rounded-full" />
							</div>
							<div className="mt-5 space-y-3">
								<Skeleton className="h-3 w-full" />
								<Skeleton className="h-3 w-5/6" />
								<Skeleton className="h-3 w-2/3" />
							</div>
							<div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
								<Skeleton className="h-9 w-24 rounded-lg" />
								<Skeleton className="h-9 w-28 rounded-lg" />
							</div>
						</article>
					))}
				</div>
			) : (
				<div className="grid gap-4 lg:grid-cols-2">
					{CASE_LETTER_TYPES.map((type) => {
						const template = templateByType.get(type.value);
						const variables = getTemplateVariables(type.value);
						return (
							<article key={type.value} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
								<div className="flex flex-wrap items-start justify-between gap-3">
									<div>
										<h4 className="font-semibold text-[#163B5B]">{type.label}</h4>
										<p className="mt-1 text-xs text-slate-500">
											Diperbarui: {formatUpdatedAt(template?.updated_at)}
										</p>
									</div>
									<span className={`rounded-full px-3 py-1 text-xs font-semibold ${template?.available
										? 'bg-emerald-50 text-emerald-700'
										: 'bg-amber-50 text-amber-700'}`}
									>
										{template?.available ? 'Template tersedia' : 'Belum ada template'}
									</span>
								</div>
								<div className="mt-4 flex flex-wrap gap-2">
									<button
										type="button"
										disabled={!template?.available || downloadingType === type.value}
										onClick={() => handleDownload(type.value)}
										className="inline-flex items-center gap-2 rounded-lg border border-[#0B3C65] px-3 py-2 text-xs font-semibold text-[#0B3C65] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
									>
										<Icon name="download" />
										{downloadingType === type.value ? 'Menyiapkan...' : 'Unduh template'}
									</button>
									<button
										type="button"
										onClick={() => setSelectedType(type.value)}
										className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
									>
										<Icon name="cloud-upload-outline" />
										Pilih untuk diperbarui
									</button>
									{template?.available && (
										<button
											type="button"
											onClick={() => setPendingDelete(template)}
											className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
										>
											<Icon name="trash" />
											Hapus
										</button>
									)}
								</div>
								<details className="mt-4 border-t border-slate-100 pt-3">
									<summary className="cursor-pointer text-sm font-semibold text-[#0B3C65]">
										Panduan placeholder variabel
									</summary>
									<p className="mt-2 text-xs leading-5 text-slate-600">
										Gunakan placeholder persis seperti di bawah ini pada dokumen Word:
									</p>
									<div className="mt-2 flex flex-wrap gap-1.5">
										{variables.map((variable) => (
											<code
												key={variable}
												className="rounded bg-slate-100 px-2 py-1 text-[11px] text-black"
											>
												{'${'}{variable}{'}'}
											</code>
										))}
									</div>
									{type.value === 'surat_berita_acara_pemeriksaan' && (
										<p className="mt-2 text-xs text-slate-500">
											Untuk foto berulang, gunakan slot <code>{'${foto_bukti_1}'}</code> sampai <code>{'${foto_bukti_5}'}</code>; foto yang tersedia akan disisipkan sebagai gambar.
										</p>
									)}
								</details>
							</article>
						);
					})}
				</div>
			)}

			<Toast
				isOpen={Boolean(toast)}
				type={toast?.type}
				title={toast?.title}
				message={toast?.message}
				onClose={() => setToast(null)}
			/>
			<Modal
				isOpen={Boolean(pendingDelete)}
				title="Konfirmasi Hapus Template"
				message={`Yakin ingin menghapus template ${pendingDelete?.label ?? 'surat ini'}? Export Word untuk jenis ini tidak akan tersedia sampai template diunggah kembali.`}
				icon="trash"
				confirmText="Ya, Hapus"
				cancelText="Tidak, Batalkan"
				isLoading={isDeleting}
				onConfirm={handleDelete}
				onClose={() => setPendingDelete(null)}
			/>
		</DashboardLayout>
	);
}
