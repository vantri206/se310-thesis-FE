import { httpApi } from './api'
export const adminGet = <T>(path: string, signal?: AbortSignal) =>
  httpApi.request<T>('/admin' + path, { signal }, true)
export const adminSend = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const result = await httpApi.request<T>(
    '/admin' + path,
    { method, body: body === undefined ? undefined : JSON.stringify(body) },
    true,
  )
  window.dispatchEvent(new Event('se310:catalog-updated'))
  try {
    localStorage.setItem('se310:catalog-revision', String(Date.now()))
  } catch {
    /* Storage can be disabled by the browser. */
  }
  return result
}
export const adminUpload = async (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return httpApi.request<{
    url: string
    fileName: string
    size: number
    mediaId: number
    width: number
    height: number
    warnings: string[]
  }>('/admin/uploads/images', { method: 'POST', body: form }, true)
}
export const queryString = (values: Record<string, string | number | boolean | undefined>) => {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value))
  })
  return params.toString()
}
