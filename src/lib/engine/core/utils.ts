export const createRandomId = (length = 16): string => {
	const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	const len = chars.length;
	const bytes = new Uint8Array(length);
	globalThis.crypto?.getRandomValues(bytes);
	let id = '';
	for (let i = 0; i < length; i++) {
		id += chars[bytes[i] % len];
	}
	return id;
};
