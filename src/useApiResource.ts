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
