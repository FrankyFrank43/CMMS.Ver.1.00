export const DEFAULT_ACCENT = '#E31B23'

export const BRAND_PRESETS = [
  { name: 'Kossan Red', value: '#E31B23' },
  { name: 'Deep Crimson', value: '#B01020' },
  { name: 'Maroon', value: '#7F1D1D' },
  { name: 'Ruby', value: '#C2185B' },
  { name: 'Graphite', value: '#3F4A5A' },
]

export interface BrandShades {
  /** Solid brand colour for filled surfaces (buttons, badges). */
  solid: string
  /** Slightly darker / lighter variant for gradients and hover. */
  solid600: string
  /** Accessible brand colour for text and links on the current surface. */
  text: string
  /** Accessible brand tint for use on the dark sidebar. */
  onDark: string
  /** Light tint background for pills and cards. */
  soft: string
  soft2: string
  /** Text colour to place on a solid brand surface. */
  ink: string
  glow: string
}

type RGB = [number, number, number]

function parseHex(hex: string): RGB | null {
  const value = hex.trim().replace('#', '')
  if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(value)) return null
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function toHex([r, g, b]: RGB) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  )
}

export function isHexColor(value: string) {
  return parseHex(value) !== null
}

export function normalizeHex(value: string, fallback = DEFAULT_ACCENT) {
  const rgb = parseHex(value)
  return rgb ? toHex(rgb) : fallback
}

/** Mix two colours. `weight` is the amount of `b` (0–1). */
export function mixColor(a: string, b: string, weight: number) {
  const ca = parseHex(a)
  const cb = parseHex(b)
  if (!ca || !cb) return a
  const t = Math.max(0, Math.min(1, weight))
  return toHex([
    ca[0] + (cb[0] - ca[0]) * t,
    ca[1] + (cb[1] - ca[1]) * t,
    ca[2] + (cb[2] - ca[2]) * t,
  ])
}

function channelLuminance(value: number) {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export function luminance(hex: string) {
  const rgb = parseHex(hex)
  if (!rgb) return 0
  const [r, g, b] = rgb.map(channelLuminance)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string) {
  const la = luminance(a)
  const lb = luminance(b)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

/** Move a colour toward black/white until it reaches the target contrast on `background`. */
export function ensureContrast(color: string, background: string, target = 4.5) {
  const backgroundIsLight = luminance(background) > 0.4
  let current = color

  for (let i = 0; i < 32 && contrastRatio(current, background) < target; i += 1) {
    current = mixColor(current, backgroundIsLight ? '#000000' : '#ffffff', 0.07)
  }
  return current
}

function bestInk(background: string) {
  return contrastRatio(background, '#ffffff') >= contrastRatio(background, '#140a0d')
    ? '#ffffff'
    : '#140a0d'
}

/** Pick a solid brand colour plus readable text ink for it. */
function solidPair(accent: string) {
  const white = contrastRatio(accent, '#ffffff')
  const dark = contrastRatio(accent, '#140a0d')

  if (Math.max(white, dark) >= 4.5) {
    return { solid: accent, ink: white >= dark ? '#ffffff' : '#140a0d' }
  }

  // Mid-tone colours: darken until white text is readable.
  let solid = accent
  for (let i = 0; i < 24 && contrastRatio(solid, '#ffffff') < 4.5; i += 1) {
    solid = mixColor(solid, '#000000', 0.08)
  }
  return { solid, ink: bestInk(solid) }
}

export function brandShades(accent: string, dark: boolean): BrandShades {
  const { solid, ink } = solidPair(accent)
  const surface = dark ? '#0f1728' : '#ffffff'
  const sidebar = '#140a0d'
  const text = ensureContrast(accent, surface, 4.5)
  const onDark = ensureContrast(accent, sidebar, 4.5)
  const soft = mixColor(solid, surface, dark ? 0.87 : 0.91)
  const soft2 = mixColor(solid, surface, dark ? 0.76 : 0.82)
  const solid600 = dark ? mixColor(solid, '#ffffff', 0.08) : mixColor(solid, '#000000', 0.12)

  return {
    solid,
    solid600,
    text,
    onDark,
    soft,
    soft2,
    ink,
    glow: `${solid}55`,
  }
}

export function applyBrand(shades: BrandShades) {
  const root = document.documentElement
  root.style.setProperty('--brand', shades.solid)
  root.style.setProperty('--brand-600', shades.solid600)
  root.style.setProperty('--brand-text', shades.text)
  root.style.setProperty('--brand-on-dark', shades.onDark)
  root.style.setProperty('--brand-soft', shades.soft)
  root.style.setProperty('--brand-soft-2', shades.soft2)
  root.style.setProperty('--brand-ink', shades.ink)
  root.style.setProperty('--brand-glow', `${shades.solid}55`)
  root.style.setProperty('--brand-glow-soft', `${shades.solid}22`)
}
