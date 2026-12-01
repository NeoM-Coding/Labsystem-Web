import { localErrorMessage } from '@/shared/api/apiErrors'
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/modules/auth/store/authStore'
import { deleteSession } from '@/modules/auth/api/sessions'
import { useDeviceStore } from '@/modules/device/store/deviceStore'
import { DeviceRuntime } from '@/modules/device/components/DeviceRuntime'
import { queryClient } from '@/shared/lib/queryClient'
import { useLaboratoryStore } from '@/modules/laboratory/store/laboratoryStore'
import { useStrategyStore } from '@/modules/strategy/store/strategyStore'
import { useAccountStore } from '@/modules/account/store/accountStore'
import { useEduStore } from '@/modules/edu/store/eduStore'
import { NotificationCenter } from '@/modules/notification/components/NotificationCenter'
import { useNotificationStore } from '@/modules/notification/store/notificationStore'

const navigationItems = [
  { to: '/previews/dashboard', label: '概览组件预览', icon: 'grid' },
  { to: '/previews/api-errors', label: 'API 异常预览', icon: 'log' },
  { to: '/previews/laboratory-filter', label: '筛选栏预览', icon: 'filter' },
  { to: '/previews/device-switch-bars', label: '设备切换栏预览', icon: 'switch' },
  { to: '/previews/device-data-center', label: '设备中心预览', icon: 'grid' },
  { to: '/previews/device-control', label: '设备控制预览', icon: 'control' },
  { to: '/previews/device-management', label: '设备管理预览', icon: 'manage' },
  { to: '/previews/laboratory-management', label: '实验室管理预览', icon: 'laboratory' },
  { to: '/previews/account-management', label: '用户管理预览', icon: 'user' },
  { to: '/previews/strategy-management', label: '策略管理预览', icon: 'strategy' },
  { to: '/previews/strategy-revision-form', label: '策略动态表单预览', icon: 'strategy' },
  { to: '/previews/timetable-time-card', label: '课表时间条件卡预览', icon: 'calendar' },
  { to: '/previews/edu-timetable-import', label: '课表导入组件预览', icon: 'calendar' },
  { to: '/previews/edu-scheduling', label: '排课组件预览', icon: 'calendar' },
  { to: '/previews/notification-center', label: '站内信预览', icon: 'notification' },
  { to: '/previews/log-center', label: '日志中心预览', icon: 'log' },
  { to: '/previews/telemetry-analysis', label: '空调与用电 BI 预览', icon: 'analysis' },
  { to: '/previews/edu-analysis', label: '教务 BI 图表预览', icon: 'analysis' },
] as const

type NavigationIconName = typeof navigationItems[number]['icon'] | 'dashboard' | 'device' | 'preview' | 'log' | 'analysis'

function NavigationIcon({ name }: { name: NavigationIconName }) {
  const path = {
    dashboard: 'M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z',
    device: 'M5 4h14v12H5zM9 20h6M12 16v4M8 8h8',
    filter: 'M4 5h16M7 12h10M10 19h4',
    switch: 'M7 7h13m0 0-3-3m3 3-3 3M17 17H4m0 0 3-3m-3 3 3 3',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    control: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
    manage: 'M4 5h16v14H4zM8 9h8M8 13h5',
    laboratory: 'M4 20h16M6 20V8l6-4 6 4v12M9 11h2m2 0h2M9 15h2m2 0h2',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c.7-4 3-6 7-6s6.3 2 7 6',
    strategy: 'M5 6h14M5 12h9M5 18h6M17 10l2 2-4 4',
    calendar: 'M5 3v3m14-3v3M4 8h16M5 5h14v15H5zM8 12h3m2 0h3M8 16h3',
    notification: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
    log: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h4',
    analysis: 'M4 20V10m5 10V4m6 16v-7m5 7V7',
    preview: 'M4 5h16v14H4zM8 9h8M8 13h5',
  }[name]
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="nav-icon">
      <path d={path} />
    </svg>
  )
}

function NavigationDisclosureIndicator({ open }: { open: boolean }) {
  return (
    <span className="nav-group-indicator" data-open={open} aria-hidden="true">
      <svg viewBox="0 0 20 20">
        <path d="m6.5 8 3.5 3.5L13.5 8" />
      </svg>
    </span>
  )
}

export function AppLayout() {
  const user = useAuthStore((state) => state.user)
  const clearSession = useAuthStore((state) => state.clearSession)
  const location = useLocation()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => window.localStorage.getItem('lab-sidebar-collapsed') === 'true',
  )
  const [deviceMenuOpen, setDeviceMenuOpen] = useState(
    () => window.location.pathname.startsWith('/devices'),
  )
  const [previewMenuOpen, setPreviewMenuOpen] = useState(
    () => window.location.pathname.startsWith('/previews/'),
  )
  const [eduMenuOpen, setEduMenuOpen] = useState(
    () => window.location.pathname.startsWith('/edu/'),
  )
  const [logMenuOpen, setLogMenuOpen] = useState(
    () => window.location.pathname.startsWith('/logs/'),
  )
  const [analysisMenuOpen, setAnalysisMenuOpen] = useState(
    () => window.location.pathname.startsWith('/analysis/'),
  )
  const isComponentPreview = location.pathname.startsWith('/previews/')
  const toggleSidebar = () => {
    setSidebarCollapsed((collapsed) => {
      const next = !collapsed
      window.localStorage.setItem('lab-sidebar-collapsed', String(next))
      return next
    })
  }
  const logout = async () => {
    setLoggingOut(true)
    setLogoutError(null)
    try {
      await deleteSession()
      useDeviceStore.getState().reset()
      useLaboratoryStore.getState().reset()
      useStrategyStore.getState().reset()
      useAccountStore.getState().clear()
      useEduStore.getState().reset()
      useNotificationStore.getState().reset()
      queryClient.clear()
      clearSession()
      navigate('/login', { replace: true })
    } catch (cause) {
      setLogoutError(localErrorMessage(cause, '退出登录失败，请稍后重试'))
      setLoggingOut(false)
    }
  }

  return (
    <div className="app-shell" data-sidebar-collapsed={sidebarCollapsed}>
      {!isComponentPreview && <DeviceRuntime />}
      <aside className="sidebar">
        <div className="brand">
          <span>LAB</span>
          <strong className="sidebar-label">实验室管理系统</strong>
        </div>
        <button
          type="button"
          className="sidebar-collapse-button"
          aria-label={sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'}
          aria-expanded={!sidebarCollapsed}
          onClick={toggleSidebar}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20">
            <path d="m12.5 5-5 5 5 5" />
          </svg>
        </button>
        <nav className="nav-list" aria-label="主导航">
          <NavLink to="/dashboard" title={sidebarCollapsed ? '工作台' : undefined}>
            <NavigationIcon name="dashboard" />
            <span className="sidebar-label">工作台</span>
          </NavLink>
          <div className="nav-group" data-open={deviceMenuOpen}>
            <button
              type="button"
              className={location.pathname.startsWith('/devices') ? 'active' : ''}
              aria-expanded={deviceMenuOpen}
              title={sidebarCollapsed ? '设备中心' : undefined}
              onClick={() => setDeviceMenuOpen((open) => !open)}
            >
              <NavigationIcon name="device" />
              <span className="sidebar-label">设备中心</span>
              <NavigationDisclosureIndicator open={deviceMenuOpen} />
            </button>
            {deviceMenuOpen && (
              <div className="nav-submenu">
                <NavLink end to="/devices" title={sidebarCollapsed ? '数据中心' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">数据中心</span></NavLink>
                <NavLink to="/devices/manage" title={sidebarCollapsed ? '设备管理' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">设备管理</span></NavLink>
              </div>
            )}
          </div>
          <NavLink to="/laboratories/manage" title={sidebarCollapsed ? '实验室管理' : undefined}>
            <NavigationIcon name="laboratory" />
            <span className="sidebar-label">实验室管理</span>
          </NavLink>
          <NavLink to="/strategies" title={sidebarCollapsed ? '智能策略' : undefined}>
            <NavigationIcon name="strategy" />
            <span className="sidebar-label">智能策略</span>
          </NavLink>
          <NavLink to="/accounts" title={sidebarCollapsed ? '用户与联系人' : undefined}>
            <NavigationIcon name="user" />
            <span className="sidebar-label">用户与联系人</span>
          </NavLink>
          <div className="nav-group" data-open={logMenuOpen}>
            <button
              type="button"
              className={location.pathname.startsWith('/logs/') ? 'active' : ''}
              aria-expanded={logMenuOpen}
              title={sidebarCollapsed ? '日志中心' : undefined}
              onClick={() => setLogMenuOpen((open) => !open)}
            >
              <NavigationIcon name="log" />
              <span className="sidebar-label">日志中心</span>
              <NavigationDisclosureIndicator open={logMenuOpen} />
            </button>
            {logMenuOpen && (
              <div className="nav-submenu">
                <NavLink to="/logs/audit" title={sidebarCollapsed ? '审计日志' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">审计日志</span></NavLink>
                <NavLink to="/logs/alerts" title={sidebarCollapsed ? '智能控制告警' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">智能控制告警</span></NavLink>
              </div>
            )}
          </div>
          <div className="nav-group" data-open={eduMenuOpen}>
            <button
              type="button"
              className={location.pathname.startsWith('/edu/') ? 'active' : ''}
              aria-expanded={eduMenuOpen}
              title={sidebarCollapsed ? '教务管理' : undefined}
              onClick={() => setEduMenuOpen((open) => !open)}
            >
              <NavigationIcon name="calendar" />
              <span className="sidebar-label">教务管理</span>
              <NavigationDisclosureIndicator open={eduMenuOpen} />
            </button>
            {eduMenuOpen && (
              <div className="nav-submenu">
                <NavLink to="/edu/scheduling" title={sidebarCollapsed ? '实验室排课' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">实验室排课</span></NavLink>
              </div>
            )}
          </div>
          <div className="nav-group" data-open={analysisMenuOpen}>
            <button
              type="button"
              className={location.pathname.startsWith('/analysis/') ? 'active' : ''}
              aria-expanded={analysisMenuOpen}
              title={sidebarCollapsed ? 'BI 分析' : undefined}
              onClick={() => setAnalysisMenuOpen((open) => !open)}
            >
              <NavigationIcon name="analysis" />
              <span className="sidebar-label">BI 分析</span>
              <NavigationDisclosureIndicator open={analysisMenuOpen} />
            </button>
            {analysisMenuOpen && (
              <div className="nav-submenu">
                <NavLink to="/analysis/education" title={sidebarCollapsed ? '教务数据' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">教务数据</span></NavLink>
                <NavLink to="/analysis/air-condition" title={sidebarCollapsed ? '空调运行统计' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">空调运行统计</span></NavLink>
                <NavLink to="/analysis/energy" title={sidebarCollapsed ? '能耗数据统计' : undefined}><span className="nav-submenu-dot" /><span className="sidebar-label">能耗数据统计</span></NavLink>
              </div>
            )}
          </div>
          <div className="nav-group" data-open={previewMenuOpen}>
            <button
              type="button"
              className={location.pathname.startsWith('/previews/') ? 'active' : ''}
              aria-expanded={previewMenuOpen}
              title={sidebarCollapsed ? '组件预览' : undefined}
              onClick={() => setPreviewMenuOpen((open) => !open)}
            >
              <NavigationIcon name="preview" />
              <span className="sidebar-label">组件预览</span>
              <NavigationDisclosureIndicator open={previewMenuOpen} />
            </button>
            {previewMenuOpen && (
              <div className="nav-submenu">
                {navigationItems.map((item) => (
                  <NavLink key={item.to} to={item.to} title={sidebarCollapsed ? item.label : undefined}>
                    <span className="nav-submenu-dot" />
                    <span className="sidebar-label">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </nav>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <span>管理控制台</span>
          <div className="relative flex items-center gap-2">
            {logoutError && (
              <p role="alert" className="absolute right-0 top-[calc(100%+8px)] z-20 m-0 whitespace-nowrap rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 shadow-lg">
                {logoutError}
              </p>
            )}
            {isComponentPreview ? (
              <span className="rounded-full bg-[#e5f4ed] px-3 py-1.5 text-xs font-bold text-[#176c4e]">本地预览模式</span>
            ) : (
              <>
                <NotificationCenter />
                <div className="user-chip"><span>{user?.name.slice(0, 1) ?? '管'}</span>{user?.name ?? '管理员'}</div>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void logout()}
                  className="rounded-xl px-3 py-2 text-sm font-bold text-[#61726a] transition-[background-color,color,transform,opacity] duration-150 hover:bg-[#edf3f0] hover:text-[#1e3a30] active:scale-[.97] disabled:cursor-wait disabled:opacity-55"
                >
                  {loggingOut ? '正在退出…' : '退出'}
                </button>
              </>
            )}
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}
