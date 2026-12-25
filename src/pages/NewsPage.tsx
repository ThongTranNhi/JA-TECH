import { useEffect, useState } from 'react'
import { ArrowUpRight, Cpu, Laptop, Newspaper, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'

const TWENTY_FOUR_HOUR_FEED = 'https://cdn.24h.com.vn/upload/rss/congnghethongtin.rss'

type NewsArticle = {
  title: string
  url: string
  publishedAt: string
}

const NEWS_SOURCES = [
  {
    name: 'Tuổi Trẻ Online',
    eyebrow: 'Công nghệ • Chuyển đổi số • Nhịp sống số',
    description: 'Mở chuyên mục Công nghệ của Báo Tuổi Trẻ để xem các tin mới nhất tại nguồn.',
    url: 'https://tuoitre.vn/cong-nghe.htm',
    mark: '01',
    tone: 'bg-jt-burgundy text-jt-sand',
  },
  {
    name: '24h Công nghệ',
    eyebrow: 'Máy tính • Phần mềm • AI • Thủ thuật',
    description: 'Nguồn tin được tải tự động ở đầu trang. Mở chuyên mục để xem đầy đủ bài viết tại 24h.',
    url: 'https://www.24h.com.vn/cong-nghe-thong-tin-c55.html',
    mark: '02',
    tone: 'bg-jt-navy text-jt-sand',
  },
]

export function NewsPage() {
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)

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
        const document = new DOMParser().parseFromString(xml, 'application/xml')
        if (document.querySelector('parsererror')) throw new Error('RSS không hợp lệ')

        const latest = Array.from(document.querySelectorAll('item'))
          .map((item): NewsArticle | null => {
            const title = item.querySelector('title')?.textContent?.trim()
            const rawUrl = item.querySelector('link')?.textContent?.trim()
            const publishedAt = item.querySelector('pubDate')?.textContent?.trim() ?? ''
            if (!title || !rawUrl) return null

            try {
              const parsedUrl = new URL(rawUrl)
              if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'www.24h.com.vn') return null
              return { title, url: parsedUrl.toString(), publishedAt }
            } catch {
              return null
            }
          })
          .filter((article): article is NewsArticle => article !== null)
          .slice(0, 8)

        if (active) {
          setArticles(latest)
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
    if (Number.isNaN(date.getTime())) return '24h.com.vn'
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-8 sm:px-6 lg:px-10 lg:pb-24">
      <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
        <Link to="/" className="hover:text-jt-navy">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold text-black">Tin tức</span>
      </nav>

      <section
        aria-labelledby="news-heading"
        className="relative mt-5 overflow-hidden rounded-[28px] bg-jt-sand px-6 py-8 sm:px-10 sm:py-11 lg:px-14 lg:py-14"
      >
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[30px] border-jt-burgundy/15 sm:h-80 sm:w-80" />
        <div className="relative max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-jt-slate">
            <Newspaper className="h-4 w-4 text-jt-burgundy" aria-hidden="true" />
            JATech Journal
          </div>
          <h1
            id="news-heading"
            className="mt-4 font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-jt-navy sm:text-5xl lg:text-7xl"
          >
            Tin công nghệ
            <span className="text-jt-burgundy">.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-jt-navy/85 sm:text-lg">
            Theo dõi tin công nghệ từ các báo trong nước. Mỗi liên kết sẽ mở chuyên mục mới nhất tại tòa soạn.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 text-xs font-bold uppercase tracking-wider text-jt-navy">
            <span className="inline-flex items-center gap-2 border-y border-jt-slate/35 py-2.5">
              <Cpu className="h-4 w-4 text-jt-burgundy" aria-hidden="true" /> PC &amp; linh kiện
            </span>
            <span className="inline-flex items-center gap-2 border-y border-jt-slate/35 py-2.5 sm:ml-4">
              <Laptop className="h-4 w-4 text-jt-burgundy" aria-hidden="true" /> Laptop &amp; công nghệ
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="latest-news-heading" className="mt-12 sm:mt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-jt-slate/30 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-jt-burgundy">24h Công nghệ</p>
            <h2 id="latest-news-heading" className="mt-1 font-display text-2xl font-extrabold tracking-tight text-jt-navy sm:text-3xl">
              Tin mới nhất
            </h2>
            <p className="mt-1 text-sm text-jt-slate">
              {updatedAt
                ? `Cập nhật lúc ${new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }).format(updatedAt)}`
                : 'Tải tin mới khi mở trang'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-jt-navy/35 px-4 text-sm font-semibold text-jt-navy transition hover:bg-jt-navy hover:text-jt-sand disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Làm mới tin
          </button>
        </div>

        {loading && (
          <p role="status" className="rounded-2xl bg-jt-sand/45 p-6 text-sm text-jt-slate">
            Đang tải tin mới từ 24h...
          </p>
        )}
        {!loading && loadError && (
          <div className="rounded-2xl border border-jt-slate/25 bg-jt-sand/45 p-6">
            <p className="font-semibold text-jt-navy">Chưa tải được nguồn tin lúc này.</p>
            <a
              href="https://www.24h.com.vn/cong-nghe-thong-tin-c55.html"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-jt-burgundy hover:underline"
            >
              Mở trực tiếp 24h Công nghệ <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        )}
        {!loading && !loadError && articles.length === 0 && (
          <p className="rounded-2xl bg-jt-sand/45 p-6 text-sm text-jt-slate">
            Chưa có bài viết mới trong nguồn RSS.
          </p>
        )}
        {!loading && !loadError && articles.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {articles.map((article, index) => (
              <article key={article.url} className="group flex gap-4 rounded-2xl border border-jt-slate/25 bg-jt-sand/35 p-5 transition-colors hover:border-jt-burgundy/50 hover:bg-jt-sand/60">
                <span className="pt-0.5 font-display text-sm font-extrabold text-jt-terracotta">{String(index + 1).padStart(2, '0')}</span>
                <div className="min-w-0">
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-base font-bold leading-snug text-jt-navy transition-colors group-hover:text-jt-burgundy sm:text-lg"
                  >
                    {article.title}
                  </a>
                  <p className="mt-2 text-xs font-medium text-jt-slate">
                    {formatPublishedAt(article.publishedAt)} · Theo 24h.com.vn
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="sources-heading" className="mt-12 sm:mt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-jt-slate/30 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-jt-burgundy">Báo chí trong nước</p>
            <h2 id="sources-heading" className="mt-1 font-display text-2xl font-extrabold tracking-tight text-jt-navy sm:text-3xl">
              Tin mới nhất từ các tòa soạn
            </h2>
          </div>
          <span className="text-sm text-jt-slate">Bài viết được xem trực tiếp trên website nguồn</span>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {NEWS_SOURCES.map((source) => (
            <article
              key={source.name}
              className="group relative flex min-h-[270px] flex-col justify-between overflow-hidden rounded-[22px] border border-jt-slate/25 bg-jt-sand/45 p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-8"
            >
              <div className="pointer-events-none absolute -right-6 -top-8 font-display text-[150px] font-extrabold leading-none text-jt-navy/[.05]" aria-hidden="true">
                {source.mark}
              </div>
              <div className="relative">
                <span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${source.tone}`}>
                  {source.eyebrow}
                </span>
                <h3 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-jt-navy sm:text-4xl">
                  {source.name}
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-jt-slate sm:text-base">
                  {source.description}
                </p>
              </div>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="relative mt-8 inline-flex min-h-12 w-fit items-center gap-3 rounded-full bg-jt-burgundy px-5 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jt-burgundy"
              >
                Mở trang tin
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
