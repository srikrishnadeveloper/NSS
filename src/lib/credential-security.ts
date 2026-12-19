const PASSWORD_ALGORITHM = 'pbkdf2-hmac-sha256';
const PASSWORD_ITERATIONS = 600000;
const SALT_BYTES = 16;
const DERIVED_BITS = 256;

export interface PasswordVerifier {
  algorithm: typeof PASSWORD_ALGORITHM;
  iterations: number;
  salt: string;
  hash: string;
}

function bytesToHex(bytes: ArrayBuffer | Uint8Array) {
  return Array.from(new Uint8Array(bytes instanceof Uint8Array ? bytes : bytes))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string) {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function randomSalt() {
  const bytes = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(bytes);
  return bytes;
}

async function derivePasswordBits(password: string, salt: Uint8Array, iterations: number) {
  const encoded = new TextEncoder().encode(password);
  const key = await crypto.subtle.importKey('raw', encoded, 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: salt as BufferSource,
      iterations,
    },
    key,
    DERIVED_BITS,
  );
}

export async function createPasswordVerifier(password: string): Promise<PasswordVerifier> {
  const salt = randomSalt();
  const bits = await derivePasswordBits(password, salt, PASSWORD_ITERATIONS);
  return {
    algorithm: PASSWORD_ALGORITHM,
    iterations: PASSWORD_ITERATIONS,
    salt: bytesToHex(salt),
    hash: bytesToHex(bits),
  };
}

function constantTimeEquals(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

export async function verifyPasswordVerifier(password: string, verifier: PasswordVerifier) {
  try {
    if (verifier.algorithm !== PASSWORD_ALGORITHM) return false;
    const salt = hexToBytes(verifier.salt);
    const expected = hexToBytes(verifier.hash);
    if (!salt || !expected || verifier.iterations < 1) return false;
    const actual = new Uint8Array(await derivePasswordBits(password, salt, verifier.iterations));
    return constantTimeEquals(actual, expected);
  } catch {
    return false;
  }
}
