import { useEffect, useState } from 'react'
export type GuestItem = {
  variantId: number
  quantity: number
  productId: number
  productName: string
  size: string
  color: string
  price: number
  imageUrl: string | null
}
const key = 'se310:api-guest-cart'
export function readGuestCart(): GuestItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(value)
      ? value.filter((i) => Number.isInteger(i.variantId) && i.variantId > 0 && i.quantity > 0)
      : []
  } catch {
    return []
  }
}
export function writeGuestCart(items: GuestItem[]) {
  localStorage.setItem(key, JSON.stringify(items))
  window.dispatchEvent(new Event('se310:guest-cart-updated'))
}
export function addGuestItem(item: GuestItem) {
  const list = readGuestCart(),
    old = list.find((i) => i.variantId === item.variantId)
  if (old) old.quantity = Math.min(99, old.quantity + item.quantity)
  else list.push(item)
  writeGuestCart(list)
}
export function useGuestCart() {
  const [items, setItems] = useState(readGuestCart)
  useEffect(() => {
    const refresh = () => setItems(readGuestCart())
    window.addEventListener('se310:guest-cart-updated', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('se310:guest-cart-updated', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  return items
}
