import { useEffect, useMemo, useState } from 'react'
import { readOperations } from '../data/adminOperations'
import {
  ArrowUpRight,
  Clock,
  Flame,
  Newspaper,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const TWENTY_FOUR_HOUR_FEED = 'https://cdn.24h.com.vn/upload/rss/congnghethongtin.rss'

type NewsTabId = 'all' | '24h' | 'review' | 'tips'

type NewspaperArticle = {
  id: string
  title: string
  excerpt: string
  url: string
  image: string
  publishedAt: string
  source: '24h.com.vn' | 'JATech Review' | 'Tuổi Trẻ / JATech'
  category: Exclude<NewsTabId, 'all'>
  categoryLabel: string
  isExternal: boolean
  internalRoute?: string
}

const NEWS_TABS: Array<{ id: NewsTabId; label: string }> = [
  { id: 'all', label: 'Trang nhất' },
  { id: '24h', label: 'Tin nóng 24h' },
  { id: 'review', label: 'Đánh giá sản phẩm' },
  { id: 'tips', label: 'Thủ thuật & Build PC' },
]

const FALLBACK_IMAGES = [
  '/images/news/news-cpu-architecture.jpg',
  '/images/news/news-laptop-ai-oled.jpg',
  '/images/news/news-oled-monitor-desk.jpg',
  '/images/promos/promo-vga-rtx.jpg',
  '/images/promos/promo-pc-upgrade.jpg',
  '/images/promos/promo-pc-gaming.jpg',
  '/images/promos/promo-gaming-gear.jpg',
  '/images/promos/promo-smart-devices.jpg',
]

const COMPUTER_TECH_INCLUDE_RE =
  /\b(pc|laptop|macbook|windows|linux|cpu|chip|intel|amd|ryzen|nvidia|rtx|gpu|vga|ram|ddr5|ddr4|ssd|nvme|mainboard|oled|monitor|gaming|wifi|wi-fi|usb|bluetooth|asus|dell|lenovo|acer|msi|gigabyte|hp|apple|logitech|razer|samsung)\b|(máy tính|linh kiện|card đồ họa|bo mạch|ổ cứng|màn hình|bàn phím|chuột không dây|tản nhiệt|nguồn máy tính|bán dẫn|vi xử lý|điện tử|phần cứng|trí tuệ nhân tạo)/i

const OFF_TOPIC_EXCLUDE_RE =
  /(vé số|xổ số|độc đắc|siêu trăng|ngoại hành tinh|tử vi|giống con gì|showbiz|bóng đá|người mẫu|hoa hậu)/i

function isComputerAndElectronicsArticle(title: string, excerpt: string): boolean {
  const combined = `${title} ${excerpt}`
  if (OFF_TOPIC_EXCLUDE_RE.test(combined)) return false
  return COMPUTER_TECH_INCLUDE_RE.test(combined)
}

function pickTopicImage(title: string, excerpt: string, index: number): string {
  const text = `${title} ${excerpt}`.toLowerCase()
  if (/(cpu|chip|intel|amd|ryzen|vi xử lý|bán dẫn|core ultra)/.test(text)) {
    return '/images/news/news-cpu-architecture.jpg'
  }
  if (/(laptop|macbook|zenbook|ultrabook|thinkpad|vivobook)/.test(text)) {
    return '/images/news/news-laptop-ai-oled.jpg'
  }
  if (/(màn hình|monitor|oled|240hz|180hz|wqhd)/.test(text)) {
    return '/images/news/news-oled-monitor-desk.jpg'
  }
  if (/(rtx|gpu|vga|card đồ họa|geforce|radeon)/.test(text)) {
    return '/images/promos/promo-vga-rtx.jpg'
  }
  if (/(bàn phím|chuột|keyboard|mouse|gaming gear|tai nghe)/.test(text)) {
    return '/images/promos/promo-gaming-gear.jpg'
  }
  if (/(ram|ddr5|ssd|nvme|mainboard|bo mạch|nâng cấp)/.test(text)) {
    return '/images/promos/promo-pc-upgrade.jpg'
  }
  if (/(đồng hồ|smartwatch|kính thông minh|meta|đeo tay)/.test(text)) {
    return '/images/promos/promo-smart-devices.jpg'
  }
  return FALLBACK_IMAGES[index % FALLBACK_IMAGES.length]
}

const EDITORIAL_REVIEWS: NewspaperArticle[] = [
  {
    id: 'news-cpu-2026-ai-pc',
    title: 'Xu hướng CPU thế hệ mới 2026: Tích hợp NPU tăng tốc AI trực tiếp trên PC & Laptop',
    excerpt:
      'Các dòng vi xử lý mới từ Intel và AMD tập trung tối ưu hiệu năng/watt, hỗ trợ xử lý tác vụ AI cục bộ và đồ họa mượt mà hơn.',
    url: '/linh-kien-pc?category=cpu',
    internalRoute: '/linh-kien-pc?category=cpu',
    image: '/images/news/news-cpu-architecture.jpg',
    publishedAt: '25/12/2026 • Phần cứng mới',
    source: 'JATech Review',
    category: 'review',
    categoryLabel: 'Vi xử lý & Chip',
    isExternal: false,
  },
  {
    id: 'review-rtx-5060-ti',
    title: 'Đánh giá hiệu năng RTX 5060 Ti 16GB: Lựa chọn sáng giá cho game 2K và dựng phim',
    excerpt:
      'Dung lượng VRAM 16GB GDDR7 giúp card đồ họa tầm trung xử lý mượt các tựa game AAA thiết lập cao và tác vụ AI cục bộ.',
    url: '/linh-kien-pc?category=gpu',
    internalRoute: '/linh-kien-pc?category=gpu',
    image: '/images/promos/promo-vga-rtx.jpg',
    publishedAt: '25/12/2026 • Góc Review',
    source: 'JATech Review',
    category: 'review',
    categoryLabel: 'Đánh giá VGA',
    isExternal: false,
  },
  {
    id: 'review-zenbook-oled',
    title: 'Trên tay laptop mỏng nhẹ màn hình OLED cho sinh viên và nhân viên văn phòng 2026',
    excerpt:
      'Thiết kế kim loại chỉ khoảng 1.2kg, thời lượng pin cả ngày cùng màn hình OLED sắc nét giúp làm việc linh hoạt mọi nơi.',
    url: '/laptop-phu-kien?category=laptop',
    internalRoute: '/laptop-phu-kien?category=laptop',
    image: '/images/news/news-laptop-ai-oled.jpg',
    publishedAt: '24/12/2026 • Góc Review',
    source: 'JATech Review',
    category: 'review',
    categoryLabel: 'Đánh giá Laptop',
    isExternal: false,
  },
  {
    id: 'tips-build-pc-airflow',
    title: 'Kinh nghiệm chọn nguồn ATX 3.0 và tối ưu luồng gió khi tự Build PC Gaming',
    excerpt:
      'Phối hợp công suất nguồn dư dả 20–30%, bố trí quạt hút – xả cân bằng giúp dàn máy vận hành êm ái và bền linh kiện.',
    url: '/build-pc',
    internalRoute: '/build-pc',
    image: '/images/promos/promo-pc-gaming.jpg',
    publishedAt: '24/12/2026 • Thủ thuật',
    source: 'Tuổi Trẻ / JATech',
    category: 'tips',
    categoryLabel: 'Kinh nghiệm Build PC',
    isExternal: false,
  },
  {
    id: 'review-monitor-240hz',
    title: 'Màn hình OLED 240Hz hay IPS 180Hz: Game thủ FPS và người làm đồ họa nên chọn chuẩn nào?',
    excerpt:
      'So sánh độ mượt chuyển động, độ phủ màu sRGB/DCI-P3 và tầm giá thực tế của các mẫu màn hình 24 inch và 27 inch phổ biến.',
    url: '/laptop-phu-kien?category=monitor',
    internalRoute: '/laptop-phu-kien?category=monitor',
    image: '/images/news/news-oled-monitor-desk.jpg',
    publishedAt: '23/12/2026 • Tư vấn',
    source: 'JATech Review',
    category: 'review',
    categoryLabel: 'Màn hình',
    isExternal: false,
  },
  {
    id: 'tips-ram-ddr5-ssd',
    title: 'Nâng cấp RAM DDR5 và SSD NVMe Gen4: Nên ưu tiên dung lượng hay tốc độ bus?',
    excerpt:
      'Hướng dẫn chọn kit RAM 32GB Dual-Channel và ổ cứng PCIe 4.0 tối ưu hiệu năng thực tế cho cả lập trình, đồ họa và chơi game.',
    url: '/linh-kien-pc?category=ram',
    internalRoute: '/linh-kien-pc?category=ram',
    image: '/images/promos/promo-pc-upgrade.jpg',
    publishedAt: '22/12/2026 • Thủ thuật',
    source: 'Tuổi Trẻ / JATech',
    category: 'tips',
    categoryLabel: 'Nâng cấp PC',
    isExternal: false,
  },
  {
    id: 'review-wireless-gear',
    title: 'Xu hướng Gaming Gear không dây siêu nhẹ: Chuột 54g và bàn phím cơ 75% Hotswap',
    excerpt:
      'Công nghệ kết nối 2.4GHz độ trễ thấp thay thế hoàn toàn dây cáp rườm rà mà vẫn giữ độ chính xác cao khi thi đấu.',
    url: '/laptop-phu-kien?category=peripherals',
    internalRoute: '/laptop-phu-kien?category=peripherals',
    image: '/images/promos/promo-gaming-gear.jpg',
    publishedAt: '21/12/2026 • Góc Review',
    source: 'JATech Review',
    category: 'review',
    categoryLabel: 'Gaming Gear',
    isExternal: false,
  },
]

const NEWS_SOURCES = [
  {
    name: 'Tuổi Trẻ Online',
    section: 'Công nghệ • Chuyển đổi số',
    description: 'Mở chuyên mục Công nghệ của Báo Tuổi Trẻ để đọc tin tức thời sự số mới nhất.',
    url: 'https://tuoitre.vn/cong-nghe.htm',
    badgeClass: 'bg-jt-burgundy text-white',
  },
  {
    name: '24h Công nghệ',
    section: 'Máy tính • AI • Thủ thuật',
    description: 'Chuyên mục Công nghệ thông tin cập nhật liên tục từ 24h.com.vn.',
    url: 'https://www.24h.com.vn/cong-nghe-thong-tin-c55.html',
    badgeClass: 'bg-jt-burgundy text-white',
  },
]

function extractExcerptAndImage(
  title: string,
  rawDescription: string,
  index: number
): {
  excerpt: string
  image: string
} {
  if (!rawDescription) {
    const excerpt =
      'Cập nhật tin tức điện tử, máy tính, phần cứng và công nghệ mới nhất từ tòa soạn.'
    return {
      excerpt,
      image: pickTopicImage(title, excerpt, index),
    }
  }

  const parsed = new DOMParser().parseFromString(rawDescription, 'text/html')
  const imgSrc = parsed.querySelector('img')?.getAttribute('src')?.trim()
  const cleanText = (parsed.body.textContent ?? '').replace(/\s+/g, ' ').trim()
  const excerpt =
    cleanText.length > 0
      ? cleanText
      : 'Cập nhật tin tức điện tử, máy tính, phần cứng và công nghệ mới nhất từ tòa soạn.'

  return {
    excerpt,
    image: imgSrc && imgSrc.startsWith('http') ? imgSrc : pickTopicImage(title, excerpt, index),
  }
}

export function NewsPage() {
  const [localArticles] = useState(() => readOperations().articles.filter(({ published }) => published))
  const [rssArticles, setRssArticles] = useState<NewspaperArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [activeTab, setActiveTab] = useState<NewsTabId>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError(false)

    fetch(TWENTY_FOUR_HOUR_FEED, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Không tải được RSS')
        return response.text()
      })
      .then((xml) => {
        const doc = new DOMParser().parseFromString(xml, 'application/xml')
        if (doc.querySelector('parsererror')) throw new Error('RSS không hợp lệ')

        const latest = Array.from(doc.querySelectorAll('item'))
          .map((item, idx): NewspaperArticle | null => {
            const title = item.querySelector('title')?.textContent?.trim()
            const rawUrl = item.querySelector('link')?.textContent?.trim()
            const publishedAt = item.querySelector('pubDate')?.textContent?.trim() ?? ''
            const description = item.querySelector('description')?.textContent?.trim() ?? ''
            if (!title || !rawUrl) return null

            try {
              const parsedUrl = new URL(rawUrl)
              if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'www.24h.com.vn') {
                return null
              }
              const { excerpt, image } = extractExcerptAndImage(title, description, idx)
              if (!isComputerAndElectronicsArticle(title, excerpt)) {
                return null
              }
              return {
                id: `rss-${idx}-${parsedUrl.pathname}`,
                title,
                excerpt,
                url: parsedUrl.toString(),
                image,
                publishedAt,
                source: '24h.com.vn',
                category: '24h',
                categoryLabel: 'Tin điện tử & PC',
                isExternal: true,
              }
            } catch {
              return null
            }
          })
          .filter((article): article is NewspaperArticle => article !== null)
          .slice(0, 14)

        if (active) {
          setRssArticles(latest)
          setUpdatedAt(new Date())
        }
      })
      .catch(() => {
        if (active) setLoadError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [refreshKey])

  const formatPublishedAt = (value: string) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value || 'Mới cập nhật'
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  const allArticles = useMemo(() => {
    if (rssArticles.length === 0) return EDITORIAL_REVIEWS
    const combined: NewspaperArticle[] = []
    const maxLen = Math.max(rssArticles.length, EDITORIAL_REVIEWS.length)
    for (let i = 0; i < maxLen; i++) {
      if (rssArticles[i]) combined.push(rssArticles[i])
      if (i % 2 === 1 && EDITORIAL_REVIEWS[Math.floor(i / 2)]) {
        combined.push(EDITORIAL_REVIEWS[Math.floor(i / 2)])
      }
    }
    for (const rev of EDITORIAL_REVIEWS) {
      if (!combined.some((item) => item.id === rev.id)) {
        combined.push(rev)
      }
    }
    return combined
  }, [rssArticles])

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allArticles.filter((article) => {
      if (activeTab !== 'all' && article.category !== activeTab) return false
      if (!q) return true
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.categoryLabel.toLowerCase().includes(q)
      )
    })
  }, [allArticles, activeTab, searchQuery])

  const leadArticle = filteredArticles[0] ?? null
  const subFeaturedArticles = filteredArticles.slice(1, 4)
  const streamArticles = filteredArticles.slice(4)
  const mostReadArticles = (rssArticles.length > 0 ? rssArticles : EDITORIAL_REVIEWS).slice(0, 6)

  const [todayLabel] = useState(() =>
    new Intl.DateTimeFormat('vi-VN', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date())
  )

  const renderArticleLink = (
    article: NewspaperArticle,
    className: string,
    children: React.ReactNode
  ) => {
    if (!article.isExternal && article.internalRoute) {
      return (
        <Link to={article.internalRoute} className={className}>
          {children}
        </Link>
      )
    }
    return (
      <a href={article.url} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    )
  }

  return (
    <div className="bg-white text-black">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6">
        {/* Newspaper Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-jt-slate/25 pb-3 text-xs text-jt-slate">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            <Link to="/" className="hover:text-black">
              Trang chủ
            </Link>
            <span>/</span>
            <span className="font-semibold text-black">Tin tức - Review</span>
          </nav>
          <div className="flex items-center gap-3">
            <span className="capitalize">{todayLabel}</span>
            {updatedAt && (
              <span className="hidden sm:inline text-jt-slate">
                • Cập nhật{' '}
                {new Intl.DateTimeFormat('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(updatedAt)}
              </span>
            )}
          </div>
        </div>

        {/* Masthead */}
        <header className="mt-5 flex flex-col gap-4 border-b-2 border-black pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-jt-burgundy">
              <Newspaper className="h-4 w-4" aria-hidden="true" />
              Nhịp sống công nghệ • Đánh giá phần cứng
            </div>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
              JATech Tin Tức &amp; Review
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-jt-slate"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm bài viết, review..."
                aria-label="Tìm kiếm bài viết"
                className="w-full rounded-lg border border-jt-slate/35 bg-white py-2 pl-9 pr-8 text-xs text-black placeholder:text-jt-slate focus:border-jt-navy focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-jt-slate hover:text-black"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-jt-navy/35 bg-white px-3.5 py-2 text-xs font-semibold text-jt-navy transition-colors hover:bg-jt-navy hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Làm mới tin
            </button>
          </div>
        </header>

        {localArticles.some(({ title, body }) => `${title} ${body}`.toLowerCase().includes(searchQuery.trim().toLowerCase())) && (
          <section aria-labelledby="jatech-news" className="mt-6 border-y border-jt-slate/25 py-5">
            <h2 id="jatech-news" className="font-display text-xl font-extrabold">Bài viết JATech</h2>
            {localArticles.filter(({ title, body }) => `${title} ${body}`.toLowerCase().includes(searchQuery.trim().toLowerCase())).map(({ id, title, body }) => (
              <details key={id} className="border-b border-jt-slate/15 py-3 last:border-b-0">
                <summary className="cursor-pointer font-semibold text-jt-navy">{title}</summary>
                <p className="mt-3 max-w-3xl whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">{body}</p>
              </details>
            ))}
          </section>
        )}

        {/* Newspaper Section Tabs (Tuổi Trẻ / 24h style) */}
        <div
          role="tablist"
          aria-label="Chuyên mục tin tức"
          className="flex flex-wrap items-center gap-1 border-b border-jt-slate/25 py-2.5"
        >
          {NEWS_TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide transition-colors ${
                  active
                    ? 'bg-jt-burgundy text-white'
                    : 'text-black hover:bg-jt-slate-tint hover:text-jt-burgundy'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Status / RSS Notice */}
        {loading && rssArticles.length === 0 && (
          <p role="status" className="mt-4 rounded-xl bg-jt-sand/30 px-4 py-3 text-xs font-medium text-black">
            Đang tải bản tin mới nhất từ 24h Công nghệ...
          </p>
        )}
        {!loading && loadError && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-jt-slate/25 bg-jt-sand/25 px-4 py-3 text-xs">
            <span className="text-black">
              Không thể kết nối trực tiếp tới nguồn RSS 24h lúc này. Đang hiển thị các bài đánh giá &amp; tư vấn từ JATech.
            </span>
            <a
              href="https://www.24h.com.vn/cong-nghe-thong-tin-c55.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-jt-burgundy hover:underline"
            >
              Mở 24h Công nghệ <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Main Newspaper Grid: 8 cols main + 4 cols sidebar */}
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Left / Main Editorial Column */}
          <div className="lg:col-span-8">
            {leadArticle ? (
              <>
                {/* Lead Hero Article */}
                <article className="group border-b border-jt-slate/25 pb-6">
                  <div className="grid gap-5 md:grid-cols-12">
                    <div className="md:col-span-7">
                      {renderArticleLink(
                        leadArticle,
                        'block aspect-video overflow-hidden rounded-xl bg-jt-slate-tint',
                        <img
                          src={leadArticle.image}
                          alt={leadArticle.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                    </div>
                    <div className="flex flex-col justify-between md:col-span-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                          <span className="rounded bg-jt-burgundy px-2 py-0.5 text-white">
                            Tiêu điểm
                          </span>
                          <span className="text-jt-navy">{leadArticle.categoryLabel}</span>
                        </div>
                        <h2 className="mt-2.5 font-display text-xl font-extrabold leading-snug text-black transition-colors group-hover:text-jt-burgundy sm:text-2xl">
                          {renderArticleLink(leadArticle, 'block', leadArticle.title)}
                        </h2>
                        <p className="mt-2.5 line-clamp-4 text-sm leading-relaxed text-jt-slate">
                          {leadArticle.excerpt}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-xs text-jt-slate">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatPublishedAt(leadArticle.publishedAt)}
                        </span>
                        <span className="font-semibold text-black">{leadArticle.source}</span>
                      </div>
                    </div>
                  </div>
                </article>

                {/* 3 Sub-featured Articles Row */}
                {subFeaturedArticles.length > 0 && (
                  <div className="grid gap-5 border-b border-jt-slate/25 py-6 sm:grid-cols-3">
                    {subFeaturedArticles.map((article) => (
                      <article key={article.id} className="group flex flex-col">
                        {renderArticleLink(
                          article,
                          'block aspect-[16/10] overflow-hidden rounded-lg bg-jt-slate-tint',
                          <img
                            src={article.image}
                            alt={article.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        )}
                        <span className="mt-2.5 text-[11px] font-bold uppercase tracking-wide text-jt-burgundy">
                          {article.categoryLabel}
                        </span>
                        <h3 className="mt-1 line-clamp-3 font-display text-sm font-bold leading-snug text-black transition-colors group-hover:text-jt-burgundy">
                          {renderArticleLink(article, 'block', article.title)}
                        </h3>
                        <p className="mt-auto pt-2 text-[11px] text-jt-slate">
                          {formatPublishedAt(article.publishedAt)} · {article.source}
                        </p>
                      </article>
                    ))}
                  </div>
                )}

                {/* News Stream List (Classic Vietnamese Newspaper Feed) */}
                {streamArticles.length > 0 && (
                  <div className="divide-y divide-jt-slate/20">
                    {streamArticles.map((article) => (
                      <article
                        key={article.id}
                        className="group flex flex-col gap-4 py-5 sm:flex-row"
                      >
                        {renderArticleLink(
                          article,
                          'block aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg bg-jt-slate-tint sm:w-52',
                          <img
                            src={article.image}
                            alt={article.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        )}
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
                              <span className="text-jt-burgundy">{article.categoryLabel}</span>
                              <span className="text-jt-slate">•</span>
                              <span className="text-jt-navy">{article.source}</span>
                            </div>
                            <h3 className="mt-1 font-display text-base font-bold leading-snug text-black transition-colors group-hover:text-jt-burgundy sm:text-lg">
                              {renderArticleLink(article, 'block', article.title)}
                            </h3>
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-jt-slate sm:text-sm">
                              {article.excerpt}
                            </p>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between text-xs text-jt-slate">
                            <span>{formatPublishedAt(article.publishedAt)}</span>
                            {renderArticleLink(
                              article,
                              'inline-flex items-center gap-1 font-semibold text-jt-navy group-hover:text-jt-burgundy',
                              <>
                                Đọc tiếp
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-jt-slate/35 bg-jt-slate-tint/35 p-10 text-center">
                <p className="font-display text-base font-bold text-black">
                  Không tìm thấy bài viết phù hợp
                </p>
                <p className="mt-1 text-xs text-jt-slate">
                  Thử từ khóa khác hoặc quay lại Trang nhất để xem tất cả tin mới.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('all')
                    setSearchQuery('')
                  }}
                  className="mt-4 rounded-lg bg-jt-burgundy px-4 py-2 text-xs font-semibold text-white hover:bg-jt-terracotta"
                >
                  Xem Trang nhất
                </button>
              </div>
            )}
          </div>

          {/* Right Newspaper Sidebar */}
          <aside className="space-y-6 lg:col-span-4">
            {/* Most Read / Trending Box */}
            <section
              aria-labelledby="most-read-heading"
              className="rounded-2xl border border-jt-slate/25 bg-jt-sand/20 p-5"
            >
              <div className="flex items-center gap-2 border-b border-jt-slate/25 pb-3">
                <Flame className="h-4 w-4 text-jt-burgundy" aria-hidden="true" />
                <h2
                  id="most-read-heading"
                  className="font-display text-base font-extrabold uppercase tracking-wide text-black"
                >
                  Đọc nhiều hôm nay
                </h2>
              </div>
              <ol className="divide-y divide-jt-slate/20">
                {mostReadArticles.map((article, index) => (
                  <li key={`top-${article.id}`} className="group flex gap-3 py-3 first:pt-3.5 last:pb-0">
                    <span className="font-display text-lg font-extrabold leading-none text-jt-burgundy tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold leading-snug text-black transition-colors group-hover:text-jt-burgundy sm:text-sm">
                        {renderArticleLink(article, 'block', article.title)}
                      </h3>
                      <p className="mt-1 text-[11px] text-jt-slate">
                        {article.source}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* JATech Buying Guides Quick Box */}
            <section
              aria-labelledby="jatech-corner-heading"
              className="rounded-2xl border border-jt-slate/25 bg-white p-5"
            >
              <div className="flex items-center gap-2 border-b border-jt-slate/25 pb-3">
                <Sparkles className="h-4 w-4 text-jt-navy" aria-hidden="true" />
                <h2
                  id="jatech-corner-heading"
                  className="font-display text-base font-extrabold uppercase tracking-wide text-black"
                >
                  Tòa soạn đối tác
                </h2>
              </div>
              <div className="mt-4 space-y-3">
                {NEWS_SOURCES.map((source) => (
                  <a
                    key={source.name}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-xl border border-jt-slate/25 p-4 transition-colors hover:border-jt-terracotta hover:bg-jt-sand/15"
                  >
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${source.badgeClass}`}
                    >
                      {source.section}
                    </span>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-extrabold text-black group-hover:text-jt-burgundy">
                        {source.name}
                      </h3>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-jt-slate group-hover:text-jt-burgundy" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-jt-slate">
                      {source.description}
                    </p>
                  </a>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
