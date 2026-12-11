import { useState, useEffect, useCallback } from 'react';
import Footer from '../../components/common/Footer.jsx';
import Navbar from '../../components/common/Navbar.jsx';
import { getHeroImages, HERO_IMAGES, EDUCATION_IMAGE } from '../../services/berandaService.js';
import HeroSection from './beranda/HeroSection.jsx';
import LandasanHukumSection from './beranda/LandasanHukumSection.jsx';
import EdukasiNarkobaSection from './beranda/EdukasiNarkobaSection.jsx';
import StepsSection from './beranda/StepsSection.jsx';
import FAQSection from './beranda/FAQSection.jsx';

// Menyusun halaman utama beserta bagian informasi dan edukasinya.
export default function Beranda() {
    // Menyimpan gambar aktif dan daftar gambar yang digunakan carousel utama.
    const [activeImage, setActiveImage] = useState(0);
    const [heroImages, setHeroImages] = useState(HERO_IMAGES);

    useEffect(() => {
        getHeroImages()
            .then(setHeroImages)
            .catch((error) => console.error('Gagal memuat gambar utama.', error));
    }, []);

    const changeImage = useCallback((direction) => {
        setActiveImage((current) =>
            direction === 'right'
                ? (current + 1) % heroImages.length
                : (current - 1 + heroImages.length) % heroImages.length
        );
    }, [heroImages.length]);

    useEffect(() => {
        // Set interval berganti gambar setiap 3 detik
        const interval = setInterval(() => {
            changeImage('right');
        }, 7000);

        // Cleanup interval saat komponen di-unmount atau callback berubah
        return () => clearInterval(interval);
    }, [changeImage, activeImage]);

    return (
        <div className="min-h-screen bg-white flex flex-col text-[#1E293B]">
            <Navbar activePage="Beranda" />

            <main className="flex-1">
                {/* Hero Section */}
                <HeroSection
                    heroImages={heroImages}
                    activeImage={activeImage}
                    changeImage={changeImage}
                />

                {/* Landasan Hukum & Regulasi Narkotika */}
                <LandasanHukumSection />

                {/* Edukasi Narkoba */}
                <EdukasiNarkobaSection educationImages={EDUCATION_IMAGE} />

                {/* 3 Langkah Sederhana Melaporkan */}
                <StepsSection />

                {/* Pertanyaan yang Sering Diajukan */}
                <FAQSection />
            </main>

            <Footer />
        </div>
    );
}