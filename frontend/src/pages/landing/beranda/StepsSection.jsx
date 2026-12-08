import { Link } from 'react-router-dom';

// Menampilkan tahapan sederhana untuk membuat laporan.
export default function StepsSection() {
    return (
        <section className="py-16 border-t border-b border-gray-100">
            <div className="max-w-7xl mx-auto px-6">
                <div className="text-center max-w-2xl mx-auto mb-16">
                    <h2 className="text-2xl md:text-3xl font-bold text-[#0B3C65] mb-3">
                        3 Langkah Sederhana Melaporkan
                    </h2>
                    <p className="text-gray-500 text-sm">
                        Desain alur yang efisien untuk meminimalkan beban mental pelapor dalam hitungan menit.
                    </p>
                </div>

                {/* Stepper Card Box */}
                <div className="bg-white rounded-xl border border-gray-200 p-8 md:p-12 shadow-sm max-w-4xl mx-auto">
                    {/* Stepper Header line */}
                    <div className="relative mb-12">
                        <div className="absolute top-1/3 left-[20%] right-[20%] h-0.5 bg-gray-200 z-0"></div>
                        <div className="relative z-10 flex justify-between max-w-xl mx-auto">
                            {/* Step 1 indicator */}
                            <div className="flex flex-col items-center">
                                <div className="w-10 h-10 rounded-full bg-[#0B3C65] text-white flex items-center justify-center font-bold text-sm shadow-md ring-4 ring-white">
                                    1
                                </div>
                                <span className="text-xs font-semibold text-[#0B3C65] mt-2">Detail Kejadian</span>
                            </div>
                            {/* Step 2 indicator */}
                            <div className="flex flex-col items-center">
                                <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-bold text-sm ring-4 ring-white">
                                    2
                                </div>
                                <span className="text-xs font-medium text-gray-600 mt-2">Titik Lokasi</span>
                            </div>
                            {/* Step 3 indicator */}
                            <div className="flex flex-col items-center">
                                <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-bold text-sm ring-4 ring-white">
                                    3
                                </div>
                                <span className="text-xs font-medium text-gray-600 mt-2">Konfirmasi</span>
                            </div>
                        </div>
                    </div>

                    {/* Step Descriptions Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4 border-t border-gray-100">
                        <div>
                            <span className="text-[10px] font-bold text-[#1A9CC8] bg-[#AFE4F6]/50 px-2.5 py-1 rounded-xl uppercase tracking-wider">
                                Tahap 1
                            </span>
                            <h4 className="text-sm font-bold text-[#0B3C65] mt-2 mb-1">
                                Tulis Kronologi
                            </h4>
                            <p className="text-gray-600 text-xs leading-relaxed">
                                Pilih kategori dugaan dan tuliskan fakta yang diketahui secara objektif.
                            </p>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold text-[#1A9CC8] bg-[#AFE4F6]/50 px-2.5 py-1 rounded-xl uppercase tracking-wider">
                                Tahap 2
                            </span>
                            <h4 className="text-sm font-bold text-[#0B3C65] mt-2 mb-1">
                                Tentukan Lokasi
                            </h4>
                            <p className="text-gray-600 text-xs leading-relaxed">
                                Pilih gedung perkuliahan, laboratorium, asrama, atau lingkungan lingkar luar POLINELA yang bersangkutan.
                            </p>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold text-[#1A9CC8] bg-[#AFE4F6]/50 px-2.5 py-1 rounded-xl uppercase tracking-wider">
                                Tahap 3
                            </span>
                            <h4 className="text-sm font-bold text-[#0B3C65] mt-2 mb-1">
                                Konfirmasi
                            </h4>
                            <p className="text-gray-600 text-xs leading-relaxed">
                                Konfirmasi bahwa laporan yang anda lakukan bukan laporan palsu dan dapat dipertimbangkan kebenarannya.
                            </p>
                        </div>
                    </div>

                    {/* Action Button */}
                    <div className="mt-10 text-center">
                        <Link to="/lapor" className="px-8 py-3.5 rounded-xl bg-[#0B3C65] hover:bg-[#093050] text-white font-medium text-sm inline-flex items-center gap-3 shadow-md transition-all">
                            <span>Buka Formulir Pelaporan</span>
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}