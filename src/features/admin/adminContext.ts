import { createContext } from 'react'

export const PendingContext = createContext<(pending: boolean) => void>(() => {})
export const AdminFeedbackContext = createContext<(message: string) => void>(() => {})
