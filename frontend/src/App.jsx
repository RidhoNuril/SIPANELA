import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import Beranda from './pages/landing/Beranda.jsx';
const Edukasi = lazy(() => import('./pages/landing/Edukasi/Artikel.jsx'));
const ArtikelDetail = lazy(() => import('./pages/landing/Edukasi/ArtikelDetail.jsx'));
const Lapor = lazy(() => import('./pages/landing/Lapor/Lapor.jsx'));
const Login = lazy(() => import('./pages/landing/login/Login.jsx'));
const Register = lazy(() => import('./pages/landing/Register.jsx'));
const Tentang = lazy(() => import('./pages/landing/Tentang.jsx'));
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard.jsx'));
const LaporanMasuk = lazy(() => import('./pages/dashboard/laporan_masuk/LaporanMasuk.jsx'));
const DetailLaporanMasuk = lazy(() => import('./pages/dashboard/laporan_masuk/DetailLaporanMasuk.jsx'));
const KelolaKategori = lazy(() => import('./pages/dashboard/kelola_kategori/KelolaKategori.jsx'));
const KelolaPengguna = lazy(() => import('./pages/dashboard/kelola_pengguna/KelolaPengguna.jsx'));
const FormPengguna = lazy(() => import('./pages/dashboard/kelola_pengguna/FormPengguna.jsx'));
const KelolaArtikel = lazy(() => import('./pages/dashboard/kelola_artikel/KelolaArtikel.jsx'));
const FormKategori = lazy(() => import('./pages/dashboard/kelola_kategori/FormKategori.jsx'));
const FormArtikel = lazy(() => import('./pages/dashboard/kelola_artikel/FormArtikel.jsx'));
const KelolaTemplateSurat = lazy(() => import('./pages/dashboard/kelola_template_surat/KelolaTemplateSurat.jsx'));
const Rekapitulasi = lazy(() => import('./pages/dashboard/rekapitulasi/Rekapitulasi.jsx'));
const Profil = lazy(() => import('./pages/dashboard/Profil.jsx'));
const Status = lazy(() => import('./pages/dashboard/Status.jsx'));
const SurveyKepuasan = lazy(() => import('./pages/dashboard/survei/SurveyKepuasan.jsx'));
const DetailSurveyKepuasan = lazy(() => import('./pages/dashboard/survei/DetailSurveyKepuasan.jsx'));
const UbahPassword = lazy(() => import('./pages/dashboard/UbahPassword.jsx'));
const LupaPassword = lazy(() => import('./pages/landing/login/LupaPassword.jsx'));
const VerifikasiOtp = lazy(() => import('./pages/landing/login/VerifikasiOtp.jsx'));
const PasswordBaru = lazy(() => import('./pages/landing/login/PasswordBaru.jsx'));
const SidakLapangan = lazy(() => import('./pages/dashboard/sidak_lapangan/SidakLapangan.jsx'));
const FormSidakLapangan = lazy(() => import('./pages/dashboard/sidak_lapangan/FormSidakLapangan.jsx'));

const ALL_ROLES = ['superadmin', 'petugas', 'pelapor'];
const ADMIN_AND_STAFF = ['superadmin', 'petugas'];
const SUPERADMIN = ['superadmin'];
const REPORTER = ['pelapor'];

// Membungkus halaman dengan pemeriksaan peran pengguna yang diizinkan.
function protect(element, allowedRoles = ALL_ROLES) {
    return <ProtectedRoute allowedRoles={allowedRoles}>{element}</ProtectedRoute>;
}

// Menyiapkan rute terlindungi yang komponennya dimuat sesuai kebutuhan.
function protectLazy(element, allowedRoles) {
    return (
        <Suspense fallback={
        <p className="p-5 text-sm text-slate-600 flex items-center gap-2" role="status">
		    <span className="h-5 w-5 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3C65]" />
            Memuat formulir...
        </p>}>
            {protect(element, allowedRoles)}
        </Suspense>
    );
}

// Mengembalikan posisi gulir ke atas ketika lokasi rute berubah.
function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [pathname]);

    return null;
}

// Menyiapkan rute aplikasi, pembatasan akses, dan navigasi halaman.
export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <ScrollToTop />
                <Suspense fallback={<p className="p-5 text-sm text-slate-600" role="status">Memuat halaman...</p>}>
                    <Routes>
                        <Route path="/" element={<Beranda />} />
                        <Route path="/artikel" element={<Edukasi />} />
                        <Route path="/artikel/:id" element={<ArtikelDetail />} />
                        <Route path="/lapor" element={protect(<Lapor />)} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/lupa-password" element={<LupaPassword />} />
                        <Route path="/verifikasi-otp" element={<VerifikasiOtp />} />
                        <Route path="/password-baru" element={<PasswordBaru />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/tentang" element={<Tentang />} />

                        <Route path="/dashboard" element={protect(<Dashboard />, ALL_ROLES)} />
                        <Route path="/dashboard/profil" element={protect(<Profil />)} />
                        <Route path="/dashboard/ubah-password" element={protect(<UbahPassword />)} />
                        <Route path="/dashboard/status" element={protect(<Status />, REPORTER)} />
                        <Route path="/dashboard/survey" element={protect(<SurveyKepuasan />, ALL_ROLES)} />
                        <Route path="/dashboard/survey/:ticketId" element={protect(<DetailSurveyKepuasan />, ALL_ROLES)} />
                        <Route path="/dashboard/laporan" element={protect(<LaporanMasuk />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/laporan/:ticketId" element={protect(<DetailLaporanMasuk />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/sidak-lapangan" element={protect(<SidakLapangan />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/sidak-lapangan/tambah" element={protect(<FormSidakLapangan />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/sidak-lapangan/:id/edit" element={protect(<FormSidakLapangan mode="edit" />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/template-surat" element={protectLazy(<KelolaTemplateSurat />, SUPERADMIN)} />
                        <Route path="/dashboard/rekapitulasi" element={protect(<Rekapitulasi />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/kategori" element={protect(<KelolaKategori />, SUPERADMIN)} />
                        <Route path="/dashboard/kategori/tambah" element={protect(<FormKategori />, SUPERADMIN)} />
                        <Route path="/dashboard/kategori/:id/edit" element={protect(<FormKategori mode="edit" />, SUPERADMIN)} />
                        <Route path="/dashboard/pengguna" element={protect(<KelolaPengguna />, SUPERADMIN)} />
                        <Route path="/dashboard/pengguna/tambah" element={protect(<FormPengguna mode="create" />, SUPERADMIN)} />
                        <Route path="/dashboard/pengguna/:id/edit" element={protect(<FormPengguna mode="edit" />, SUPERADMIN)} />
                        <Route path="/dashboard/artikel" element={protect(<KelolaArtikel />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/artikel/tambah" element={protectLazy(<FormArtikel />, ADMIN_AND_STAFF)} />
                        <Route path="/dashboard/artikel/:id/edit" element={protectLazy(<FormArtikel mode="edit" />, ADMIN_AND_STAFF)} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </Suspense>
            </BrowserRouter>
        </AuthProvider>
    );
}