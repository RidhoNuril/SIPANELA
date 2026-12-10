import Icon from '../../../../components/common/Icon.jsx';

// Menampilkan materi pengenalan jenis-jenis narkoba.
export default function JenisNarkobaTab({ activeTab, educationImages }) {
	return (
		<>
                {/* 1. TAB: JENIS-JENIS NARKOBA */}
                {activeTab === 'jenis' && (
                    <div className="space-y-8 animate-fadeIn">
                        {/* Sub-Header Section */}
                        <div className="hidden flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">Jenis-Jenis Narkoba</h3>
                                <p className="text-slate-500 text-sm">
                                    Pahami golongan, efek ketergantungan, serta zat terlarang berdasarkan regulasi UU RI No. 35/2009.
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200 self-start sm:self-auto shadow-xs">
                                <span>⚖️</span>
                                <span>UU RI No. 35 Tahun 2009 Tentang Narkotika</span>
                            </div>
                        </div>

                        {/* Banner Biru Tua */}
                        <div className="bg-[#0B3C65] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                            <div className="space-y-2 relative z-10">
                                <h4 className="text-xl sm:text-2xl font-bold tracking-tight">
                                    Penggolongan Narkotika & Zat Terlarang
                                </h4>
                                <p className="text-blue-100 text-sm max-w-xl">
                                    Klasifikasi resmi menurut potensi adiksi & penggunaan terapeutik.
                                </p>
                            </div>

                            <div className="hidden flex-wrap items-center gap-2 relative z-10" />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.25fr] gap-10 items-center">
                            <div className="relative min-h-95 sm:min-h-105">
                                <img
                                    src={educationImages.imageJenis.img1}
                                    alt="Ilustrasi zat terlarang dan alat suntik untuk edukasi bahaya narkoba"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute left-0 top-0 h-85 sm:h-97.5 w-[78%] rounded-2xl object-cover"
                                />
                                <img
                                    src={educationImages.imageJenis.img2}
                                    alt="Ilustrasi bahaya narkotika dan zat terlarang"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute right-0 bottom-0 h-38.75 w-[58%] rounded-xl border-8 border-slate-50 object-cover shadow-lg"
                                />
                            </div>

                            <div className="space-y-5">
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500"><Icon name="ban" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Golongan I (Sangat Berbahaya & Tanpa Terapi)</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Tidak digunakan untuk terapi medis, daya adiksi sangat tinggi, dan pemakaiannya berisiko tinggi.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-500 font-medium">Contoh Zat:</span> Ganja (Cannabis), Sabu (Metamfetamin), Ekstasi (MDMA), Kokain.</p>
                                    </div>
                                </article>

                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500"><Icon name="file-text" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Golongan II (Potensi Ketergantungan Tinggi)</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Dapat digunakan untuk terapi medis dan penelitian hanya sebagai pilihan terakhir.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-500 font-medium">Contoh Zat:</span> Morfin, Petidin, Fentanil, Metadon.</p>
                                    </div>
                                </article>

                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500"><Icon name="clipboard-list" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Golongan III (Potensi Ketergantungan Ringan)</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Banyak digunakan dalam pengobatan dan pelayanan kesehatan, tetapi tetap berisiko ketergantungan.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-500 font-medium">Contoh Zat:</span> Kodein, Buprenorfin, Etilmorfin.</p>
                                    </div>
                                </article>

                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-500"><Icon name="clock-3" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Zat Psikoaktif Baru (NPS) & Obat Keras</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Zat sintetis beracun yang sering disamarkan sebagai produk legal, serta obat keras yang digunakan tanpa indikasi klinis.</p>
                                        <p className="mt-1 text-xs text-slate-700 leading-relaxed"><span className="text-sky-500 font-medium">Target Edukasi:</span> Waspadai peredaran terselubung di lingkungan kampus POLINELA.</p>
                                    </div>
                                </article>
                            </div>
                        </div>

                        {/* Grid 3 Kartu Golongan Narkoba */}
                        <div className="hidden grid-cols-1 md:grid-cols-3 gap-6">
                            {/* GOLONGAN I */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-xs font-semibold border border-rose-100">
                                            <span>🚫</span> Dilarang Total & Pidana Berat
                                        </span>
                                        <span className="text-rose-500 text-sm font-bold">⚠️</span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Golongan I <span className="block text-rose-600 font-semibold">(Sangat Berbahaya)</span>
                                        </h5>
                                        <p className="text-slate-600 text-sm mt-2 leading-relaxed">
                                            Tidak digunakan untuk terapi medis, daya adiksi sangat tinggi.
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                            <span>📄</span> <span>Contoh Zat:</span>
                                        </div>
                                        <p className="text-slate-600 text-xs leading-relaxed pl-5">
                                            Ganja (Cannabis), Sabu (Metamfetamin), Ekstasi (MDMA), Kokain.
                                        </p>
                                    </div>
                                    <div className="bg-rose-50/50 rounded-xl p-3.5 border border-rose-100/60 space-y-1">
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                                            <span>⚡</span> <span>Efek Utama:</span>
                                        </div>
                                        <p className="text-rose-900/80 text-xs leading-relaxed pl-5">
                                            Halusinasi akut, adiksi instan, kerusakan sel otak permanen.
                                        </p>
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-medium">
                                    <span className="text-slate-400">Status Regulasi</span>
                                    <span className="text-rose-600 font-bold bg-rose-50 px-2.5 py-1 rounded-md">Ilegal Penuh (Pidana)</span>
                                </div>
                            </div>

                            {/* GOLONGAN II */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-100">
                                            <span>💊</span> Medis Ketat / Resep Khusus
                                        </span>
                                        <span className="text-amber-500 text-sm font-bold">🏛️</span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Golongan II <span className="block text-amber-600 font-semibold">(Potensi Tinggi)</span>
                                        </h5>
                                        <p className="text-slate-600 text-sm mt-2 leading-relaxed">
                                            Bisa digunakan untuk terapi & penelitian sebagai pilihan terakhir, potensi adiksi sangat tinggi.
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                            <span>📄</span> <span>Contoh Zat:</span>
                                        </div>
                                        <p className="text-slate-600 text-xs leading-relaxed pl-5">
                                            Morfin, Petidin, Metadon, Fentanil.
                                        </p>
                                    </div>
                                    <div className="bg-amber-50/50 rounded-xl p-3.5 border border-amber-100/60 space-y-1">
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                                            <span>⚡</span> <span>Efek Utama:</span>
                                        </div>
                                        <p className="text-amber-900/80 text-xs leading-relaxed pl-5">
                                            Pereda nyeri ekstrem, depresi pernapasan parah jika disalahgunakan.
                                        </p>
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-medium">
                                    <span className="text-slate-400">Status Regulasi</span>
                                    <span className="text-amber-700 font-bold">Pengawasan Dokter Ketat</span>
                                </div>
                            </div>

                            {/* GOLONGAN III */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-100">
                                            <span>🌿</span> Terapi Medis Luas
                                        </span>
                                        <span className="text-emerald-500 text-sm font-bold">🏥</span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Golongan III <span className="block text-emerald-600 font-semibold">(Potensi Ringan)</span>
                                        </h5>
                                        <p className="text-slate-600 text-sm mt-2 leading-relaxed">
                                            Banyak digunakan dalam terapi dan pengobatan, potensi adiksi lebih ringan dibandingkan Golongan I & II.
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                            <span>📄</span> <span>Contoh Zat:</span>
                                        </div>
                                        <p className="text-slate-600 text-xs leading-relaxed pl-5">
                                            Kodein, Buprenorfin, Etilmorfin.
                                        </p>
                                    </div>
                                    <div className="bg-sky-50/50 rounded-xl p-3.5 border border-sky-100/60 space-y-1">
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800">
                                            <span>⚡</span> <span>Efek Utama:</span>
                                        </div>
                                        <p className="text-sky-900/80 text-xs leading-relaxed pl-5">
                                            Pereda batuk dan nyeri sedang, tetap berisiko ketergantungan fisik.
                                        </p>
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-medium">
                                    <span className="text-slate-400">Status Regulasi</span>
                                    <span className="text-emerald-700 font-bold">Resep Medis Terbatas</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
		</>
	);
}