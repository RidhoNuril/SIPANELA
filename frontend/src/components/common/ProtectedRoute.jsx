import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/authContext.js';
import Toast from './Toast.jsx';

const ROLE_HOME = {
	superadmin: '/dashboard',
	petugas: '/dashboard',
	pelapor: '/dashboard/status',
};

// Mengarahkan pengguna yang belum masuk atau tidak memiliki peran yang sesuai.
export default function ProtectedRoute({ allowedRoles, children }) {
	const { user, isLoading, authError, refreshUser } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const [toast, setToast] = useState(() => location.state?.authToast ?? null);

	useEffect(() => {
		if (!location.state?.authToast) return;
		navigate(`${location.pathname}${location.search}${location.hash}`, {
			replace: true,
			state: null,
		});
	}, [location.hash, location.pathname, location.search, location.state, navigate]);

	if (isLoading) {
		return <div className="flex min-h-screen items-center justify-center gap-2"><span className="h-5 w-5 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3C65]" /> Memeriksa sesi...</div>;
	}

	if (authError) {
		return (
			<div className="flex min-h-screen flex-col items-center justify-center gap-3">
				<p role="alert">Sesi gagal diperiksa. Periksa koneksi lalu coba lagi.</p>
				<button type="button" onClick={refreshUser} className="text-[#0B3C65] underline">
					Coba lagi
				</button>
			</div>
		);
	}

	if (!user) {
		return <Navigate to="/login" state={{ from: location }} replace />;
	}

	if (allowedRoles && !allowedRoles.includes(user.role)) {
		return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
	}

	return (
		<>
			{children}
			<Toast
				isOpen={Boolean(toast)}
				type={toast?.type}
				title={toast?.title}
				message={toast?.message}
				onClose={() => setToast(null)}
			/>
		</>
	);
}