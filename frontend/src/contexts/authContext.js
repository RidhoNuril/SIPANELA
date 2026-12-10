import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

// Mengambil konteks autentikasi aktif dengan pemeriksaan provider.
export function useAuth() {
	const context = useContext(AuthContext);

	if (!context) {
		throw new Error('useAuth harus digunakan di dalam AuthProvider.');
	}

	return context;
}