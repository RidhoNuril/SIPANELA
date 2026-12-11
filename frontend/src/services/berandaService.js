import api, { getCached } from '../api/axiosConfig.js';
import DOMPurify from 'dompurify';
import { withMockDelay } from './mockUtils.js';
import HeroImage1 from '../assets/images/hero_image1.jpg';
import HeroImage2 from '../assets/images/hero_image2.jpg';
import HeroImage3 from '../assets/images/hero_image3.jpg';
import ImageJenis1 from '../assets/images/image1-jenis-narkoba.jpg';
import ImageJenis2 from '../assets/images/image2-jenis-narkoba.jpg';
import ImagePreventionCollaboration from '../assets/images/edukasi-pencegahan-kolaborasi.jpg';
import ImagePreventionClass from '../assets/images/edukasi-pencegahan-kelas.jpg';
import ImageSymptomsCounseling from '../assets/images/edukasi-gejala-konseling.jpg';
import ImageSymptomsHealthCare from '../assets/images/edukasi-gejala-tenaga-kesehatan.jpg';
import ImageImpactAcademic from '../assets/images/edukasi-dampak-akademik.jpg';
import ImageImpactPeerSupport from '../assets/images/edukasi-dampak-dukungan-teman.jpg';

const PUBLIC_ARTICLE_CACHE_TTL = 5 * 60 * 1000;

export const PREVENTION_PILLARS = [
	{
		title: 'Penguatan Literasi Bahaya Zat Psikoaktif Baru (NPS)',
		description:
			'Membedah mitos obat penunjang konsentrasi saat skripsi, serta identifikasi bahaya tembakau sintetis dan cairan rokok elektronik ilegal yang menyasar mahasiswa.',
	},
	{
		title: 'Keterampilan Asertif Teman Sebaya (Peer Refusal)',
		description:
			'Pelatihan intensif bagi Badan Eksekutif Mahasiswa (BEM) dan Unit Kegiatan Mahasiswa (UKM) untuk menolak desakan pergaulan tanpa rasa canggung atau terkucilkan.',
	},
	{
		title: 'Hotline Pelaporan Aman & Kerahasiaan Identitas (Whistleblower)',
		description:
			'Jaminan perlindungan identitas 100% bagi civitas akademika yang melaporkan indikasi peredaran gelap di area indeks maupun asrama kampus.',
	},
	{
		title: 'Rehabilitasi Humanis Tanpa Pengucilan',
		description:
			'Penegakan klausul rehabilitasi medis dan konseling psikologis sebelum penjatuhan sanksi akademik bagi korban penyalahgunaan zat.',
	},
];

export const HERO_IMAGES = [
	{
		src: HeroImage1,
		alt: 'Gedung kampus',
	},
	{
		src: HeroImage3,
		alt: 'Satgas anti narkoba polinela',
	},
	{
		src: HeroImage2,
		alt: 'Suasana lingkungan perguruan tinggi',
	}
];

export const EDUCATION_IMAGE = {
	imageJenis: {
		img1: ImageJenis1,
		img2: ImageJenis2,
	},
	imagePencegahan: {
		img1: ImagePreventionCollaboration,
		img2: ImagePreventionClass,
	},
	imageGejala: {
		img1: ImageSymptomsCounseling,
		img2: ImageSymptomsHealthCare,
	},
	imageDampak: {
		img1: ImageImpactAcademic,
		img2: ImageImpactPeerSupport,
	},
};

// Mengubah artikel edukasi API ke bentuk tampilan halaman.
function mapEducationArticle(article) {
	const template = document.createElement('template');
	template.innerHTML = DOMPurify.sanitize(article.deskripsi);
	template.content.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,div,pre,hr,br').forEach((element) => {
		if (element.tagName === 'BR') {
			element.replaceWith(document.createTextNode(' '));
		} else {
			element.append(document.createTextNode(' '));
		}
	});
	const excerpt = template.content.textContent.replace(/\s+/g, ' ').trim();

	return {
		id: article.id_artikel,
		category: article.kategori,
		readTime: `${Math.max(1, Math.ceil(excerpt.split(/\s+/).filter(Boolean).length / 200))} menit baca`,
		publisher: article.penulis,
		title: article.judul,
		description: article.deskripsi,
		excerpt,
		date: article.tanggal_upload,
		image: api.getUri({ url: article.image_url }),
		imageAlt: article.judul,
		imageClass: 'object-cover',
	};
}

// Mengambil daftar artikel edukasi melalui API.
export function getEducationArticles() {
	return getCached('/public/articles', { ttl: PUBLIC_ARTICLE_CACHE_TTL })
		.then((response) => response.data.articles.map(mapEducationArticle));
}

// Mengambil detail artikel edukasi berdasarkan ID melalui API.
export function getEducationArticle(id) {
	return getCached(`/public/articles/${encodeURIComponent(id)}`, { ttl: PUBLIC_ARTICLE_CACHE_TTL })
		.then((response) => mapEducationArticle(response.data.article));
}

// Mengambil materi pilar pencegahan untuk halaman utama.
export function getPreventionPillars() {
	return withMockDelay(PREVENTION_PILLARS);
}

// Mengambil daftar gambar utama untuk carousel halaman beranda.
export function getHeroImages() {
	return withMockDelay(HERO_IMAGES);
}