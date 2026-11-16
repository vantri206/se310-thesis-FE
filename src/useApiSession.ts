import { useEffect, useSyncExternalStore } from 'react'
import { dataSource, getSession, restoreSession, subscribeSession } from './api'

export function useApiSession() {
  return useSyncExternalStore(subscribeSession, getSession)
}

export function useRestoreSession() {
  useEffect(() => {
    if (dataSource === 'api') void restoreSession()
  }, [])
}
