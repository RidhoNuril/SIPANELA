import Icon from '../../../components/common/Icon.jsx';

// Menampilkan ringkasan landasan hukum pencegahan narkoba.
export default function LandasanHukumSection() {
    return (
        <section className="max-w-7xl mx-auto px-6 py-16">
            <div className="text-center max-w-2xl mx-auto mb-12">
                <h2 className="text-2xl md:text-3xl font-bold text-[#0B3C65] mb-3">
                    Landasan Hukum & Regulasi Narkotika
                </h2>
                <p className="text-gray-500 text-sm">
                    Payung hukum resmi yang melindungi pelapor, menjamin hak rehabilitasi, dan menindak tegas peredaran gelap zat adiktif di lingkungan perguruan tinggi.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Card 1 */}
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-semibold bg-[#AFE4F6] text-[#0B3C65] px-3 py-1 rounded-xl">
                                UU No. 35 Th 2009
                            </span>
                            <div className="w-8 h-8 rounded-xl bg-[#AFE4F6]/50 flex items-center justify-center text-[#0B3C65]">
                                <Icon name="shield-check" className="w-4 h-4 text-[#1A9CC8]" />
                            </div>
                        </div>
                        <h3 className="text-lg font-bold text-[#0B3C65] mb-1">
                            Hak Rehabilitasi & Perlindungan Pelapor
                        </h3>
                        <p className="text-xs font-semibold text-[#1A9CC8] mb-4">
                            Pasal 54 & Pasal 106 UU Narkotika
                        </p>
                        <p className="text-gray-600 text-xs leading-relaxed">
                            Menegaskan pecandu wajib direhabilitasi medis & sosial, serta masyarakat yang memberikan informasi dugaan tindak pidana berhak atas perlindungan hukum dan jaminan kerahasiaan identitas seutuhnya.
                        </p>
                    </div>
                </div>

                {/* Card 2 */}
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-semibold bg-[#AFE4F6] text-[#0B3C65] px-3 py-1 rounded-xl">
                                UU No. 31 Th 2014
                            </span>
                            <div className="w-8 h-8 rounded-xl bg-[#AFE4F6]/50 flex items-center justify-center text-[#0B3C65]">
                                <Icon name="shield-check" className="w-4 h-4 text-[#1A9CC8]" />
                            </div>
                        </div>
                        <h3 className="text-lg font-bold text-[#0B3C65] mb-1">
                            Imunitas & Kerahasiaan Whistleblower
                        </h3>
                        <p className="text-xs font-semibold text-[#1A9CC8] mb-4">
                            Pasal 10 jo UU No. 13 Tahun 2006 (LPSK)
                        </p>
                        <p className="text-gray-600 text-xs leading-relaxed">
                            Saksi, korban, atau pelapor tidak dapat dituntut pidana maupun perdata atas laporan yang diberikan dengan iktikad baik, serta identitas diri wajib dirahasiakan oleh seluruh instansi pemeriksa.
                        </p>
                    </div>
                </div>

                {/* Card 3 */}
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-semibold bg-[#AFE4F6] text-[#0B3C65] px-3 py-1 rounded-xl">
                                Inpres No. 2 Th 2020
                            </span>
                            <div className="w-8 h-8 rounded-xl bg-[#AFE4F6]/50 flex items-center justify-center text-[#0B3C65]">
                                <Icon name="shield-check" className="w-4 h-4 text-[#1A9CC8]" />
                            </div>
                        </div>
                        <h3 className="text-lg font-bold text-[#0B3C65] mb-1">
                            Mandat Aksi Nasional P4GN Kampus
                        </h3>
                        <p className="text-xs font-semibold text-[#1A9CC8] mb-4">
                            SK Rektor POLINELA & Satgas P4GN
                        </p>
                        <p className="text-gray-600 text-xs leading-relaxed">
                            Instruksi pencegahan & pemberantasan penyalahgunaan peredaran gelap narkotika di satuan perguruan tinggi vokasi dengan sanksi tegas Zero Tolerance dan komitmen Kampus Bersih Narkoba (Bersinar).
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}