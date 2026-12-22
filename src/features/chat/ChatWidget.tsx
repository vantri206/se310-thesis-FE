import { useEffect, useRef, useState } from 'react'
import { Link, useMatch } from 'react-router-dom'
import { MessageCircle, RotateCcw, SendHorizontal, Shirt, Trash2, X } from 'lucide-react'
import { money } from '../../domain'
import { ServiceError } from '../../services'
import { useApiSession } from '../../useApiSession'
import {
  limitMessages,
  loadConversation,
  maxMessageLength,
  saveConversation,
  sendChat,
  type BotMessage,
  type ChatMessage,
  type ChatProduct,
  type SizeRecommendation,
  type UserMessage,
} from './chatApi'
import './chat.css'

const timeoutMs = 15000
const visibleProducts = 3
const suggestions = [
  'Tìm áo sơ mi',
  'Tìm quần denim',
  'Tìm phụ kiện',
  'Cao 165 cm, nặng 55 kg nên mặc size gì?',
]

function SizeHint({ size }: { size: SizeRecommendation | null }) {
  if (!size?.suggestedSize || size.matchType === 'none') return null
  return (
    <span className={'chat-size ' + size.matchType}>
      Size {size.suggestedSize} · {size.matchType === 'exact' ? 'Phù hợp' : 'Gần nhất'}
      {!size.inStock && ' · Hết size'}
    </span>
  )
}

function ProductItem({ product, onOpen }: { product: ChatProduct; onOpen: () => void }) {
  const [broken, setBroken] = useState(false)
  return (
    <li>
      <Link className="chat-product" to={'/products/' + product.productId} onClick={onOpen}>
        <span className="chat-product-photo">
          {product.imageUrl && !broken ? (
            <img src={product.imageUrl} alt="" loading="lazy" onError={() => setBroken(true)} />
          ) : (
            <Shirt size={24} aria-hidden="true" />
          )}
        </span>
        <span className="chat-product-info">
          <strong>{product.name}</strong>
          <span>
            {product.priceMin === null
              ? 'Chưa có giá'
              : (product.priceMax !== product.priceMin ? 'Từ ' : '') + money(product.priceMin)}
          </span>
          <small>
            {product.sizes.length > 0 && 'Size ' + product.sizes.join(', ') + ' · '}
            <span className={product.inStock ? 'chat-in-stock' : 'chat-out-of-stock'}>
              {product.inStock ? 'Còn hàng' : 'Hết hàng'}
            </span>
          </small>
          <SizeHint size={product.sizeRecommendation} />
        </span>
      </Link>
    </li>
  )
}

function BotReply({ message, onOpen }: { message: BotMessage; onOpen: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const products = expanded ? message.products : message.products.slice(0, visibleProducts)
  const hidden = message.products.length - products.length
  return (
    <div className="chat-message bot">
      <span className="sr-only">Trợ lý:</span>
      <p className="chat-bubble">{message.reply}</p>
      <SizeHint size={message.sizeRecommendation} />
      {products.length > 0 && (
        <ul className="chat-products">
          {products.map((product) => (
            <ProductItem key={product.productId} product={product} onOpen={onOpen} />
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <button type="button" className="chat-more" onClick={() => setExpanded(true)}>
          Xem thêm {hidden} sản phẩm
        </button>
      )}
    </div>
  )
}

export function ChatWidget() {
  const session = useApiSession()
  const userId = session.user?.id ?? null
  const sessionReady = !session.loading && !session.error
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [conversation, setConversation] = useState(loadConversation)
  const { owner, messages } = conversation

  // Messages can hold body measurements: never show one account's chat to the next person.
  // A guest who signs in keeps the chat.
  if (sessionReady && owner !== userId) {
    setConversation({
      owner: userId,
      messages: owner === null ? messages : [],
    })
    if (owner !== null) setDraft('')
  }

  const routeProductId = useMatch('/products/:productId')?.params.productId
  const [context, setContext] = useState({
    productId: routeProductId,
    dismissed: false,
  })
  // Leaving the product page drops the context, including an earlier "bỏ".
  if (context.productId !== routeProductId)
    setContext({ productId: routeProductId, dismissed: false })
  const productId = context.dismissed ? undefined : routeProductId

  const inFlight = useRef<AbortController | null>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)
  const pending = messages.some(
    (message) => message.role === 'user' && message.status === 'pending',
  )

  const cancel = () => {
    inFlight.current?.abort()
    inFlight.current = null
  }
  useEffect(() => cancel, [])
  useEffect(() => saveConversation(conversation), [conversation])
  useEffect(() => {
    // Nothing is waiting any more (cleared or signed out), so stop the request too.
    if (!pending) cancel()
  }, [pending])
  useEffect(() => {
    if (open) input.current?.focus()
    else if (wasOpen.current) launcher.current?.focus()
    wasOpen.current = open
  }, [open])
  useEffect(() => {
    if (open && log.current) log.current.scrollTop = log.current.scrollHeight
  }, [open, messages])

  const update = (change: (messages: ChatMessage[]) => ChatMessage[]) =>
    setConversation((current) => ({
      ...current,
      messages: limitMessages(change(current.messages)),
    }))

  async function deliver(message: UserMessage) {
    const controller = new AbortController()
    inFlight.current = controller
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    const settle = (next: UserMessage, reply?: BotMessage) =>
      update((list) =>
        list.flatMap((item) => (item.id !== message.id ? [item] : reply ? [next, reply] : [next])),
      )
    try {
      const response = await sendChat(message.text, message.productId, controller.signal)
      if (inFlight.current !== controller) return
      settle(
        { ...message, status: 'sent', error: undefined },
        {
          id: crypto.randomUUID(),
          role: 'bot',
          reply: response.reply,
          products: response.products,
          sizeRecommendation: response.sizeRecommendation,
        },
      )
    } catch (error) {
      // Cleared, signed out or unmounted: the answer no longer belongs anywhere.
      if (inFlight.current !== controller) return
      settle({
        ...message,
        status: 'failed',
        error: timedOut
          ? 'Trợ lý phản hồi quá lâu. Vui lòng thử lại.'
          : error instanceof ServiceError
            ? error.message
            : 'Không gửi được tin nhắn. Vui lòng thử lại.',
      })
    } finally {
      clearTimeout(timer)
      if (inFlight.current === controller) inFlight.current = null
    }
  }
  function send(value: string) {
    const text = value.trim()
    if (!text || text.length > maxMessageLength || inFlight.current) return false
    const message: UserMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text,
      productId,
      status: 'pending',
    }
    update((list) => [...list, message])
    void deliver(message)
    return true
  }
  function retry(message: UserMessage) {
    if (inFlight.current) return
    const next: UserMessage = {
      ...message,
      status: 'pending',
      error: undefined,
    }
    update((list) => list.map((item) => (item.id === message.id ? next : item)))
    void deliver(next)
    input.current?.focus()
  }
  function sendDraft() {
    if (send(draft)) setDraft('')
  }
  function clear() {
    cancel()
    update(() => [])
    input.current?.focus()
  }
  // On phones the panel covers the page, so opening a product has to reveal it.
  const openProduct = () => {
    if (window.matchMedia('(max-width: 600px)').matches) setOpen(false)
  }

  if (!open)
    return (
      <button
        ref={launcher}
        type="button"
        className="chat-launcher"
        aria-label="Mở trợ lý mua sắm"
        onClick={() => setOpen(true)}
      >
        <MessageCircle size={26} aria-hidden="true" />
      </button>
    )
  return (
    <section
      className="chat-panel"
      role="dialog"
      aria-label="Trợ lý mua sắm"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) setOpen(false)
      }}
    >
      <header className="chat-header">
        <h2>Trợ lý Themis</h2>
        <button
          type="button"
          aria-label="Xóa hội thoại"
          title="Xóa hội thoại"
          disabled={!messages.length}
          onClick={clear}
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Đóng trợ lý" title="Đóng" onClick={() => setOpen(false)}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div ref={log} className="chat-log" role="log" aria-label="Nội dung hội thoại" tabIndex={0}>
        <div className="chat-message bot">
          <p className="chat-bubble">
            Chào bạn! Mình giúp tìm sản phẩm và gợi ý size. Mỗi câu được trả lời riêng, nên bạn ghi
            đủ thông tin trong cùng một tin nhé.
          </p>
        </div>
        {!messages.length && (
          <div className="chat-suggestions">
            {suggestions.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => {
                  send(text)
                  input.current?.focus()
                }}
              >
                {text}
              </button>
            ))}
          </div>
        )}
        {messages.map((message) =>
          message.role === 'bot' ? (
            <BotReply key={message.id} message={message} onOpen={openProduct} />
          ) : (
            <div className="chat-message user" key={message.id}>
              <span className="sr-only">Bạn:</span>
              <p className="chat-bubble">{message.text}</p>
              {message.productId && <small>Hỏi về sản phẩm đang xem</small>}
              {message.status === 'failed' && (
                <div className="chat-error">
                  <span>{message.error}</span>
                  <button type="button" disabled={pending} onClick={() => retry(message)}>
                    <RotateCcw size={14} aria-hidden="true" />
                    Thử lại
                  </button>
                </div>
              )}
            </div>
          ),
        )}
        {pending && (
          <div className="chat-message bot">
            <p className="chat-bubble chat-typing">Đang trả lời…</p>
          </div>
        )}
      </div>
      {productId && (
        <div className="chat-context">
          <span>Đang hỏi về sản phẩm này</span>
          <button
            type="button"
            aria-label="Bỏ sản phẩm khỏi câu hỏi"
            onClick={() => {
              setContext({ productId: routeProductId, dismissed: true })
              input.current?.focus()
            }}
          >
            Bỏ
          </button>
        </div>
      )}
      <form
        className="chat-form"
        onSubmit={(event) => {
          event.preventDefault()
          sendDraft()
        }}
      >
        <textarea
          ref={input}
          rows={1}
          aria-label="Nhập câu hỏi"
          placeholder="Nhập câu hỏi…"
          maxLength={maxMessageLength}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            sendDraft()
          }}
        />
        <button type="submit" aria-label="Gửi" disabled={pending || !draft.trim()}>
          <SendHorizontal size={20} aria-hidden="true" />
        </button>
        {draft.length >= 400 && (
          <small className="chat-counter">
            {draft.length}/{maxMessageLength}
          </small>
        )}
      </form>
    </section>
  )
}
