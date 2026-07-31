// Mock-only obfuscation, not real cryptographic hashing. The future backend
// will hash passwords server-side (e.g. bcrypt/argon2); this just avoids
// storing raw secrets in localStorage during the mock phase.
export function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `mock_${hash}`;
}
