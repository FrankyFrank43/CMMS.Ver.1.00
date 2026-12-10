import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import App from './App'
import { ThemeProvider } from './lib/theme'
import { AuthProvider } from './features/auth/auth-context'
import { BrandingProvider } from './features/settings/branding-context'
import { SitesProvider } from './features/settings/sites-context'
import { WorkspaceProvider } from './modules/shared/workspace-context'
import './styles/index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrandingProvider>
          <SitesProvider>
            <AuthProvider>
              <WorkspaceProvider>
                <BrowserRouter>
                  <App />
                  <Toaster
                    position="bottom-right"
                    toastOptions={{
                      style: {
                        background: 'var(--surface)',
                        color: 'var(--ink)',
                        border: '1px solid var(--line)',
                        borderRadius: '12px',
                        fontSize: '12.5px',
                      },
                    }}
                  />
                </BrowserRouter>
              </WorkspaceProvider>
            </AuthProvider>
          </SitesProvider>
        </BrandingProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)
