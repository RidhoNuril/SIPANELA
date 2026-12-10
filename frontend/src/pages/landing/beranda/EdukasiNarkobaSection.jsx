import { useState } from 'react';
import JenisNarkobaTab from './education/JenisNarkobaTab.jsx';
import PencegahanTab from './education/PencegahanTab.jsx';
import GejalaPenyalahgunaanTab from './education/GejalaPenyalahgunaanTab.jsx';
import DampakNarkobaTab from './education/DampakNarkobaTab.jsx';

// Mengelola tab materi edukasi narkoba.
export default function EdukasiNarkobaSection({ educationImages }) {
    // State untuk melacak tab aktif: 'jenis', 'pencegah', 'gejala', atau 'dampak'
    const [activeTab, setActiveTab] = useState('jenis');

    // Daftar tab navigasi dan page dots
    const tabs = [
        { id: 'jenis', label: 'Jenis-Jenis Narkoba' },
        { id: 'pencegah', label: 'Cara Mencegah' },
        { id: 'gejala', label: 'Ciri Ciri Pemakai' },
        { id: 'dampak', label: 'Dampak Narkoba' }
    ];

    return (
        <section id="edukasi" className="bg-white py-16">
            <div className="max-w-7xl mx-auto space-y-8 px-6">

                {/* Header Utama */}
                <div className="space-y-3">
                    <h2 className="text-3xl font-bold text-[#0B3C65] tracking-tight">
                        Edukasi & Pencegahan Narkoba
                    </h2>
                    <p className="text-slate-600 max-w-3xl text-sm sm:text-base leading-relaxed">
                        Komitmen terintegrasi Politeknik Negeri Lampung dalam mewujudkan lingkungan akademik yang bersih dari peredaran gelap narkotika melalui pemahaman gejala, perlindungan hukum, dan tindakan preventif terukur.
                    </p>

                    {/* Navigasi Tab / Pill Menu (Interaktif) */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 pb-4">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                aria-pressed={activeTab === tab.id}
                                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                                    activeTab === tab.id
                                        ? 'bg-[#0B3C65] text-white shadow-sm'
                                        : 'text-slate-600 hover:bg-[#0B3C65]/5'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                <JenisNarkobaTab activeTab={activeTab} educationImages={educationImages} />
                <PencegahanTab activeTab={activeTab} educationImages={educationImages} />
                <GejalaPenyalahgunaanTab activeTab={activeTab} educationImages={educationImages} />
                <DampakNarkobaTab activeTab={activeTab} educationImages={educationImages} />
                {/* ================= NAVIGATION PAGE DOTS ================= */}
                <div className="flex items-center justify-center gap-3 pt-6">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                aria-label={`Pindah ke tab ${tab.label}`}
                                aria-pressed={isActive}
                                className={`transition-all duration-300 rounded-full ${
                                    isActive
                                        ? 'w-10 h-3 bg-[#0B3C65]' // Dot aktif berbentuk kapsul melebar sesuai gambar referensi[cite: 5]
                                        : 'w-3 h-3 bg-slate-200 hover:bg-slate-300' // Dot tidak aktif berbentuk lingkaran kecil
                                }`}
                            />
                        );
                    })}
                </div>

            </div>
        </section>
    );
}