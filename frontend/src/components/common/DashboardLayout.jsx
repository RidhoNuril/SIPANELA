import { useState } from 'react';
import DashboardNavbar from './DashboardNavbar';
import Sidebar from './Sidebar';

// Menyusun kerangka dashboard dengan navigasi dan area konten halaman.
export default function DashboardLayout({ children }) {
	const [isSidebarMinimized, setIsSidebarMinimized] = useState(
		() => localStorage.getItem('sipanela-sidebar-minimized') === 'true'
	);

	function handleToggleSidebar() {
		const nextMinimized = !isSidebarMinimized;
		localStorage.setItem('sipanela-sidebar-minimized', String(nextMinimized));
		setIsSidebarMinimized(nextMinimized);
	}

	return (
		<div className="min-h-screen bg-[#F1F5F9] flex flex-col max-h-screen">
			<div className="flex sm:max-h-screen bg-[#F1F5F9]">
				<Sidebar isMinimized={isSidebarMinimized} />
				<div className="flex min-w-0 flex-1 flex-col min-h-screen max-w-screen overflow-x-auto transition-all duration-300 ease-in-out">
					<DashboardNavbar onToggleSidebar={handleToggleSidebar} isMinimized={isSidebarMinimized} />
					<main className="min-w-0 flex-1 px-6 sm:px-8 pb-8 pt-28 sm:pt-8 overflow-auto max-w-screen sm:max-h-[calc(100vh-80px)] transition-all duration-300 ease-in-out">
						{children}
					</main>
				</div>
			</div>
		</div>
	);
}