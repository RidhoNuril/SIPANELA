import { getCached } from '../api/axiosConfig.js';
import { withMockDelay } from './mockUtils.js';

const USE_MOCK = true;

export const ORGANIZATION = {
	leaders: [
		{ name: 'Fathurrahman Kurniawan Ikhsan, S.Kom., M.T.I.', role: 'Ketua Pimpinan Inti' },
		{ name: 'Tina Nurzachra Lathifah Rizki Liana, S.Pd., M.Par.', role: 'Sekretaris Pimpinan Inti' },
		{ name: 'Kurnia Faturrohman, S.Pi., M.Si.', role: 'Bendahara Pimpinan Inti' },
	],
	members: [
		{ name: 'Eka Sulistianingsih, A.Md.', role: 'Administrasi Pimpinan Inti' },
		{ name: 'Pradana Marlando, S.Kom.', role: 'Administrasi Pimpinan Inti' },
		{ name: 'Jamaludin Adimiharja, S.Tr.P., M.Si.', role: 'Bidang Penyuluhan dan Pencegahan' },
		{ name: 'Hendri Gustian, S.TP., M.T.', role: 'Bidang Penyuluhan dan Pencegahan' },
		{ name: 'Sena Andhika Samudra, S.T., M.T.', role: 'Bidang Penyuluhan dan Pencegahan' },
		{ name: 'Mutia Rizkia Shaffira, S.Tr.Pt., M.Tr.P.', role: 'Bidang Media Informasi dan Teknologi' },
		{ name: 'Iqbal May Arisanto, S.Kom., M.T.I.', role: 'Bidang Media Informasi dan Teknologi' },
		{ name: 'Rizka Helisia Putri, S.Pi., M.Si.', role: 'Bidang Media Informasi dan Teknologi' },
		{ name: 'Anggi Saputra, S.Pd., M.Si.', role: 'Bidang Hubungan Masyarakat dan Antar Lembaga' },
		{ name: 'Wika Anrya Darma, S.P., M.Si.', role: 'Bidang Hubungan Masyarakat dan Antar Lembaga' },
		{ name: 'Valdi Mughni Budiman, S.M.B., M.A.B.', role: 'Bidang Hubungan Masyarakat dan Antar Lembaga' },
		{ name: 'Reza Zulfahmi, S.P., M.Si.', role: 'Bidang Organisasi dan Kaderisasi' },
		{ name: 'Adhitya Vishnu Pradana, S.P., M.Si.', role: 'Bidang Organisasi dan Kaderisasi' },
		{ name: 'Refki Sanjaya, S.Tr.P., M.P.', role: 'Bidang Organisasi dan Kaderisasi' },
	],
};

// Mengambil informasi organisasi untuk ditampilkan.
export function getOrganization() {
	return USE_MOCK
		? withMockDelay(ORGANIZATION)
		: getCached('/organization').then((response) => response.data);
}