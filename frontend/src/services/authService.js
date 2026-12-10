import api, { getCached, getCsrfCookie, invalidateCache } from '../api/axiosConfig.js';

// Mengirim kredensial ke API untuk memulai sesi pengguna.
export async function login(credentials) {
	invalidateCache();
	await getCsrfCookie();
	const response = await api.post('/login', credentials);
	return response.data;
}

// Mengirim data akun baru ke API pendaftaran.
export async function register(userData) {
	invalidateCache();
	await getCsrfCookie();
	const response = await api.post('/register', userData);
	return response.data;
}

// Mengambil identitas pengguna dari sesi aktif melalui API.
export async function getCurrentUser() {
	const response = await getCached('/user');
	return response.data;
}

// Mengakhiri sesi aktif melalui API.
export async function logout() {
	invalidateCache();
	await getCsrfCookie();
	const response = await api.post('/logout');
	return response.data;
}

// Mengirim perubahan kata sandi melalui API.
export async function changePassword(passwordData) {
	await getCsrfCookie();
	const response = await api.post('/change-password', passwordData);
	return response.data;
}

// Memulai permintaan pemulihan kata sandi melalui API.
export async function requestPasswordReset(email) {
	await getCsrfCookie();
	const response = await api.post('/forgot-password', { email });
	return response.data;
}

// Memverifikasi kode OTP pemulihan melalui API.
export async function verifyPasswordResetOtp(email, otp) {
	await getCsrfCookie();
	const response = await api.post('/verify-password-reset-otp', { email, otp });
	return response.data;
}

// Mengirim kata sandi baru dengan token pemulihan melalui API.
export async function resetPassword(resetToken, password, passwordConfirmation) {
	await getCsrfCookie();
	const response = await api.post('/reset-password', {
		reset_token: resetToken,
		password,
		password_confirmation: passwordConfirmation,
	});
	return response.data;
}