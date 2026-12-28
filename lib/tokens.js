// Random tokens and their hashes. Web Crypto only, so it runs in a Cloudflare Worker and in Node.

const toBase64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// 32 random bytes, base64url (43 characters).
export function newToken() {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

// SHA-256 of the token as lowercase hex: the only form of a token the server stores.
export async function hashToken(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
