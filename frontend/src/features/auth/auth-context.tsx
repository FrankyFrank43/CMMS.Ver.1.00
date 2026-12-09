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

const DEMO_PROFILE: Profile = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'manager@kossan.com',
  full_name: 'Muhd Zulfariz',
  avatar_url:
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=96&h=96&q=80',
  phone: '+60 12-345 6789',
  role: 'manager',
  plant_id: '11111111-1111-4111-8111-111111111111',
  plant: { id: '11111111-1111-4111-8111-111111111111', code: 'PLT1', name: 'Plant 1 — Klang' },
  is_active: true,
}

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated'

interface AuthContextValue {
  status: AuthStatus
  profile: Profile | null
  demo: boolean
  configured: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  enterDemo: () => void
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
        'id, email, full_name, avatar_url, phone, role, plant_id, is_active, plant:plants(id, code, name)',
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
          setProfile(DEMO_PROFILE)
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
    setProfile(DEMO_PROFILE)
    setStatus('authenticated')
    setError(null)
  }, [])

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
      clearError,
    }),
    [status, profile, demo, configured, error, signIn, signOut, enterDemo, clearError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
