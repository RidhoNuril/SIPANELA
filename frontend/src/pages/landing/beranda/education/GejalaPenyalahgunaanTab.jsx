import Icon from '../../../../components/common/Icon.jsx';

// Menampilkan materi pengenalan gejala penyalahgunaan narkoba.
export default function GejalaPenyalahgunaanTab({ activeTab, educationImages }) {
	return (
		<>
                {/* 3. TAB: KENALI GEJALA */}
                {activeTab === 'gejala' && (
                    <div className="space-y-8 animate-fadeIn">
                        <div className="bg-[#0B3C65] rounded-2xl p-6 sm:p-8 text-white">
                            <h4 className="text-xl font-bold">Kenali Gejala Sejak Awal</h4>
                            <p className="mt-2 text-sm text-blue-100">Deteksi dini dapat membantu seseorang memperoleh dukungan yang tepat.</p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.25fr] gap-10 items-center">
                            <div className="relative min-h-95 sm:min-h-105">
                                <img
                                    src={educationImages.imageGejala.img1}
                                    alt="Seseorang berbicara dengan konselor"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute left-0 top-0 h-85 sm:h-97.5 w-[78%] rounded-2xl object-cover"
                                />
                                <img
                                    src={educationImages.imageGejala.img2}
                                    alt="Tenaga kesehatan siap memberikan pendampingan"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute right-0 bottom-0 h-38.75 w-[58%] rounded-xl border-8 border-white object-cover shadow-lg"
                                />
                            </div>

                            <div className="space-y-5">
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500"><Icon name="heart-pulse" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Perubahan Fisik</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Perhatikan perubahan kondisi tubuh, seperti mata merah atau pupil yang tampak tidak biasa, penurunan berat badan, tremor, dan pola tidur yang berubah.</p>
                                    </div>
                                </article>
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600"><Icon name="brain" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Perubahan Perilaku & Emosi</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Perubahan suasana hati yang tajam, kecemasan, sikap tertutup, atau perubahan kebiasaan sehari-hari dapat menjadi tanda untuk memberikan perhatian.</p>
                                    </div>
                                </article>
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600"><Icon name="users-round" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Perubahan Sosial & Akademik</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Menarik diri dari teman, sering tidak hadir, atau kesulitan menjalankan tanggung jawab akademik dapat menjadi alasan untuk menyapa dan menawarkan bantuan.</p>
                                    </div>
                                </article>
                                <div className="flex items-start gap-3 rounded-xl bg-sky-50 border border-sky-100 p-4 text-xs leading-relaxed text-slate-700">
                                    <Icon name="info-circle" className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                                    <p>Gejala tersebut bukan diagnosis pasti. Sampaikan kepedulian tanpa menghakimi dan arahkan untuk berkonsultasi dengan tenaga profesional.</p>
                                </div>
                            </div>
                        </div>

                        <div className="hidden">
                        {/* Sub-Header Section */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">Kenali Gejala Sejak Awal</h3>
                                <p className="text-slate-500 text-sm">
                                    Kenali indikasi awal sedini mungkin untuk penanganan tepat.
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-rose-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200 self-start sm:self-auto shadow-xs">
                                <span>*</span>
                                <span>Deteksi Cepat & Tindakan Terukur</span>
                            </div>
                        </div>

                        {/* Banner Biru Tua */}
                        <div className="bg-[#0B3C65] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                            <div className="space-y-2 relative z-10">
                                <div className="inline-flex items-center gap-1.5 bg-white/10 text-white px-3 py-1 rounded-full text-xs font-medium border border-white/10 backdrop-blur-xs">
                                    <span>🔒</span>
                                    <span>100% Terenkripsi & Anonim</span>
                                </div>
                                <h4 className="text-xl sm:text-2xl font-bold tracking-tight">
                                    Kenali Gejala Sejak Awal
                                </h4>
                                <p className="text-blue-100 text-sm max-w-xl">
                                    Deteksi dini lindungi masa depan rekan di sekitar Anda.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 relative z-10">
                                <button className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-xl text-xs font-medium transition-all shadow-sm">
                                    💬 Konsultasi Cepat
                                </button>
                            </div>
                        </div>

                        {/* Grid 2 Kartu Gejala */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Kartu Fisik */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-xs font-semibold border border-rose-100">
                                            KRITIS
                                        </span>
                                        <span className="text-rose-500">🩺</span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Perubahan Fisik
                                        </h5>
                                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">TANDA BIOLOGIS KASAT MATA</span>
                                    </div>
                                    <div className="space-y-3">
                                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                                <span>👁️</span> <span>Mata merah & pupil abnormal</span>
                                            </div>
                                            <p className="text-slate-600 text-xs pl-6">Perubahan drastis pada ukuran pupil mata.</p>
                                        </div>
                                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                                <span>⚡</span> <span>Penurunan fisik & tremor</span>
                                            </div>
                                            <p className="text-slate-600 text-xs pl-6">Berat badan merosot cepat serta gemetar tidak wajar.</p>
                                        </div>
                                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                                <span>🌙</span> <span>Wajah pucat & pola tidur kacau</span>
                                            </div>
                                            <p className="text-slate-600 text-xs pl-6">Insomnia parah bergantian dengan lemas berkepanjangan.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Kartu Perilaku & Sosial */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="bg-sky-50 text-sky-700 px-3 py-1 rounded-full text-xs font-semibold border border-sky-100">
                                            SOSIAL
                                        </span>
                                        <span className="text-sky-500">🧠</span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Perubahan Perilaku & Sosial
                                        </h5>
                                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">INTERAKSI SOSIAL DI KAMPUS</span>
                                    </div>
                                    <div className="space-y-3">
                                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                                <span>🚫</span> <span>Menarik diri & membolos</span>
                                            </div>
                                            <p className="text-slate-600 text-xs pl-6">Meninggalkan pergaulan kampus dan absensi melonjak.</p>
                                        </div>
                                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                                <span>🛡️</span> <span>Sikap sangat tertutup</span>
                                            </div>
                                            <p className="text-slate-600 text-xs pl-6">Menghindar saat diajak interaksi dan defensif berlebihan.</p>
                                        </div>
                                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                                <span>💢</span> <span>Fluktuasi emosi drastis</span>
                                            </div>
                                            <p className="text-slate-600 text-xs pl-6">Mudah tersinggung, agresif tiba-tiba, atau tampak sangat cemas tanpa alasan.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        </div>
                    </div>
                )}
		</>
	);
}