import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { AppShell } from '@/layout/AppShell'
import { LoginPage } from '@/features/auth/LoginPage'
import { useAuth } from '@/features/auth/auth-context'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { WorkRequestPage } from '@/modules/work-request/WorkRequestPage'
import { ModulePlaceholder } from '@/features/placeholder/ModulePlaceholder'
import { MasterSettingsLayout } from '@/modules/master-settings/MasterSettingsLayout'
import { MasterDataPage } from '@/modules/master-settings/MasterDataPage'
import { GeneralSettingsPage } from '@/modules/master-settings/GeneralSettingsPage'
import { RulesAutomationPage } from '@/modules/master-settings/RulesAutomationPage'
import { NotificationsPage } from '@/modules/master-settings/NotificationsPage'
import { ReauthPage } from '@/modules/master-settings/ReauthPage'
import { AuditConfigPage } from '@/modules/master-settings/AuditConfigPage'
import { DocumentNoPage } from '@/modules/master-settings/DocumentConfigPage'
import { PasswordPolicyPage } from '@/modules/master-settings/PasswordPolicyPage'
import { AdministrationLayout } from '@/modules/administration/AdministrationLayout'
import { AdministrationOverview } from '@/modules/administration/AdministrationOverview'
import { StaffRecordsPage } from '@/modules/administration/StaffRecordsPage'
import { AddStaffPage } from '@/modules/administration/AddStaffPage'
import { StaffHierarchyPage } from '@/modules/administration/StaffHierarchyPage'
import { UserAccessPage } from '@/modules/administration/UserAccessPage'
import { LocationProvider } from '@/store/locationStore'
import { AssetProvider } from '@/store/assetStore'
import { NotificationProvider } from '@/store/notificationStore'
import { AssetsLayout } from '@/modules/assets/AssetsLayout'
import { AssetOverviewPage } from '@/modules/assets/AssetOverviewPage'
import { AssetLiveStatusPage } from '@/modules/assets/AssetLiveStatusPage'
import { AssetListPage } from '@/modules/assets/AssetListPage'
import { AddAssetPage } from '@/modules/assets/AddAssetPage'
import { AssetOperationsPage } from '@/modules/assets/AssetOperationsPage'
import { AssetDetailsPage } from '@/modules/assets/AssetDetailsPage'
import { LocationsLayout } from '@/modules/locations/LocationsLayout'
import { LocationOverviewPage } from '@/modules/locations/LocationOverviewPage'
import { LocationLiveStatusPage } from '@/modules/locations/LocationLiveStatusPage'
import { LocationListPage } from '@/modules/locations/LocationListPage'
import { LocationDetailsPage } from '@/modules/locations/LocationDetailsPage'
import { MODULES } from '@/lib/nav'
import { EmptyState } from '@/components/ui'

function BootScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg">
      <div className="flex flex-col items-center gap-3">
        <span className="brand-gradient grid size-12 animate-pulse place-items-center rounded-2xl text-white shadow-lg shadow-[var(--brand-glow)]">
          <ShieldCheck className="size-6" />
        </span>
        <div>
          <p className="text-center text-[14px] font-bold tracking-[-0.02em] text-ink">Kossan CMMS</p>
          <p className="text-center text-[11px] text-muted">Loading your workspace…</p>
        </div>
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <BootScreen />
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <EmptyState
        icon={<span className="text-[18px] font-bold">404</span>}
        title="Page not found"
        description="That route does not exist in the workspace. Use the search (Ctrl K) to find a module."
      />
    </div>
  )
}

export default function App() {
  const modules = MODULES.filter(
    (module) =>
      !['dashboard', 'administration', 'master-settings', 'location', 'assets', 'work-request'].includes(
        module.id,
      ),
  )

  return (
    <NotificationProvider>
      <LocationProvider>
        <AssetProvider>
          <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="/work-request" element={<WorkRequestPage />} />

        <Route path="/master-settings" element={<MasterSettingsLayout />}>
          <Route index element={<Navigate to="/master-settings/master-data" replace />} />
          <Route path="master-data" element={<MasterDataPage />} />
          <Route path="general" element={<GeneralSettingsPage />} />
          <Route path="rules" element={<RulesAutomationPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="reauth" element={<ReauthPage />} />
          <Route path="audit-config" element={<AuditConfigPage />} />
          <Route path="document-no" element={<DocumentNoPage />} />
          <Route path="password-policy" element={<PasswordPolicyPage />} />
        </Route>

        <Route path="/administration" element={<AdministrationLayout />}>
          <Route index element={<AdministrationOverview />} />
          <Route path="staff" element={<StaffRecordsPage />} />
          <Route path="staff/new" element={<AddStaffPage />} />
          <Route path="hierarchy" element={<StaffHierarchyPage />} />
          <Route path="user-access" element={<UserAccessPage />} />
        </Route>

        <Route path="/locations" element={<LocationsLayout />}>
          <Route index element={<Navigate to="/locations/overview" replace />} />
          <Route path="overview" element={<LocationOverviewPage />} />
          <Route path="live-status" element={<LocationLiveStatusPage />} />
          <Route path="list" element={<LocationListPage />} />
          <Route path=":id" element={<LocationDetailsPage />} />
        </Route>

        <Route path="/assets" element={<AssetsLayout />}>
          <Route index element={<Navigate to="/assets/overview" replace />} />
          <Route path="overview" element={<AssetOverviewPage />} />
          <Route path="live-status" element={<AssetLiveStatusPage />} />
          <Route path="list" element={<AssetListPage />} />
          <Route path="add" element={<AddAssetPage />} />
          <Route path="operations" element={<AssetOperationsPage />} />
          <Route path=":id" element={<AssetDetailsPage />} />
        </Route>

        {modules.map((module) => (
          <Route key={module.id} path={module.path} element={<ModulePlaceholder module={module} />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
        </AssetProvider>
      </LocationProvider>
    </NotificationProvider>
  )
}
