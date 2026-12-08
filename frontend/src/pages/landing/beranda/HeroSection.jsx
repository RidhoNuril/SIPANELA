import { Link } from 'react-router-dom';
import Icon from '../../../components/common/Icon.jsx';

// Menampilkan banner utama dan kendali pergantian gambar.
export default function HeroSection({ heroImages, activeImage, changeImage }) {
    return (

        <section className="max-w-7xl mx-auto sm:px-6 sm:py-6">
            <div className="relative sm:rounded-xl overflow-hidden shadow-2xl sm:h-auto h-[calc(100vh-80px)] sm:min-h-150 flex items-center text-white">
                {/* Background Image with Overlay */}
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <div
                        className="flex h-full w-full transition-transform duration-700 ease-in-out"
                        style={{ transform: `translateX(-${activeImage * 100}%)` }}
                    >
                        {heroImages.map((image, index) => (
                            <div key={index} className="relative h-full w-full shrink-0 grow-0">
                                <img
                                    src={image.src}
                                    alt={image.alt}
                                    width={1200}
                                    height={800}
                                    fetchPriority='high'
                                    decoding='async'
                                    className="w-full h-full object-cover object-center"
                                />
                            </div>
                        ))}
                    </div>

                    {/* Gradient overlay di atas gambar */}
                    <div className="absolute inset-0 bg-linear-to-r from-[#0B3C65]/95 sm:via-[#0B3C65]/60 via-[#0B3C65]/80 sm:to-[#0B3C65]/0 to-[#0B3C65]/60 pointer-events-none"></div>
                </div>

                {/* Navigation Arrows */}
                <button
                    onClick={() => changeImage('left')}
                    className="absolute sm:left-4 left-2 z-20 w-10 h-10 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md flex items-center justify-center text-white transition-all shadow-lg"
                    aria-label="Foto sebelumnya"
                >
                    <Icon name="arrow-left-outline" className="w-5 h-5" />
                </button>
                <button
                    onClick={() => changeImage('right')}
                    className="absolute sm:right-4 right-2 z-20 w-10 h-10 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md flex items-center justify-center text-white transition-all shadow-lg"
                    aria-label="Foto berikutnya"
                >
                    <Icon name="arrow-right-outline" className="w-5 h-5" />
                </button>

                {/* Content */}
                <div className="relative z-10 max-w-2xl sm:px-16 px-14 md:px-20 py-12">
                    <h1 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight mb-4 text-white">
                        Wujudkan Kampus POLINELA yang Aman, Bersih, dan Terbebas dari Bahaya Narkoba
                    </h1>
                    <p className="text-gray-200 text-sm md:text-base leading-relaxed mb-8">
                        Laporaan tertutup, perlindungan saksi, dan bimbingan ahli tanpa catatan diskriminasi akademik.
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                        <Link to="/lapor" className="px-6 py-3 rounded-xl bg-[#27AED2] hover:bg-[#1A9CC8] text-white font-medium text-sm flex items-center gap-2 shadow-lg transition-all">
                            <span>Buat Laporan</span>
                            <Icon name="arrow-right-outline" className="w-4 h-4" />
                        </Link>
                        <a href="/#edukasi" className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/30 text-white font-medium text-sm flex items-center gap-2 transition-all">
                            <Icon name="book-open" className="w-4 h-4 text-[#27AED2]" />
                            <span>Jelajahi Edukasi</span>
                        </a>
                        <a href="https://sipanela.web.id/sipanela.apk?v=8" className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white font-medium text-sm flex items-center gap-2 shadow-lg transition-all">
                            Download App
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}