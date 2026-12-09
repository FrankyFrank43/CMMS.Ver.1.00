import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface Site {
  id: string
  code: string
  name: string
  address: string
  isActive: boolean
}

export interface SiteInput {
  code: string
  name: string
  address: string
  isActive: boolean
}

interface SitesContextValue {
  sites: Site[]
  activeSite: Site
  addSite: (input: SiteInput) => Site
  updateSite: (id: string, input: SiteInput) => Site
  removeSite: (id: string) => void
  setActiveSite: (id: string) => void
}

const STORAGE_KEY = 'cmms-sites-v1'

const SEED: Site[] = [
  {
    id: 'site-1',
    code: 'SITE1',
    name: 'Site 1 — Klang',
    address: 'Klang, Selangor, Malaysia',
    isActive: true,
  },
]

function loadSites(): Site[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return SEED
    const parsed = JSON.parse(raw) as Site[]
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED
    const clean = parsed
      .filter((site) => site && typeof site.code === 'string' && typeof site.name === 'string')
      .map((site) => ({
        id: typeof site.id === 'string' && site.id ? site.id : crypto.randomUUID(),
        code: String(site.code).toUpperCase(),
        name: String(site.name),
        address: typeof site.address === 'string' ? site.address : '',
        isActive: Boolean(site.isActive),
      }))
    if (clean.length === 0) return SEED
    if (!clean.some((site) => site.isActive)) clean[0].isActive = true
    return clean
  } catch {
    return SEED
  }
}

const SitesContext = createContext<SitesContextValue | null>(null)

export function SitesProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<Site[]>(loadSites)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sites))
    } catch {
      // ignore storage failures
    }
  }, [sites])

  const addSite = useCallback(
    (input: SiteInput) => {
      const code = input.code.trim().toUpperCase()
      if (!code) throw new Error('Site code is required.')
      if (!input.name.trim()) throw new Error('Site name is required.')
      if (sites.some((item) => item.code === code)) {
        throw new Error(`Site code ${code} already exists.`)
      }

      const site: Site = {
        id: crypto.randomUUID(),
        code,
        name: input.name.trim(),
        address: input.address.trim(),
        isActive: input.isActive,
      }

      const base = site.isActive ? sites.map((item) => ({ ...item, isActive: false })) : sites
      setSites([...base, site])
      return site
    },
    [sites],
  )

  const updateSite = useCallback(
    (id: string, input: SiteInput) => {
      const code = input.code.trim().toUpperCase()
      if (!code) throw new Error('Site code is required.')
      if (!input.name.trim()) throw new Error('Site name is required.')
      if (sites.some((item) => item.code === code && item.id !== id)) {
        throw new Error(`Site code ${code} already exists.`)
      }

      const target = sites.find((item) => item.id === id)
      if (!target) throw new Error('Site not found.')

      const updated: Site = {
        ...target,
        code,
        name: input.name.trim(),
        address: input.address.trim(),
        isActive: input.isActive,
      }

      let next = sites.map((item) => (item.id === id ? updated : item))
      if (input.isActive) {
        next = next.map((item) => (item.id === id ? item : { ...item, isActive: false }))
      }
      if (!next.some((item) => item.isActive)) {
        next = next.map((item) => (item.id === id ? { ...item, isActive: true } : item))
      }

      setSites(next)
      return next.find((item) => item.id === id) ?? updated
    },
    [sites],
  )

  const removeSite = useCallback(
    (id: string) => {
      if (sites.length <= 1) throw new Error('At least one site is required.')
      const target = sites.find((item) => item.id === id)
      if (!target) throw new Error('Site not found.')

      const next = sites.filter((item) => item.id !== id)
      if (target.isActive && !next.some((item) => item.isActive)) {
        next[0] = { ...next[0], isActive: true }
      }
      setSites(next)
    },
    [sites],
  )

  const setActiveSite = useCallback(
    (id: string) => {
      setSites((current) => current.map((item) => ({ ...item, isActive: item.id === id })))
    },
    [],
  )

  const activeSite = useMemo(
    () => sites.find((site) => site.isActive) ?? sites[0],
    [sites],
  )

  const value = useMemo(
    () => ({ sites, activeSite, addSite, updateSite, removeSite, setActiveSite }),
    [sites, activeSite, addSite, updateSite, removeSite, setActiveSite],
  )

  return <SitesContext.Provider value={value}>{children}</SitesContext.Provider>
}

export function useSites() {
  const context = useContext(SitesContext)
  if (!context) throw new Error('useSites must be used inside SitesProvider')
  return context
}
