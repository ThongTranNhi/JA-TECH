import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  HardDrive,
  Headphones,
  Laptop,
  Mail,
  Monitor,
  MonitorCheck,
  Phone,
  Search,
  ShieldAlert,
} from 'lucide-react'

type LookupMode = 'ticket' | 'serial'

const TICKET_STEPS = ['Đã tiếp nhận', 'Đang kiểm tra', 'Chờ trả khách', 'Hoàn thành']

const SAMPLE_TICKETS = [
  {
    code: 'BH-2026-8812',
    phone: '0901234567',
    product: 'ASUS Prime GeForce RTX 5060 Ti 16GB',
    step: 2,
    received: '22/12/2026',
    eta: '27/12/2026',
    branch: 'JATech TP.HCM',
  },
  {
    code: 'BH-2026-7940',
    phone: '0987654321',
    product: 'ASUS Zenbook 14 OLED UM3406GA',
    step: 3,
    received: '19/12/2026',
    eta: '25/12/2026',
    branch: 'JATech Hà Nội',
  },
]

const SAMPLE_SERIALS = [
  {
    serial: 'JT-LAP-2026-01',
    product: 'ASUS Zenbook 14 OLED UM3406GA',
    status: 'Còn bảo hành (24 tháng)',
    active: true,
    expiry: '15/06/2028',
    center: 'JATech Care — Toàn quốc',
  },
  {
    serial: 'JT-VGA-5060-88',
    product: 'ASUS Prime GeForce RTX 5060 Ti 16GB',
    status: 'Còn bảo hành (36 tháng)',
    active: true,
    expiry: '10/09/2029',
    center: 'Trung tâm Linh kiện JATech',
  },
  {
    serial: 'JT-PC-4060-12',
    product: 'PC Gaming Cougar Ryzen 5 5600 / RTX 4060',
    status: 'Hết hạn trọn bộ (linh kiện lẻ còn hạn hãng)',
    active: false,
    expiry: '01/03/2026',
    center: 'Hỗ trợ sửa chữa tận nhà',
  },
]

const WARRANTY_GROUPS = [
  {
    id: 'laptop',
    title: 'Laptop',
    duration: '12 – 24 tháng',
    icon: Laptop,
    route: '/laptop-phu-kien?category=laptop',
    covered: [
      'Lỗi phần cứng nhà sản xuất (mainboard, cổng kết nối, màn hình sọc).',
      'Pin sụt bất thường hoặc sạc đi kèm mất nguồn trong 12 tháng đầu.',
    ],
    excluded: [
      'Rơi vỡ, móp vỏ, gãy bản lề hoặc đổ nước lên bàn phím.',
      'Tự ý tháo máy làm rách tem niêm phong.',
    ],
  },
  {
    id: 'pc-gaming',
    title: 'PC Gaming',
    duration: '24 – 36 tháng',
    icon: MonitorCheck,
    route: '/linh-kien-pc?category=pc-gaming',
    covered: [
      'Bảo hành từng linh kiện bên trong theo đúng thời hạn hãng (36–60 tháng).',
      'Kiểm tra lỗi và cập nhật BIOS miễn phí tại trung tâm.',
    ],
    excluded: [
      'Chập cháy do điện lưới, sét đánh hoặc côn trùng xâm nhập.',
      'Ép xung quá mức gây cháy nổ linh kiện.',
    ],
  },
  {
    id: 'components',
    title: 'CPU / Main / VGA',
    duration: '36 tháng',
    icon: Cpu,
    route: '/linh-kien-pc?category=gpu',
    covered: [
      'Lỗi không xuất hình, lỗi khe PCIe, lỗi pha nguồn VRM hoặc quạt VGA kẹt.',
      'Đổi mới theo quy chuẩn nhà sản xuất khi còn nguyên tem Serial.',
    ],
    excluded: [
      'Cong/gãy chân socket Mainboard hoặc cong chân CPU.',
      'Cháy mạch, trầy xước PCB hoặc mất tem Serial.',
    ],
  },
  {
    id: 'storage',
    title: 'RAM & SSD',
    duration: '36 – 60 tháng',
    icon: HardDrive,
    route: '/linh-kien-pc?category=storage',
    covered: [
      'Lỗi không nhận dung lượng, không bật được XMP/EXPO hoặc bad block sớm.',
      'Đổi mới 1-1 theo quy định hãng (trong giới hạn năm hoặc TBW).',
    ],
    excluded: [
      'Gãy mạch, mẻ góc hoặc cháy chân vàng tiếp xúc.',
      'Không bảo hành dữ liệu lưu trữ bên trong ổ cứng.',
    ],
  },
  {
    id: 'monitor',
    title: 'Màn hình',
    duration: '24 – 36 tháng',
    icon: Monitor,
    route: '/laptop-phu-kien?category=monitor',
    covered: [
      'Mất nguồn, sọc màn hình, loang màu hoặc điểm chết vượt chuẩn hãng.',
      'Lỗi cổng HDMI, DisplayPort và adapter nguồn đi kèm.',
    ],
    excluded: [
      'Nứt vỡ tấm nền hoặc trầy xước bề mặt do va đập.',
      'Lưu ảnh (burn-in) OLED do hiển thị ảnh tĩnh quá lâu.',
    ],
  },
  {
    id: 'gear',
    title: 'Gear & Nguồn',
    duration: '12 – 60 tháng',
    icon: Headphones,
    route: '/laptop-phu-kien?category=peripherals',
    covered: [
      'Nguồn PSU (36–60 tháng) sụt áp; chuột double-click, phím liệt switch gốc.',
      'Đồng hồ & kính thông minh (12 tháng) lỗi cảm biến hoặc kết nối.',
    ],
    excluded: [
      'Hao mòn tự nhiên (mòn feet chuột, mờ keycap, trầy dây đeo).',
      'Vào nước vượt chuẩn IP hoặc cắm sai dây nguồn modular khác hãng.',
    ],
  },
]

const ONSITE_SERVICES = [
  {
    step: '01',
    title: 'Vệ sinh & tra keo tản nhiệt',
    desc: 'Làm sạch bụi quạt, radiator và thay keo tản nhiệt tại nhà trong 60 phút.',
  },
  {
    step: '02',
    title: 'Nâng cấp RAM, SSD & VGA',
    desc: 'Kiểm tra tương thích nguồn, lắp đặt gọn dây và test ổn định tại chỗ.',
  },
  {
    step: '03',
    title: 'Cài đặt & kiểm tra lỗi hệ thống',
    desc: 'Xử lý lỗi khởi động, cập nhật driver và hỗ trợ sao lưu dữ liệu.',
  },
]

const FAQS = [
  {
    q: 'Tra cứu phiếu bảo hành khác gì tra cứu Serial?',
    a: 'Phiếu bảo hành dùng để xem tiến độ máy bạn đang gửi sửa tại trung tâm. Serial/IMEI dùng để kiểm tra hạn bảo hành còn lại của sản phẩm.',
  },
  {
    q: 'Build PC có được bảo hành riêng từng linh kiện không?',
    a: 'Có. Mỗi linh kiện (CPU, Mainboard, VGA, RAM, SSD, Nguồn) đều giữ nguyên thời hạn bảo hành riêng từ 36–60 tháng theo hãng.',
  },
  {
    q: 'Dữ liệu tra cứu trên trang có phải dữ liệu thật không?',
    a: 'Không. Toàn bộ mã tra cứu ví dụ và thông tin liên hệ hiện tại là dữ liệu mẫu minh họa cho giao diện JATech.',
  },
]

export function SupportPage() {
  const { hash } = useLocation()
  const [mode, setMode] = useState<LookupMode>('ticket')
  const [query, setQuery] = useState('BH-2026-8812')
  const [submitted, setSubmitted] = useState('BH-2026-8812')
  const [selectedGroupId, setSelectedGroupId] = useState(WARRANTY_GROUPS[0].id)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.replace('#', ''))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  const switchMode = (nextMode: LookupMode) => {
    setMode(nextMode)
    const defaultCode = nextMode === 'ticket' ? SAMPLE_TICKETS[0].code : SAMPLE_SERIALS[0].serial
    setQuery(defaultCode)
    setSubmitted(defaultCode)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(query.trim())
  }

  const matchedTicket = SAMPLE_TICKETS.find(
    (t) => t.code.toLowerCase() === submitted.toLowerCase() || t.phone === submitted
  )
  const matchedSerial = SAMPLE_SERIALS.find(
    (s) => s.serial.toLowerCase() === submitted.toLowerCase()
  )

  const activeGroup =
    WARRANTY_GROUPS.find((g) => g.id === selectedGroupId) ?? WARRANTY_GROUPS[0]

  return (
    <div className="bg-white text-black">
      {/* 1. Header & Lookup Portal */}
      <section
        id="bao-hanh"
        className="scroll-mt-32 border-b border-jt-slate/20 bg-jt-slate-tint/30 pb-10 pt-8"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
            <Link to="/" className="hover:text-black">
              Trang chủ
            </Link>
            <span className="mx-2">/</span>
            <span className="font-medium text-black">Tra cứu bảo hành</span>
          </nav>

          <div className="mt-6 text-center">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
              Tra cứu &amp; Thông tin Bảo hành
            </h1>
            <p className="mt-2 text-sm text-jt-slate">
              Kiểm tra tiến độ sửa chữa hoặc thời hạn bảo hành sản phẩm JATech.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="mt-6 flex justify-center gap-6 border-b border-jt-slate/25">
            <button
              type="button"
              onClick={() => switchMode('ticket')}
              className={`relative pb-2.5 text-sm font-bold transition-colors ${
                mode === 'ticket' ? 'text-black' : 'text-jt-slate hover:text-black'
              }`}
            >
              Phiếu bảo hành
              {mode === 'ticket' && (
                <span className="absolute inset-x-0 bottom-0 h-[3px] bg-jt-burgundy" />
              )}
            </button>
            <button
              type="button"
              onClick={() => switchMode('serial')}
              className={`relative pb-2.5 text-sm font-bold transition-colors ${
                mode === 'serial' ? 'text-black' : 'text-jt-slate hover:text-black'
              }`}
            >
              Số Serial / IMEI
              {mode === 'serial' && (
                <span className="absolute inset-x-0 bottom-0 h-[3px] bg-jt-burgundy" />
              )}
            </button>
          </div>

          {/* Search Input */}
          <form
            onSubmit={handleSearch}
            className="mx-auto mt-6 flex max-w-xl flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-jt-slate"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === 'ticket'
                    ? 'Nhập mã phiếu (BH-2026-8812) hoặc SĐT...'
                    : 'Nhập số Serial (JT-LAP-2026-01)...'
                }
                className="w-full rounded-full border border-jt-slate/35 bg-white py-2.5 pl-10 pr-4 text-sm text-black placeholder:text-jt-slate/75 focus:border-black focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-jt-burgundy px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-jt-terracotta"
            >
              Tra cứu
            </button>
          </form>

          {/* Sample Chips */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs">
            <span className="text-jt-slate">Thử nhanh:</span>
            {mode === 'ticket'
              ? SAMPLE_TICKETS.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => {
                      setQuery(t.code)
                      setSubmitted(t.code)
                    }}
                    className={`underline-offset-4 ${
                      submitted.toUpperCase() === t.code
                        ? 'font-bold text-jt-burgundy underline'
                        : 'text-black hover:underline'
                    }`}
                  >
                    {t.code}
                  </button>
                ))
              : SAMPLE_SERIALS.map((s) => (
                  <button
                    key={s.serial}
                    type="button"
                    onClick={() => {
                      setQuery(s.serial)
                      setSubmitted(s.serial)
                    }}
                    className={`underline-offset-4 ${
                      submitted.toUpperCase() === s.serial
                        ? 'font-bold text-jt-navy underline'
                        : 'text-black hover:underline'
                    }`}
                  >
                    {s.serial}
                  </button>
                ))}
          </div>

          {/* Concise Result */}
          <div className="mt-7 border-t border-jt-slate/25 pt-6">
            {mode === 'ticket' ? (
              matchedTicket ? (
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-extrabold text-black">
                      {matchedTicket.product}
                    </h2>
                    <span className="text-xs font-bold text-jt-burgundy">
                      {TICKET_STEPS[matchedTicket.step - 1]} • Hẹn trả: {matchedTicket.eta}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {TICKET_STEPS.map((label, idx) => {
                      const done = idx + 1 <= matchedTicket.step
                      return (
                        <div key={label}>
                          <div
                            className={`h-1.5 rounded-full ${
                              done ? 'bg-jt-burgundy' : 'bg-jt-slate/25'
                            }`}
                          />
                          <p
                            className={`mt-1.5 text-xs ${
                              idx + 1 === matchedTicket.step
                                ? 'font-bold text-jt-burgundy'
                                : done
                                  ? 'font-medium text-black'
                                  : 'text-jt-slate'
                            }`}
                          >
                            {label}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                  <p className="mt-3 text-xs text-jt-slate">
                    Mã phiếu: <strong className="text-black">{matchedTicket.code}</strong> · Tiếp
                    nhận: {matchedTicket.received} · {matchedTicket.branch}
                  </p>
                </div>
              ) : (
                <p className="text-center text-sm text-jt-slate">
                  Không tìm thấy phiếu “{submitted}” trong dữ liệu mẫu.
                </p>
              )
            ) : matchedSerial ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-black">
                    {matchedSerial.product}
                  </h2>
                  <p className="mt-1 text-xs text-jt-slate">
                    Serial: <strong className="text-black">{matchedSerial.serial}</strong> · Hạn
                    bảo hành: <strong className="text-jt-burgundy">{matchedSerial.expiry}</strong>{' '}
                    · {matchedSerial.center}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold ${
                    matchedSerial.active ? 'text-emerald-700' : 'text-jt-slate'
                  }`}
                >
                  {matchedSerial.status}
                </span>
              </div>
            ) : (
              <p className="text-center text-sm text-jt-slate">
                Không tìm thấy Serial “{submitted}” trong dữ liệu mẫu.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2. Samsung-style Concise Category Scope */}
      <section className="bg-white py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold text-black">
              Phạm vi bảo hành theo nhóm sản phẩm
            </h2>
            <p className="mt-1 text-sm text-jt-slate">
              Chọn nhóm sản phẩm để xem nhanh thời hạn và điều kiện áp dụng.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Nhóm sản phẩm bảo hành"
            className="mt-7 grid grid-cols-2 border-y border-jt-slate/20 sm:grid-cols-3 lg:grid-cols-6"
          >
            {WARRANTY_GROUPS.map((group) => {
              const Icon = group.icon
              const isSelected = group.id === selectedGroupId
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedGroupId(group.id)}
                  className={`relative flex flex-col items-center px-2 py-4 text-center transition-colors ${
                    isSelected
                      ? 'text-black'
                      : 'text-jt-slate hover:bg-jt-slate-tint/30 hover:text-black'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${isSelected ? 'text-jt-burgundy' : 'text-jt-slate'}`}
                    aria-hidden="true"
                  />
                  <span className="mt-2 font-display text-xs font-bold">{group.title}</span>
                  <span className="mt-0.5 text-[11px] text-jt-slate">{group.duration}</span>
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[3px] ${
                      isSelected ? 'bg-black' : 'bg-transparent'
                    }`}
                  />
                </button>
              )
            })}
          </div>

          <div className="mt-7 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide text-black">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Được bảo hành ({activeGroup.duration})
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-black">
                {activeGroup.covered.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide text-black">
                <ShieldAlert className="h-4 w-4 text-jt-burgundy" aria-hidden="true" />
                Ngoài phạm vi bảo hành
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-jt-slate">
                {activeGroup.excluded.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 flex justify-end border-t border-jt-slate/15 pt-4">
            <Link
              to={activeGroup.route}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-jt-burgundy hover:underline"
            >
              Xem sản phẩm {activeGroup.title}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Onsite Services (#dich-vu) */}
      <section id="dich-vu" className="scroll-mt-32 bg-jt-navy py-10 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/20 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-jt-sand">
                Dịch vụ tận nhà
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold">
                Bảo dưỡng &amp; nâng cấp tận nơi
              </h2>
            </div>
            <Link
              to="/build-pc"
              className="inline-flex items-center gap-1.5 rounded-full bg-jt-burgundy px-4 py-2 text-xs font-bold text-white hover:bg-jt-terracotta"
            >
              Kiểm tra cấu hình Build PC
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {ONSITE_SERVICES.map((item) => (
              <div key={item.step} className="border-t border-white/25 pt-3">
                <span className="text-xs font-bold text-jt-sand">{item.step}</span>
                <h3 className="mt-1 font-display text-sm font-bold text-white">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/80">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Compact FAQ & Contact Strip */}
      <section className="bg-white py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-display text-lg font-extrabold text-black">Câu hỏi thường gặp</h2>
              <div className="mt-3 divide-y divide-jt-slate/20 border-y border-jt-slate/20">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx
                  return (
                    <div key={idx} className="py-3">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-bold text-black"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-jt-slate transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && <p className="mt-1.5 text-xs leading-relaxed text-jt-slate">{item.a}</p>}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <h2 className="font-display text-lg font-extrabold text-black">
                Liên hệ hỗ trợ (Demo)
              </h2>
              <ul className="mt-3 divide-y divide-jt-slate/20 border-y border-jt-slate/20 text-xs">
                <li className="flex items-center gap-2.5 py-3">
                  <Clock className="h-4 w-4 text-jt-burgundy" aria-hidden="true" />
                  <span>Giờ hỗ trợ: 8:00 – 21:00 hằng ngày</span>
                </li>
                <li className="flex items-center gap-2.5 py-3">
                  <Phone className="h-4 w-4 text-jt-burgundy" aria-hidden="true" />
                  <span>Tổng đài (Placeholder): 1900 0000</span>
                </li>
                <li className="flex items-center gap-2.5 py-3">
                  <Mail className="h-4 w-4 text-jt-burgundy" aria-hidden="true" />
                  <span>Email: support@jatech-demo.example</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
