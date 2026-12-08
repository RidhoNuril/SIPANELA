import axios from 'axios';

const DEFAULT_CACHE_TTL = 300_000;
const conditionalGetCache = new Map();
let cacheGeneration = 0;

const apiBaseUrl =
	import.meta.env.VITE_API_URL ||
	import.meta.env.REACT_APP_API_URL ||
	'http://localhost:8000/api';
const apiOrigin = new URL(
	apiBaseUrl,
	typeof window === 'undefined' ? 'http://localhost' : window.location.origin,
).origin;

const api = axios.create({
	baseURL: apiBaseUrl,
	withCredentials: true,
	withXSRFToken: true,
});

// Meminta cookie CSRF sebelum mengirim permintaan yang memerlukan perlindungan sesi.
export async function getCsrfCookie() {
	await axios.get(`${apiOrigin}/sanctum/csrf-cookie`, {
		withCredentials: true,
		withXSRFToken: true,
	});
}

// Mengosongkan cache response agar permintaan berikutnya mengambil data terbaru.
export function invalidateCache() {
	cacheGeneration += 1;
	conditionalGetCache.clear();
}

export const clearApiResponseCache = invalidateCache;

// Membaca header response tanpa membedakan kapitalisasi nama header.
function getHeader(headers, name) {
	return typeof headers?.get === 'function'
		? headers.get(name)
		: headers?.[name.toLowerCase()] || headers?.[name];
}

// Mengambil response API dengan dukungan cache dan validasi bersyarat.
export async function getCached(url, options = {}) {
	const {
		ttl = DEFAULT_CACHE_TTL,
		revalidate = false,
		...requestConfig
	} = options;
	const cacheKey = api.getUri({ url, ...requestConfig });
	const cached = conditionalGetCache.get(cacheKey);

	if (cached && !revalidate && Date.now() < cached.expiresAt) {
		return { ...cached.response, data: cached.data, fromCache: true };
	}

	const generation = cacheGeneration;
	const headers = { ...requestConfig.headers };
	const acceptsStatus = requestConfig.validateStatus
		? (status) => status === 304 || requestConfig.validateStatus(status)
		: (status) => (status >= 200 && status < 300) || status === 304;
	if (cached?.etag) {
		headers['If-None-Match'] = cached.etag;
	}

	const response = await api.get(url, {
		...requestConfig,
		headers,
		validateStatus: acceptsStatus,
	});

	if (response.status === 304) {
		if (!cached) {
			const retryHeaders = { ...headers };
			delete retryHeaders['If-None-Match'];
			delete retryHeaders['if-none-match'];
			const retryResponse = await api.get(url, {
				...requestConfig,
				headers: retryHeaders,
				validateStatus: acceptsStatus,
			});
			if (retryResponse.status === 304) {
				throw new Error('API returned 304 without a cached response after an unconditional retry.');
			}
			return storeConditionalResponse(cacheKey, retryResponse, ttl, generation);
		}

		response.data = cached.data;
		response.notModified = true;
		response.fromCache = true;
		if (generation === cacheGeneration && ttl > 0) {
			conditionalGetCache.set(cacheKey, {
				...cached,
				expiresAt: Date.now() + ttl,
			});
		}

		return response;
	}

	return storeConditionalResponse(cacheKey, response, ttl, generation);
}

// Menyimpan response bersyarat beserta masa berlaku dan generasi cache.
function storeConditionalResponse(cacheKey, response, ttl, generation) {
	const etag = getHeader(response.headers, 'ETag');
	if (etag && ttl > 0 && generation === cacheGeneration) {
		conditionalGetCache.set(cacheKey, {
			data: response.data,
			etag,
			expiresAt: Date.now() + ttl,
			response,
		});
	}

	return response;
}

api.interceptors.request.use((config) => {
	if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase())) {
		invalidateCache();
	}

	return config;
});

api.interceptors.response.use(
	(response) => {
		if (['post', 'put', 'patch', 'delete'].includes(response.config.method?.toLowerCase())) {
			invalidateCache();
		}

		const payload = response.data;
		if (
			payload &&
			typeof payload === 'object' &&
			payload.status === 'success' &&
			Object.prototype.hasOwnProperty.call(payload, 'data')
		) {
			response.data = payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
				? { ...payload.data, status: payload.status, message: payload.message }
				: { status: payload.status, message: payload.message, data: payload.data };
		}

		return response;
	},
	(error) => {
		if (error.response?.status === 401 && typeof window !== 'undefined') {
			invalidateCache();
			window.dispatchEvent(new CustomEvent('auth:unauthorized'));
		}

		return Promise.reject(error);
	},
);

export default api;