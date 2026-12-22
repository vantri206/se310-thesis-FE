import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { dataSource, httpApi, restoreSession } from '../api'
import { useApiSession } from '../useApiSession'
import * as svc from '../services'

export function CustomerOnly() {
  svc.useDemoState()
  const apiSession = useApiSession()
  const api = dataSource === 'api'
  const location = useLocation()
  const returnTo = `${location.pathname}${location.search}`
  if (api && apiSession.loading)
    return (
      <p className="container page" role="status">
        Đang kiểm tra phiên…
      </p>
    )
  if (api && apiSession.error)
    return (
      <div className="container page">
        <p role="alert">{apiSession.error}</p>
        <div className="button-row">
          <button className="button outline" onClick={() => void restoreSession()}>
            Thử lại
          </button>
          <button className="button outline" onClick={httpApi.logout}>
            Đăng xuất
          </button>
        </div>
      </div>
    )
  if (api && apiSession.user?.role === 'admin') return <Navigate to="/admin" replace />
  if (api && apiSession.user?.role === 'staff') return <Navigate to="/admin/orders" replace />
  return (api ? apiSession.user : svc.currentUser()) ? (
    <Outlet />
  ) : (
    <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />
  )
}
