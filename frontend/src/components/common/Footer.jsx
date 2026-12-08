import { Link } from 'react-router-dom';
import Icon from './Icon';

const navigationLinks = [
	{ label: 'Beranda', to: '/' },
	{ label: 'Tentang Satgas', to: '/tentang' },
	{ label: 'Artikel', to: '/artikel' },
	{ label: 'Pelaporan', to: '/lapor' },
];
const copyrightYear = new Date().getFullYear();

// Menampilkan informasi penutup dan tautan pendukung pada halaman publik.
export default function Footer() {
	return (
		<footer className="w-full bg-[#F1F6FA]">
			<div className="overflow-hidden border border-[#D7E5ED] bg-[#0B3C65] text-white shadow-[0_12px_35px_rgba(11,60,101,0.12)]">
				<div className="max-w-7xl mx-auto z-10 grid grid-cols-1 gap-10 xl:px-0 px-6 py-8 sm:py-10 md:grid-cols-3 lg:gap-12">
					<div className="max-w-full">
						<Link to="/" className="inline-flex items-center gap-4" aria-label="SIPANELA Beranda">
							<div className="bg-white rounded-lg p-1">
								<img src="/logo_sipanela.svg" alt="" className="h-10 w-10 object-contain" />
							</div>
							<span>
								<span className="block text-xl font-extrabold tracking-wide">SIPANELA</span>
								<span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-[#B7D9E7]">
									Satgas Anti Narkoba POLINELA
								</span>
							</span>
						</Link>

						<p className="mt-5 max-w-sm text-sm leading-relaxed text-[#D6E6EF]">
							Sistem pelaporan dan edukasi untuk mendukung lingkungan kampus POLINELA yang aman dan bebas narkoba.
						</p>
						<div className="mt-5 flex items-center gap-3" aria-label="Media sosial SIPANELA">
							<a href="https://www.instagram.com/satgasantinarkoba_polinela/" target="_blank" rel="noopener noreferrer"
								role="img"
								aria-label="Instagram"
								className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#D6E6EF] transition-colors hover:bg-white/10"
							>
								<svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
									<rect x="3" y="3" width="18" height="18" rx="5" />
									<circle cx="12" cy="12" r="4" />
									<circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
								</svg>
							</a>
							<a href="https://www.youtube.com" target="_blank" rel="noopener noreferrer"
								role="img"
								aria-label="YouTube"
								className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#D6E6EF] transition-colors hover:bg-white/10"
							>
								<svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
									<path d="M23 7.1a3 3 0 0 0-2.1-2.1C19 4.5 12 4.5 12 4.5s-7 0-8.9.5A3 3 0 0 0 1 7.1 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.9 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.9 31 31 0 0 0-.5-4.9ZM9.7 15.2V8.8l5.6 3.2-5.6 3.2Z" />
								</svg>
							</a>
							<a href="https://www.facebook.com" target="_blank" rel="noopener noreferrer"
								role="img"
								aria-label="Facebook"
								className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#D6E6EF] transition-colors hover:bg-white/10"
							>
								<span aria-hidden="true" className="text-xl font-bold leading-none">f</span>
							</a>
						</div>
					</div>

					<nav aria-label="Peta situs">
						<h2 className="text-sm font-bold text-white">Jelajahi SIPANELA</h2>
						<ul className="mt-4 space-y-3 text-sm text-[#D6E6EF]">
							{navigationLinks.map(({ label, to }) => (
								<li key={to}>
									<Link className="transition-colors hover:text-white hover:underline hover:underline-offset-4" to={to}>
										{label}
									</Link>
								</li>
							))}
						</ul>
					</nav>

					<div>
						<h2 className="text-sm font-bold text-white">Kontak Layanan Satgas</h2>
						<p className="mt-3 text-sm leading-relaxed text-[#D6E6EF]">
							Untuk informasi layanan Satgas Anti Narkoba POLINELA, hubungi:
						</p>
						<a
							href="#"
							className="mt-4 inline-flex items-start gap-3 rounded-xl border border-white/15 bg-white/5 p-3 transition-colors hover:bg-white/10"
						>
							<span className="mt-0.5 text-[#70D0E5]">
								<Icon name="telephone" className="h-4 w-4" />
							</span>
							<span>
								<span className="block text-xs text-[#B7D9E7]">Informasi Kontak Satgas</span>
								<span className="mt-1 block text-sm font-semibold text-white">(0721) 703955 / Ext. 1109</span>
							</span>
						</a>
					</div>
				</div>

					<div className="relative max-w-7xl mx-auto border-t-white border-t z-10 flex flex-col gap-1 p-6 text-xs text-[#082F50] sm:flex-row items-center justify-center sm:px-10">
						<p className='text-white'>© {copyrightYear} SIPANELA — Satgas Anti Narkoba Politeknik Negeri Lampung</p>
					</div>
			</div>
		</footer>
	);
}