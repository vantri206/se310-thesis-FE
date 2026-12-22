import { httpApi } from '../../api'
import { ServiceError } from '../../services'

export type SizeRecommendation = {
  suggestedSize: string | null
  matchType: 'exact' | 'closest' | 'none'
  inStock: boolean
  candidates: { sizeLabel: string; distance: number }[]
}
export type ChatProduct = {
  productId: number
  slug: string | null
  name: string
  priceMin: number | null
  priceMax: number | null
  imageUrl: string | null
  sizes: string[]
  inStock: boolean
  sizeRecommendation: SizeRecommendation | null
}
export type ChatResponse = {
  reply: string
  products: ChatProduct[]
  sizeRecommendation: SizeRecommendation | null
}
export type UserMessage = {
  id: string
  role: 'user'
  text: string
  productId?: string
  status: 'pending' | 'sent' | 'failed'
  error?: string
}
export type BotMessage = { id: string; role: 'bot' } & ChatResponse
export type ChatMessage = UserMessage | BotMessage
/** `owner` is the signed-in user id, or null for a guest. */
export type Conversation = { owner: string | null; messages: ChatMessage[] }

export const maxMessageLength = 500
const maxStoredMessages = 50
const storageKey = 'se310:chat'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null
const isPrice = (value: unknown) => value === null || typeof value === 'number'

function isSize(value: unknown): value is SizeRecommendation | null {
  return (
    value === null ||
    (isRecord(value) &&
      (value.suggestedSize === null || typeof value.suggestedSize === 'string') &&
      typeof value.matchType === 'string' &&
      typeof value.inStock === 'boolean')
  )
}
function isProduct(value: unknown): value is ChatProduct {
  return (
    isRecord(value) &&
    typeof value.productId === 'number' &&
    typeof value.name === 'string' &&
    isPrice(value.priceMin) &&
    isPrice(value.priceMax) &&
    (value.imageUrl === null || typeof value.imageUrl === 'string') &&
    Array.isArray(value.sizes) &&
    value.sizes.every((size) => typeof size === 'string') &&
    typeof value.inStock === 'boolean' &&
    isSize(value.sizeRecommendation)
  )
}
function isResponse(value: unknown): value is ChatResponse {
  return (
    isRecord(value) &&
    typeof value.reply === 'string' &&
    Array.isArray(value.products) &&
    value.products.every(isProduct) &&
    isSize(value.sizeRecommendation)
  )
}
function isMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value) || typeof value.id !== 'string') return false
  if (value.role === 'bot') return isResponse(value)
  return (
    value.role === 'user' &&
    typeof value.text === 'string' &&
    (value.productId === undefined || typeof value.productId === 'string') &&
    ['pending', 'sent', 'failed'].includes(String(value.status)) &&
    (value.error === undefined || typeof value.error === 'string')
  )
}

export async function sendChat(
  message: string,
  productId: string | undefined,
  signal: AbortSignal,
) {
  const response = await httpApi.request<unknown>('/chat', {
    method: 'POST',
    // The backend reads productId as a string; JSON.stringify drops it when undefined.
    body: JSON.stringify({ message, productId }),
    signal,
  })
  if (!isResponse(response))
    throw new ServiceError('CHAT_RESPONSE', 'Phản hồi của trợ lý không hợp lệ. Vui lòng thử lại.')
  return response
}

export const limitMessages = (messages: ChatMessage[]) => messages.slice(-maxStoredMessages)

export function loadConversation(): Conversation {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
    if (
      isRecord(value) &&
      (value.owner === null || typeof value.owner === 'string') &&
      Array.isArray(value.messages)
    )
      return {
        owner: value.owner,
        messages: limitMessages(value.messages.filter(isMessage)).map((message) =>
          // The page was closed or reloaded before the answer came back.
          message.role === 'user' && message.status === 'pending'
            ? {
                ...message,
                status: 'failed',
                error: 'Tin nhắn chưa được trả lời.',
              }
            : message,
        ),
      }
  } catch {
    /* Storage can be disabled or hold broken data. */
  }
  return { owner: null, messages: [] }
}
export function saveConversation(conversation: Conversation) {
  try {
    if (conversation.messages.length)
      sessionStorage.setItem(storageKey, JSON.stringify(conversation))
    else sessionStorage.removeItem(storageKey)
  } catch {
    /* The conversation still works in memory. */
  }
}
