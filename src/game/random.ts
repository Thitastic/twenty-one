// Gameplay RNG only. Visual animations must not consume this stream.
const SEED_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export function normalizeSeed(value: string): string {
  return value.trim().toUpperCase();
}
export function validSeed(value: string): boolean {
  return /^[A-Z0-9]{8}$/.test(normalizeSeed(value));
}
export function newSeed(): string {
  let result = '';
  while (result.length < 8) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      if (byte >= 252) continue; // Avoid modulo bias.
      result += SEED_ALPHABET[byte % 36];
      if (result.length === 8) break;
    }
  }
  return result;
}
let state = 0;
export function setSeed(seed: string): void {
  seed = normalizeSeed(seed);
  if (!validSeed(seed)) throw new Error("Seed must contain exactly 8 characters (A-Z, 0-9).");
  let hash = 2166136261;
  for (let i=0;i<seed.length;i++) hash = Math.imul(hash ^ seed.charCodeAt(i),16777619);
  state = hash >>> 0;
}
export function random(): number {
  state = (state + 0x6D2B79F5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Snapshot the gameplay stream without consuming a random number. */
export function getRandomState(): number { return state; }
export function restoreRandomState(value:number): void { state=value>>>0; }
