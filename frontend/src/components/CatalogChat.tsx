import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare, RotateCcw, Send, ShoppingBag, X } from 'lucide-react'
import { ApiError } from '../lib/apiClient'
import {
  queryCatalogChatbot,
  type ChatbotIntent,
  type ChatbotProductCardDto,
} from '../lib/chatbotApi'
import { formatVndString } from '../utils/format'

interface ChatEntry {
  id: string
  role: 'user' | 'bot' | 'error'
  text: string
  intent?: ChatbotIntent
  noResult?: boolean
  products?: ChatbotProductCardDto[]
  retryText?: string
}

const MAX_QUERY_LEN = 500

const QUICK_PROMPTS = [
  'Laptop',
  'Màn hình',
  'Laptop dưới 20 triệu',
]

function ChatProductCard({ item }: { item: ChatbotProductCardDto }) {
  const [imgFailed, setImgFailed] = useState(false)
  const href = `/san-pham/${encodeURIComponent(item.slug)}`

  return (
    <Link
      to={href}
      className="flex items-center gap-3 rounded-xl border border-jt-slate/20 bg-white p-2.5 transition-colors hover:border-jt-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-jt-sand-soft p-1">
        {item.thumbnailUrl && !imgFailed ? (
          <img
            src={item.thumbnailUrl}
            alt={item.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <ShoppingBag className="h-5 w-5 text-jt-slate/50" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-xs font-bold leading-snug text-black">{item.name}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-jt-burgundy tabular-nums">
            {formatVndString(item.price)}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              item.inStock
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-jt-slate/10 text-jt-slate'
            }`}
          >
            {item.inStock ? `Còn ${item.availableQuantity}` : 'Hết hàng'}
          </span>
        </div>
      </div>
    </Link>
  )
}

export function CatalogChat() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [entries, setEntries] = useState<ChatEntry[]>([])

  const triggerRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const requestSeqRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 40)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [open])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [entries, sending])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePanel()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  function closePanel() {
    requestSeqRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    setSending(false)
    setOpen(false)
    window.setTimeout(() => triggerRef.current?.focus(), 20)
  }

  function resetChat() {
    requestSeqRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    setSending(false)
    setEntries([])
    setInput('')
    inputRef.current?.focus()
  }

  async function sendQuery(rawText: string, appendUser = true) {
    const trimmed = rawText.trim()
    if (!trimmed || trimmed.length > MAX_QUERY_LEN || sending) return

    const seq = ++requestSeqRef.current
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    if (appendUser) {
      setEntries((prev) => [
        ...prev,
        { id: `u-${Date.now()}-${seq}`, role: 'user', text: trimmed },
      ])
      setInput('')
    }

    setSending(true)
    try {
      const res = await queryCatalogChatbot(trimmed, controller.signal)
      if (requestSeqRef.current !== seq) return
      setEntries((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}-${seq}`,
          role: 'bot',
          text: res.message,
          intent: res.intent,
          noResult: res.noResult,
          products: Array.isArray(res.products) ? res.products.slice(0, 5) : [],
        },
      ])
    } catch (err) {
      if (requestSeqRef.current !== seq) return
      let errorText = 'Không thể kết nối trợ lý tìm sản phẩm. Vui lòng thử lại.'
      if (err instanceof ApiError) {
        if (err.status === 429) {
          errorText = err.retryAfterSeconds
            ? `Bạn gửi quá nhanh (tối đa 30 lượt/phút). Vui lòng thử lại sau ${err.retryAfterSeconds} giây.`
            : 'Bạn gửi quá nhanh. Vui lòng chờ giây lát rồi thử lại.'
        } else {
          errorText = err.message
        }
      }
      setEntries((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}-${seq}`,
          role: 'error',
          text: errorText,
          retryText: trimmed,
        },
      ])
    } finally {
      if (requestSeqRef.current === seq) {
        setSending(false)
      }
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    void sendQuery(input, true)
  }

  const trimmedLen = input.trim().length
  const overLimit = trimmedLen > MAX_QUERY_LEN

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-controls="jatech-catalog-chat"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-jt-burgundy px-4 text-sm font-bold text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-jt-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>Tìm sản phẩm</span>
        </button>
      ) : (
        <section
          id="jatech-catalog-chat"
          role="dialog"
          aria-label="Trợ lý tìm sản phẩm JATech"
          className="flex max-h-[75dvh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-jt-slate/25 bg-white shadow-2xl sm:w-[390px]"
        >
          <header className="flex items-center justify-between gap-3 bg-jt-navy px-4 py-3 text-white">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-extrabold">Trợ lý tìm sản phẩm JATech</h2>
              <p className="text-[11px] text-white/80">Hỏi theo loại linh kiện, hãng hoặc ngân sách</p>
            </div>
            <div className="flex items-center gap-1">
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={resetChat}
                  aria-label="Làm mới cuộc trò chuyện"
                  className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={closePanel}
                aria-label="Đóng trợ lý tìm sản phẩm"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto bg-jt-sand-tint/30 p-3.5 text-sm"
          >
            {entries.length === 0 && (
              <div className="space-y-3 rounded-xl border border-jt-slate/20 bg-white p-3 text-xs text-jt-slate">
                <p>
                  Nhập câu hỏi bằng tiếng Việt hoặc tiếng Anh để tìm sản phẩm thực tế trong kho JATech.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendQuery(q, true)}
                      className="rounded-full border border-jt-slate/25 bg-jt-sand-tint/50 px-2.5 py-1 text-[11px] font-semibold text-black transition-colors hover:border-jt-burgundy hover:bg-jt-burgundy hover:text-white"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {entries.map((entry) => {
              if (entry.role === 'user') {
                return (
                  <div key={entry.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-jt-burgundy px-3.5 py-2 text-xs font-medium text-white">
                      {entry.text}
                    </p>
                  </div>
                )
              }

              if (entry.role === 'error') {
                return (
                  <div
                    key={entry.id}
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900"
                  >
                    <p>{entry.text}</p>
                    {entry.retryText && (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={() => void sendQuery(entry.retryText!, false)}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Thử lại
                      </button>
                    )}
                  </div>
                )
              }

              return (
                <div key={entry.id} className="space-y-2">
                  <div className="rounded-2xl rounded-bl-sm border border-jt-slate/20 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-black">
                    <p>{entry.text}</p>
                    {entry.intent === 'NEEDS_CLARIFICATION' && (
                      <p className="mt-1.5 text-[11px] text-jt-slate">
                        Gợi ý: Hãy nêu rõ loại linh kiện và ngân sách (ví dụ: &ldquo;VGA dưới 5 triệu&rdquo;).
                      </p>
                    )}
                    {entry.intent === 'BUILD_PC_UNSUPPORTED' && (
                      <Link
                        to="/build-pc"
                        className="mt-2 inline-block text-[11px] font-bold text-jt-burgundy underline"
                      >
                        Mở công cụ tự Build PC →
                      </Link>
                    )}
                  </div>

                  {entry.intent === 'PRODUCT_SEARCH' &&
                    !entry.noResult &&
                    entry.products &&
                    entry.products.length > 0 && (
                      <div className="space-y-2">
                        {entry.products.map((prod) => (
                          <ChatProductCard key={prod.slug} item={prod} />
                        ))}
                      </div>
                    )}
                </div>
              )
            })}

            {sending && (
              <p className="text-xs font-medium text-jt-slate">Đang tìm sản phẩm phù hợp...</p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-jt-slate/20 bg-white p-2.5">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                maxLength={MAX_QUERY_LEN}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="VD: VGA dưới 5 triệu..."
                aria-label="Nhập câu hỏi tìm sản phẩm"
                className="h-10 min-w-0 flex-1 rounded-xl border border-jt-slate/30 bg-white px-3 text-xs text-black outline-none focus:border-jt-burgundy"
              />
              <button
                type="submit"
                disabled={sending || trimmedLen === 0 || overLimit}
                aria-label="Gửi câu hỏi"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-jt-burgundy text-white transition-colors hover:bg-jt-navy disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {overLimit && (
              <p className="mt-1 text-[11px] text-red-700">
                Câu hỏi tối đa {MAX_QUERY_LEN} ký tự.
              </p>
            )}
          </form>
        </section>
      )}
    </div>
  )
}
