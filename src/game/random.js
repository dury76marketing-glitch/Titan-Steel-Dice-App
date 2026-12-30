// Unbiased 0..5 using rejection sampling on a uint32.
export const LIMIT = 4294967292;

const cryptoSource = () => crypto.getRandomValues(new Uint32Array(1))[0];

export function rollFace(source = cryptoSource) {
  let x = source();
  while (x >= LIMIT) x = source();
  return x % 6;
}