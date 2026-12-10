import Icon from '../../../../components/common/Icon.jsx';

// Menampilkan materi dampak penyalahgunaan narkoba pada tab edukasi.
export default function DampakNarkobaTab({ activeTab, educationImages }) {
	return (
		<>
                {/* 4. TAB: DAMPAK NARKOBA */}
                {activeTab === 'dampak' && (
                    <div className="space-y-8 animate-fadeIn">
                        <div className="bg-[#0B3C65] rounded-2xl p-6 sm:p-8 text-white">
                            <h4 className="text-xl font-bold">Pahami Risiko Sebelum Terlambat</h4>
                            <p className="mt-2 text-sm text-blue-100">Penyalahgunaan narkoba dapat berdampak pada kesehatan, relasi, pendidikan, dan masa depan.</p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.25fr] gap-10 items-center">
                            <div className="relative min-h-95 sm:min-h-105">
                                <img
                                    src={educationImages.imageDampak.img1}
                                    alt="Mahasiswa berjalan di perpustakaan dengan deretan buku"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute left-0 top-0 h-85 sm:h-97.5 w-[78%] rounded-2xl object-cover"
                                />
                                <img
                                    src={educationImages.imageDampak.img2}
                                    alt="Teman-teman saling mendukung"
                                    loading="lazy"
                                    decoding="async"
                                    className="absolute right-0 bottom-0 h-38.75 w-[58%] rounded-xl border-8 border-white object-cover shadow-lg"
                                />
                            </div>

                            <div className="space-y-5">
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500"><Icon name="heart-pulse" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Dampak Fisik & Kesehatan</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Dapat mengganggu fungsi otak dan organ vital, menurunkan konsentrasi, serta meningkatkan risiko kondisi kesehatan yang serius.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-600 font-medium">Dukungan:</span> Pemulihan dan penanganan sebaiknya dilakukan bersama tenaga kesehatan.</p>
                                    </div>
                                </article>
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600"><Icon name="brain" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Dampak Psikologis & Sosial</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Kecemasan, perubahan suasana hati, dan ketergantungan dapat memengaruhi hubungan dengan keluarga, teman, dan lingkungan sekitar.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-600 font-medium">Ingat:</span> Dukungan tanpa stigma membantu seseorang mencari pertolongan.</p>
                                    </div>
                                </article>
                                <article className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600"><Icon name="scale" className="w-5 h-5" /></div>
                                    <div>
                                        <h5 className="text-base font-bold text-slate-900">Dampak Hukum & Akademik</h5>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">Penyalahgunaan dan peredaran narkotika memiliki konsekuensi hukum berdasarkan peraturan yang berlaku, serta dapat mengganggu proses studi dan rencana masa depan.</p>
                                        <p className="mt-1 text-xs text-slate-600 leading-relaxed"><span className="text-sky-600 font-medium">Sikap kampus:</span> Patuhi aturan POLINELA dan manfaatkan kanal bantuan yang tersedia.</p>
                                    </div>
                                </article>
                            </div>
                        </div>

                        <div className="hidden">
                        {/* Sub-Header Section */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">Dampak Bahaya Narkoba</h3>
                                <p className="text-slate-500 text-sm">
                                    Ketahui konsekuensi fatal bagi kesehatan fisik, stabilitas mental, masa depan akademik, serta ancaman pidana hukum.
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200 self-start sm:self-auto shadow-xs">
                                <span>⚖️</span>
                                <span>UU No. 35/2009 & Tata Tertib Mahasiswa POLINELA</span>
                            </div>
                        </div>

                        {/* Banner Biru Tua */}
                        <div className="bg-[#0B3C65] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                            <div className="space-y-2 relative z-10">
                                <div className="inline-flex items-center gap-1.5 bg-white/10 text-white px-3 py-1 rounded-full text-xs font-medium border border-white/10 backdrop-blur-xs">
                                    <span>⚠️</span>
                                    <span>Konsekuensi Nyata & Fatal</span>
                                </div>
                                <h4 className="text-xl sm:text-2xl font-bold tracking-tight">
                                    Pahami Risiko Sebelum Terlambat
                                </h4>
                                <p className="text-blue-100 text-sm max-w-xl">
                                    Penyalahgunaan zat adiktif merusak masa depan civitas akademika secara permanen.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 relative z-10">
                                <span className="bg-white/10 text-white px-3.5 py-1.5 rounded-full text-xs font-medium border border-white/10 backdrop-blur-xs">
                                    3 Aspek Kerusakan
                                </span>
                                <span className="bg-rose-500/20 text-rose-200 px-3.5 py-1.5 rounded-full text-xs font-medium border border-rose-500/30 backdrop-blur-xs">
                                    Zero Tolerance Kampus
                                </span>
                            </div>
                        </div>

                        {/* Grid 3 Kartu Dampak */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Kartu 1 */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-400">01</span>
                                        <span className="bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-xs font-semibold border border-rose-100">
                                            FISIK & ORGAN
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Kerusakan Otak & Organ Vital
                                        </h5>
                                    </div>
                                    <div className="space-y-3 text-slate-600 text-xs leading-relaxed">
                                        <div className="flex items-start gap-2">
                                            <span className="text-rose-500 font-bold mt-0.5">✖</span>
                                            <p>Kerusakan sel saraf otak permanen yang menurunkan daya kognitif, daya ingat, dan konsentrasi belajar.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-rose-500 font-bold mt-0.5">✖</span>
                                            <p>Gangguan fungsi kardiovaskular, risiko gagal jantung akut, serta potensi fatal overdosis mendadak.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                    <span className="text-xs font-bold text-slate-800 block">Fakta Medis:</span>
                                    <p className="text-slate-600 text-xs leading-relaxed">
                                        Adiksi merusak sistem dopamin alami otak sehingga pemulihan membutuhkan terapi jangka panjang.
                                    </p>
                                </div>
                            </div>

                            {/* Kartu 2 */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-400">02</span>
                                        <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-100">
                                            PSIKOLOGIS
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Gangguan Mental & Emosional
                                        </h5>
                                    </div>
                                    <div className="space-y-3 text-slate-600 text-xs leading-relaxed">
                                        <div className="flex items-start gap-2">
                                            <span className="text-rose-500 font-bold mt-0.5">✖</span>
                                            <p>Depresi berat, kecemasan akut, paranoid tidak beralasan, serta risiko episode psikosis halusinatif.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-rose-500 font-bold mt-0.5">✖</span>
                                            <p>Perubahan kepribadian ekstrem, hilangnya motivasi belajar, dan apatis terhadap masa depan diri.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                    <span className="text-xs font-bold text-slate-800 block">Realitas Klinis:</span>
                                    <p className="text-slate-600 text-xs leading-relaxed">
                                        Ketergantungan psikologis memicu perubahan perilaku drastis yang merusak relasi keluarga dan teman.
                                    </p>
                                </div>
                            </div>

                            {/* Kartu 3 */}
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-400">03</span>
                                        <span className="bg-sky-50 text-sky-700 px-3 py-1 rounded-full text-xs font-semibold border border-sky-100">
                                            HUKUM & AKADEMIK
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="text-lg font-bold text-slate-900 leading-snug">
                                            Konsekuensi Hukum & Kampus
                                        </h5>
                                    </div>
                                    <div className="space-y-3 text-slate-600 text-xs leading-relaxed">
                                        <div className="flex items-start gap-2">
                                            <span className="text-rose-500 font-bold mt-0.5">✖</span>
                                            <p>Ancaman pidana penjara 4 hingga 20 tahun atau seumur hidup berdasarkan regulasi UU RI No. 35 Tahun 2009.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-rose-500 font-bold mt-0.5">✖</span>
                                            <p>Pencabutan status mahasiswa (Drop Out secara tidak hormat), pencabutan beasiswa, dan catatan kriminal permanen di SKCK.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                                    <span className="text-xs font-bold text-emerald-700 block">Ketentuan POLINELA:</span>
                                    <p className="text-slate-600 text-xs leading-relaxed">
                                        Kebijakan Zero Tolerance menjatuhkan sanksi pemecatan langsung tanpa toleransi bagi pengedar maupun pengguna aktif.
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