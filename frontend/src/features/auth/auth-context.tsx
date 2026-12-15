import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

const DEMO_KEY = 'cmms-demo-session'
const PROFILE_KEY = 'cmms-profile-v1'

const DEMO_PROFILE: Profile = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'manager@kossan.com',
  full_name: 'Muhd Zulfariz',
  avatar_url:
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=96&h=96&q=80',
  phone: '+60 12-345 6789',
  role: 'manager',
  site_id: '11111111-1111-4111-8111-111111111111',
  site: { id: '11111111-1111-4111-8111-111111111111', code: 'SITE1', name: 'Site 1 — Klang' },
  is_active: true,
}

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated'

export type ProfilePatch = Partial<Pick<Profile, 'full_name' | 'email' | 'phone' | 'avatar_url' | 'role'>>

interface AuthContextValue {
  status: AuthStatus
  profile: Profile | null
  demo: boolean
  configured: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  enterDemo: () => void
  updateProfile: (patch: ProfilePatch) => Promise<void>
  clearError: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readDemoSession(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === '1'
  } catch {
    return false
  }
}

function readDemoProfile(): Profile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return DEMO_PROFILE
    const parsed = JSON.parse(raw) as Partial<Profile>
    return {
      ...DEMO_PROFILE,
      full_name:
        typeof parsed.full_name === 'string' && parsed.full_name.trim()
          ? parsed.full_name.trim()
          : DEMO_PROFILE.full_name,
      email:
        typeof parsed.email === 'string' && parsed.email.trim() ? parsed.email.trim() : DEMO_PROFILE.email,
      phone: typeof parsed.phone === 'string' ? parsed.phone : DEMO_PROFILE.phone,
      role: typeof parsed.role === 'string' ? (parsed.role as Profile['role']) : DEMO_PROFILE.role,
      avatar_url: typeof parsed.avatar_url === 'string' ? parsed.avatar_url : null,
    }
  } catch {
    return DEMO_PROFILE
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = supabase !== null
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [demo, setDemo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return null
    const { data, error: profileError } = await supabase
      .from('profiles')
      .select(
        'id, email, full_name, avatar_url, phone, role, site_id, is_active, site:sites(id, code, name)',
      )
      .eq('id', userId)
      .single()

    if (profileError) {
      setError(
        profileError.code === 'PGRST116'
          ? 'Your account has no profile yet. Ask an administrator to finish setup.'
          : profileError.message,
      )
      return null
    }
    return data as unknown as Profile
  }, [])

  useEffect(() => {
    let active = true

    async function bootstrap() {
      if (!supabase) {
        if (readDemoSession()) {
          setProfile(readDemoProfile())
          setDemo(true)
          setStatus('authenticated')
        } else {
          setStatus('anonymous')
        }
        return
      }

      const { data } = await supabase.auth.getSession()
      const session = data.session
      if (!active) return

      if (!session) {
        setStatus('anonymous')
        return
      }

      const loaded = await loadProfile(session.user.id)
      if (!active) return
      setProfile(loaded)
      setStatus(loaded ? 'authenticated' : 'anonymous')
    }

    void bootstrap()

    const subscription = supabase?.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setProfile(null)
        setStatus('anonymous')
        return
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        const loaded = await loadProfile(session.user.id)
        if (loaded) {
          setProfile(loaded)
          setStatus('authenticated')
        }
      }
    })

    return () => {
      active = false
      subscription?.data.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured')
    setError(null)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) {
      setError(signInError.message)
      throw signInError
    }
  }, [])

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    try {
      localStorage.removeItem(DEMO_KEY)
    } catch {
      // ignore
    }
    setDemo(false)
    setProfile(null)
    setStatus('anonymous')
    setError(null)
  }, [])

  const enterDemo = useCallback(() => {
    try {
      localStorage.setItem(DEMO_KEY, '1')
    } catch {
      // ignore
    }
    setDemo(true)
    setProfile(readDemoProfile())
    setStatus('authenticated')
    setError(null)
  }, [])

  const updateProfile = useCallback(
    async (patch: ProfilePatch) => {
      if (!profile) return
      const next: Profile = { ...profile, ...patch }
      if (supabase && !demo) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            full_name: next.full_name,
            email: next.email,
            phone: next.phone,
            avatar_url: next.avatar_url,
          })
          .eq('id', profile.id)
        if (updateError) throw updateError
      } else {
        try {
          localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
        } catch {
          // storage may be full or unavailable — keep the in-memory profile
        }
      }
      setProfile(next)
    },
    [demo, profile],
  )

  const clearError = useCallback(() => setError(null), [])

  const value = useMemo(
    () => ({
      status,
      profile,
      demo,
      configured,
      error,
      signIn,
      signOut,
      enterDemo,
      updateProfile,
      clearError,
    }),
    [status, profile, demo, configured, error, signIn, signOut, enterDemo, updateProfile, clearError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
