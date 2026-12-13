function activeLanguage() {
  if (typeof window === 'undefined') return 'fr'
  const asked = new URLSearchParams(window.location.search).get('lang')
  if (asked === 'fr' || asked === 'en') return asked
  return document.documentElement.lang === 'en' ? 'en' : 'fr'
}
export const english = activeLanguage() === 'en'
export const tr = (en: string, fr: string) => (english ? en : fr)
export function switchLanguage() {
  const url = new URL(location.href)
  url.searchParams.set('lang', english ? 'fr' : 'en')
  location.assign(url.toString())
}
// In English, only complete groups of three can be thousands separators.
export function normalizeNumber(value: string) {
  const s = value.trim().replace('−', '-')
  return english && /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replaceAll(',', '') : s
}
export const poster = (id: string) =>
  english ? '/scenes/en/' + id + '.webp' : id === 'tensor4' ? '/scenes/tensor4.png' : '/scenes/' + id + '.webp'
