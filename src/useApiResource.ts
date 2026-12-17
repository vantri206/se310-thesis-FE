import { useEffect, useState } from 'react'
import { httpApi } from './api'
import { errorText } from './lib/errorText'

export function useApiResource<T>(path: string, authenticated = false, enabled = true) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ path: string; data?: T; error?: string }>({ path })
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    httpApi
      .request<T>(path, { signal: controller.signal }, authenticated)
      .then((data) => {
        if (!controller.signal.aborted) setState({ path, data })
      })
      .catch((e) => {
        if (!controller.signal.aborted) setState({ path, error: errorText(e) })
      })
    return () => controller.abort()
  }, [path, authenticated, attempt, enabled])
  useEffect(() => {
    if (
      !enabled ||
      !/^\/(categories|catalog|materials|occasions|products|cart|storefront)(\/|\?|$)/.test(path)
    )
      return
    const refresh = () => setAttempt((value) => value + 1)
    const storage = (event: StorageEvent) => {
      if (event.key === 'se310:catalog-revision') refresh()
    }
    window.addEventListener('focus', refresh)
    window.addEventListener('se310:catalog-updated', refresh)
    window.addEventListener('se310:cart-updated', refresh)
    window.addEventListener('storage', storage)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('se310:catalog-updated', refresh)
      window.removeEventListener('se310:cart-updated', refresh)
      window.removeEventListener('storage', storage)
    }
  }, [path, enabled])
  const reload = () => {
    setState({ path })
    setAttempt((value) => value + 1)
  }
  return {
    data: state.path === path ? state.data : undefined,
    error: state.path === path ? state.error : undefined,
    reload,
  }
}
