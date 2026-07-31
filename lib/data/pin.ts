// Mock-only obfuscation, not real cryptographic hashing. The future backend
// will hash PINs/passwords server-side (e.g. bcrypt/argon2); this just avoids
// storing raw secrets in localStorage during the mock phase.
function mockHash(secret: string): string {
  let hash = 0;
  for (let i = 0; i < secret.length; i++) {
    hash = (hash << 5) - hash + secret.charCodeAt(i);
    hash |= 0;
  }
  return `mock_${hash}`;
}

export function hashPin(pin: string): string {
  return mockHash(pin);
}

export function hashPassword(password: string): string {
  return mockHash(password);
}
