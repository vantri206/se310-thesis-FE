import { useEffect } from 'react'

const shop = 'Themis Fashion Studio'

/** Sets the browser tab title. Pass nothing while the name is still loading to keep the current title. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    if (title) document.title = title === shop ? shop : `${title} | ${shop}`
  }, [title])
}
