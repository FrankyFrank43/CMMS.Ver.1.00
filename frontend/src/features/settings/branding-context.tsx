import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  applyBrand,
  brandShades,
  DEFAULT_ACCENT,
  isHexColor,
  normalizeHex,
  type BrandShades,
} from '@/lib/brand'
import { useTheme } from '@/lib/theme'

const STORAGE_KEY = 'cmms-branding-v1'

interface BrandingState {
  logo: string | null
  accent: string
}

interface BrandingContextValue extends BrandingState {
  shades: BrandShades
  setLogo: (logo: string | null) => void
  setAccent: (accent: string) => void
  reset: () => void
}

const BrandingContext = createContext<BrandingContextValue | null>(null)

function loadBranding(): BrandingState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { logo: null, accent: DEFAULT_ACCENT }
    const parsed = JSON.parse(raw) as Partial<BrandingState>
    return {
      logo: typeof parsed.logo === 'string' && parsed.logo.startsWith('data:image/') ? parsed.logo : null,
      accent: typeof parsed.accent === 'string' && isHexColor(parsed.accent) ? normalizeHex(parsed.accent) : DEFAULT_ACCENT,
    }
  } catch {
    return { logo: null, accent: DEFAULT_ACCENT }
  }
}

export function BrandingProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme()
  const [state, setState] = useState<BrandingState>(loadBranding)

  const shades = useMemo(() => brandShades(state.accent, theme === 'dark'), [state.accent, theme])

  useEffect(() => {
    applyBrand(shades)
  }, [shades])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage may be full (large logo) or unavailable; the session still works
    }
  }, [state])

  const setLogo = useCallback((logo: string | null) => {
    setState((current) => ({ ...current, logo }))
  }, [])

  const setAccent = useCallback((accent: string) => {
    if (!isHexColor(accent)) return
    setState((current) => ({ ...current, accent: normalizeHex(accent) }))
  }, [])

  const reset = useCallback(() => {
    setState({ logo: null, accent: DEFAULT_ACCENT })
  }, [])

  const value = useMemo(
    () => ({ ...state, shades, setLogo, setAccent, reset }),
    [state, shades, setLogo, setAccent, reset],
  )

  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>
}

export function useBranding() {
  const context = useContext(BrandingContext)
  if (!context) throw new Error('useBranding must be used inside BrandingProvider')
  return context
}
