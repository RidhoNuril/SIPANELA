import Icon from '../../../../components/common/Icon.jsx';

// Menampilkan materi langkah pencegahan penyalahgunaan narkoba.
export default function PencegahanTab({ activeTab, educationImages }) {
	return (
		<>
                {/* 2. TAB: CARA MENCEGAH */}
                {activeTab === 'pencegah' && (
                    <div className="space-y-8 animate-fadeIn">
                        <div className="bg-[#0B3C65] rounded-2xl p-6 sm:p-8 text-white">
                            <h4 className="text-xl font-bold">Bangun Benteng Pertahanan Diri</h4>
                            <p className="mt-2 text-sm text-blue-100">Strategi membentengi civitas akademika dari ancaman dan bujukan zat adiktif.</p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.25fr] gap-10 items-center">
                            <div className="relative min-h-95 sm:min-h-105">
                                <img
                                    src={educationImages.imagePencegahan.img1}
                                    alt="Mahasiswa berdiskusi dan belajar bersama"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute left-0 top-0 h-85 sm:h-97.5 w-[78%] rounded-2xl object-cover"
                                />
                                <img
                                    src={educationImages.imagePencegahan.img2}
                                    alt="Peserta mengikuti sesi penyuluhan di ruang seminar"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute right-0 bottom-0 h-38.75 w-[58%] rounded-xl border-8 border-white object-cover shadow-lg"
                                />
                            </div>

                            <div className="space-y-5">
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600"><Icon name="shield-check" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Penguatan Diri & Mental</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Kenali risiko narkoba bagi kesehatan dan masa depan. Kelola stres dengan aktivitas produktif, olahraga, serta hobi positif.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-600 font-medium">Tips Tangguh:</span> Katakan “tidak” secara tegas pada tawaran zat terlarang.</p>
                                    </div>
                                </article>
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600"><Icon name="users-round" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Selektif Memilih Teman</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Hindari pergaulan yang menormalisasi konsumsi zat terlarang. Bangun relasi positif yang saling mengingatkan.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-600 font-medium">Tips Lingkungan:</span> Tinggalkan kelompok yang memberi tekanan negatif.</p>
                                    </div>
                                </article>
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600"><Icon name="graduation-cap" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Partisipasi Kampus Bebas Narkoba</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Ikuti sosialisasi, seminar P4GN, dan skrining kampus. Laporkan indikasi peredaran melalui kanal SIPANELA.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-600 font-medium">Komitmen POLINELA:</span> Kerahasiaan pelapor dilindungi satgas resmi institusi.</p>
                                    </div>
                                </article>
                            </div>
                        </div>

                        <div className="hidden">
                        {/* Sub-Header Section */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">Cara Mencegah Narkoba</h3>
                                <p className="text-slate-500 text-sm">
                                    Langkah preventif perlindungan diri, pergaulan, dan lingkungan kampus bebas narkotika.
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200 self-start sm:self-auto shadow-xs">
                                <span>🛡️</span>
                                <span>Protokol Terpadu Satgas P4GN POLINELA</span>
                            </div>
                        </div>

                        {/* Banner Biru Tua */}
                        <div className="bg-[#0B3C65] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                            <div className="space-y-2 relative z-10">
                                <div className="inline-flex items-center gap-1.5 bg-white/10 text-white px-3 py-1 rounded-full text-xs font-medium border border-white/10 backdrop-blur-xs">
                                    <span>🛡️</span>
                                    <span>Protokol Satgas Anti - Narkoba Polinela</span>
                                </div>
                                <h4 className="text-xl sm:text-2xl font-bold tracking-tight">
                                    Bangun Benteng Pertahanan Diri
                                </h4>
                                <p className="text-blue-100 text-sm max-w-xl">
                                    Strategi teruji membentengi civitas akademika dari ancaman dan bujukan zat adiktif.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 relative z-10">
                                <span className="bg-white/10 text-white px-3.5 py-1.5 rounded-full text-xs font-medium border border-white/10 backdrop-blur-xs">
                                    3 Pilar Utama
                                </span>
                                <span className="bg-emerald-500/20 text-emerald-200 px-3.5 py-1.5 rounded-full text-xs font-medium border border-emerald-500/30 backdrop-blur-xs">
                                    Aman & Terlindungi
                                </span>
                            </div>
                        </div>

                        {/* Grid 3 Kartu Pencegahan */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Langkah 1 */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                            01. Langkah Awal
                                        </span>
                                        <span className="bg-sky-50 text-sky-700 px-3 py-1 rounded-full text-xs font-semibold border border-sky-100">
                                            INDIVIDU
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Penguatan Diri & Mental
                                        </h5>
                                    </div>
                                    <div className="space-y-3 text-slate-600 text-xs leading-relaxed">
                                        <div className="flex items-start gap-2">
                                            <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                                            <p>Kenali risiko fatal narkoba bagi masa depan, kesehatan fisik, dan kestabilan mental.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                                            <p>Kelola beban stres akademik dengan aktivitas produktif, olahraga, dan hobi positif.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                    <span className="text-xs font-bold text-slate-800 block">Tips Tangguh:</span>
                                    <p className="text-slate-600 text-xs leading-relaxed">
                                        Katakan "TIDAK" secara tegas pada tawaran pertama tanpa rasa ragu.
                                    </p>
                                </div>
                            </div>

                            {/* Langkah 2 */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                            02. Langkah Sosial
                                        </span>
                                        <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-100">
                                            SOSIAL & RELASI
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Selektif Memilih Teman
                                        </h5>
                                    </div>
                                    <div className="space-y-3 text-slate-600 text-xs leading-relaxed">
                                        <div className="flex items-start gap-2">
                                            <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                                            <p>Hindari pergaulan yang mentolerir atau menormalisasi konsumsi zat terlarang.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                                            <p>Bangun lingkaran pertemanan positif dan saling mengingatkan nilai integritas kampus.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                    <span className="text-xs font-bold text-slate-800 block">Tips Lingkungan:</span>
                                    <p className="text-slate-600 text-xs leading-relaxed">
                                        Berani meninggalkan kelompok yang memberi tekanan negatif (peer pressure).
                                    </p>
                                </div>
                            </div>

                            {/* Langkah 3 */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                            03. Langkah Institusi
                                        </span>
                                        <span className="bg-sky-50 text-sky-700 px-3 py-1 rounded-full text-xs font-semibold border border-sky-100">
                                            KAMPUS & CIVITAS
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Partisipasi Lingkungan Kampus Bebas Narkoba
                                        </h5>
                                    </div>
                                    <div className="space-y-3 text-slate-600 text-xs leading-relaxed">
                                        <div className="flex items-start gap-2">
                                            <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                                            <p>Ikuti kegiatan sosialisasi, seminar P4GN, dan tes skrining berkala kampus POLINELA.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                                            <p>Laporkan segera setiap indikasi peredaran mencurigakan melalui kanal SIPANELA secara rahasia & aman.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                    <span className="text-xs font-bold text-slate-800 block">Komitmen POLINELA:</span>
                                    <p className="text-slate-600 text-xs leading-relaxed">
                                        Kerahasiaan pelapor dijamin 100% terlindungi oleh satgas resmi institusi.
                                    </p>
                                </div>
                            </div>
                        </div>
                        </div>
                    </div>
                )}
		</>
	);
}