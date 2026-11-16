import { Navigate, Outlet, useLocation } from 'react-router-dom'
import * as svc from '../services'

export function CustomerOnly() {
  svc.useDemoState()
  const location = useLocation()
  const returnTo = `${location.pathname}${location.search}`
  return svc.currentUser() ? <Outlet /> : <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />
}
