// Mock-only obfuscation, not real cryptographic hashing. The future backend
// will hash PINs/passwords server-side; this just avoids storing raw PINs
// in localStorage during the mock phase.
export function hashPin(pin: string): string {
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    hash = (hash << 5) - hash + pin.charCodeAt(i);
    hash |= 0;
  }
  return `mock_${hash}`;
}
