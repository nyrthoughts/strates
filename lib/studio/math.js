export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, k) => a + (b - a) * k
export const ease = (x) => {
  const k = clamp(x)
  return k * k * (3 - 2 * k)
}
// Progress of item i when n items start one after the other. overlap 0 is strictly sequential.
export const stagger = (k, i, n, overlap = 0.5) => {
  const width = 1 / (1 + (n - 1) * (1 - overlap))
  return ease((k - i * width * (1 - overlap)) / width)
}
// Rises, holds, then falls back to zero. Use it for a highlight that belongs to one beat.
export const bump = (k, edge = 0.2) => ease(k / edge) * ease((1 - k) / edge)
