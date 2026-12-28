// Session cookie of an account. The cookie holds a random value; the server only keeps its hash (lib/accounts.js).
export const SESSION_COOKIE = 'fluo_session';
const ONE_YEAR = 60 * 60 * 24 * 365;

export function readCookie(header, name) {
  for (const part of (header ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return null;
}

const attributes = (maxAge, secure) => `Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;

export function sessionCookie(token, { secure }) {
  return `${SESSION_COOKIE}=${token}; ${attributes(ONE_YEAR, secure)}`;
}

export function clearedSessionCookie({ secure }) {
  return `${SESSION_COOKIE}=; ${attributes(0, secure)}`;
}
