import { useState, type FormEvent } from 'react'
import { readOperations, warrantyStages } from '../data/adminOperations'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  CircleAlert,
  ClipboardCheck,
  FileSearch,
  Info,
  Laptop,
  LifeBuoy,
  Search,
  ShieldCheck,
  Smartphone,
  Wrench,
  XCircle,
} from 'lucide-react'

type LookupMode = 'serial' | 'order'

const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Gửi thông tin',
    description: 'Cung cấp mã sản phẩm, thông tin mua hàng và mô tả tình trạng.',
    icon: FileSearch,
  },
  {
    number: '02',
    title: 'Tiếp nhận',
    description: 'Thông tin được đối chiếu để hướng dẫn bước tiếp theo.',
    icon: ClipboardCheck,
  },
  {
    number: '03',
    title: 'Kiểm tra',
    description: 'Sản phẩm được kiểm tra theo chính sách áp dụng của hãng.',
    icon: Wrench,
  },
  {
    number: '04',
    title: 'Cập nhật kết quả',
    description: 'Khách hàng được thông báo kết quả và hướng xử lý tiếp theo.',
    icon: BadgeCheck,
  },
]

const FAQS = [
  {
    question: 'Thời hạn bảo hành được tính như thế nào?',
    answer:
      'Thời hạn tùy theo sản phẩm và chính sách của hãng hoặc nhà phân phối. Bạn có thể kiểm tra trên trang sản phẩm, chứng từ mua hàng hoặc qua thông tin tra cứu khi hệ thống được kết nối.',
  },
  {
    question: 'Sản phẩm Build PC có một thời hạn bảo hành chung không?',
    answer:
      'Một cấu hình có thể gồm nhiều linh kiện với thời hạn riêng. Hãy tra cứu theo mã linh kiện hoặc thông tin đơn hàng để kiểm tra từng sản phẩm.',
  },
  {
    question: 'Tôi không tìm thấy Serial / IMEI ở đâu?',
    answer:
      'Mã thường được in trên thân sản phẩm, tem sản phẩm hoặc vỏ hộp. Vị trí cụ thể tùy theo loại thiết bị và hãng sản xuất.',
  },
  {
    question: 'Nếu sản phẩm không đủ điều kiện bảo hành thì sao?',
    answer:
      'Kết quả kiểm tra cần nêu rõ lý do và hướng xử lý. Nếu có phương án sửa chữa tính phí, chi phí cần được thông báo trước để khách hàng xác nhận.',
  },
  {
    question: 'Thời gian xử lý bảo hành mất bao lâu?',
    answer:
      'Thời gian phụ thuộc vào loại sản phẩm, tình trạng lỗi và quy trình của hãng hoặc trung tâm tiếp nhận. Thời gian dự kiến nên được cập nhật sau khi sản phẩm được kiểm tra.',
  },
]

export function WarrantyPage() {
  const [mode, setMode] = useState<LookupMode>('serial')
  const [serial, setSerial] = useState('')
  const [phone, setPhone] = useState('')
  const [orderCode, setOrderCode] = useState('')
  const [feedback, setFeedback] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = serial.trim().toUpperCase()
    const order = orderCode.trim().toUpperCase()
    const contact = phone.trim().replace(/[\s.-]/g, '')
    const ticket = readOperations().tickets.find((entry) => mode === 'serial'
      ? Boolean(code) && (entry.serial.toUpperCase() === code || entry.id === code)
      : Boolean(order && contact) && entry.orderId.toUpperCase() === order && entry.phone === contact)
    if (!ticket) {
      setFeedback('Không tìm thấy phiếu demo trên trình duyệt này. Hãy kiểm tra thông tin tra cứu.')
      return
    }
    const stage = warrantyStages[ticket.timeline.at(-1)?.stage ?? 0]
    setFeedback(`${ticket.id} · ${ticket.device} · ${stage}${ticket.due ? ` · Hẹn trả ${ticket.due.split('-').reverse().join('/')}` : ''}`)
  }

  const switchMode = (nextMode: LookupMode) => {
    setMode(nextMode)
    setFeedback('')
  }

  return (
    <div className="min-h-screen bg-jt-sand-tint text-black">
      <section className="relative isolate overflow-hidden bg-jt-navy text-jt-sand">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-40 h-[440px] w-[440px] rounded-full border border-jt-sand/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-28 h-[330px] w-[330px] rounded-full border border-jt-sand/10"
        />
        <div className="relative mx-auto max-w-7xl px-5 pb-12 pt-7 sm:px-8 sm:pb-16 lg:px-12 lg:pb-20">
          <nav aria-label="Đường dẫn" className="text-sm text-jt-sand/75">
            <Link to="/" className="transition-colors hover:text-jt-sand">
              Trang chủ
            </Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-jt-sand">Bảo hành</span>
          </nav>

          <div className="mt-12 grid items-end gap-8 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="max-w-3xl">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-jt-sand/80">
                <span className="h-2 w-2 rounded-full bg-jt-terracotta" />
                Trung tâm hỗ trợ JATech
              </p>
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
                Bảo hành rõ ràng.
                <br />
                An tâm sử dụng.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-jt-sand/85 sm:text-lg">
                Tra cứu thông tin sản phẩm, tìm hiểu điều kiện tiếp nhận và theo dõi các bước hỗ trợ bảo hành.
              </p>
              <a
                href="#tra-cuu"
                className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-jt-burgundy px-6 py-3 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-jt-sand"
              >
                Tra cứu bảo hành
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="hidden justify-self-end lg:block" aria-hidden="true">
              <div className="relative flex h-56 w-64 items-center justify-center rounded-[2rem] border border-jt-sand/20 bg-jt-sand/5">
                <div className="absolute inset-5 rounded-[1.5rem] border border-jt-sand/10" />
                <ShieldCheck className="h-24 w-24 stroke-[1.2] text-jt-sand" />
                <span className="absolute bottom-5 right-5 h-3 w-3 rounded-full bg-jt-terracotta ring-4 ring-jt-terracotta/20" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <section id="tra-cuu" className="scroll-mt-28 py-10 sm:py-14">
          <div className="grid overflow-hidden rounded-[1.75rem] border border-jt-slate/20 bg-white shadow-[0_18px_50px_rgba(43,82,120,0.09)] lg:grid-cols-[0.8fr_1.2fr]">
            <div className="bg-jt-sand px-6 py-7 sm:px-9 sm:py-9">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-navy">Tra cứu bảo hành</p>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Bắt đầu bằng mã sản phẩm
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-black/75">
                Chọn cách tra cứu phù hợp. Với cấu hình Build PC, mỗi linh kiện có thể có thông tin bảo hành riêng.
              </p>
              <div className="mt-7 flex items-start gap-3 border-t border-jt-navy/15 pt-5 text-sm leading-6 text-jt-navy">
                <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p>Thời hạn và điều kiện áp dụng tùy sản phẩm, hãng và nhà phân phối.</p>
              </div>
            </div>

            <div className="p-5 sm:p-8 lg:p-9">
              <div role="tablist" aria-label="Cách tra cứu bảo hành" className="grid grid-cols-2 rounded-xl bg-jt-slate/10 p-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'serial'}
                  onClick={() => switchMode('serial')}
                  className={`min-h-11 rounded-lg px-3 py-2 text-sm font-bold transition-colors ${mode === 'serial' ? 'bg-jt-navy text-jt-sand shadow-sm' : 'text-jt-slate hover:text-black'}`}
                >
                  Serial / IMEI
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'order'}
                  onClick={() => switchMode('order')}
                  className={`min-h-11 rounded-lg px-3 py-2 text-sm font-bold transition-colors ${mode === 'order' ? 'bg-jt-navy text-jt-sand shadow-sm' : 'text-jt-slate hover:text-black'}`}
                >
                  Thông tin đơn hàng
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === 'serial' ? (
                  <label htmlFor="warranty-serial" className="block text-sm font-bold">
                    Mã Serial / IMEI
                    <span className="mt-2 block text-xs font-normal text-jt-slate">Mã thường được in trên sản phẩm hoặc vỏ hộp.</span>
                    <div className="relative mt-2">
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-jt-slate" aria-hidden="true" />
                      <input
                        id="warranty-serial"
                        value={serial}
                        onChange={(event) => setSerial(event.target.value)}
                        autoComplete="off"
                        placeholder="Nhập Serial hoặc IMEI"
                        className="min-h-12 w-full rounded-xl border border-jt-slate/30 bg-white pl-12 pr-4 text-sm text-black placeholder:text-jt-slate/75 outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15"
                      />
                    </div>
                  </label>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label htmlFor="warranty-phone" className="block text-sm font-bold">
                      Số điện thoại mua hàng
                      <input
                        id="warranty-phone"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="Nhập số điện thoại"
                        className="mt-2 min-h-12 w-full rounded-xl border border-jt-slate/30 bg-white px-4 text-sm font-normal text-black placeholder:text-jt-slate/75 outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15"
                      />
                    </label>
                    <label htmlFor="warranty-order" className="block text-sm font-bold">
                      Mã đơn hàng
                      <input
                        id="warranty-order"
                        value={orderCode}
                        onChange={(event) => setOrderCode(event.target.value)}
                        autoComplete="off"
                        placeholder="Nhập mã đơn hàng"
                        className="mt-2 min-h-12 w-full rounded-xl border border-jt-slate/30 bg-white px-4 text-sm font-normal text-black placeholder:text-jt-slate/75 outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15"
                      />
                    </label>
                  </div>
                )}
                <button
                  type="submit"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-jt-burgundy px-5 py-3 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-jt-navy sm:w-auto"
                >
                  Tra cứu bảo hành
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {feedback ? (
                <p role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-jt-terracotta/30 bg-jt-terracotta/10 p-3 text-sm leading-5 text-black">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-jt-terracotta" aria-hidden="true" />
                  {feedback}
                </p>
              ) : (
                <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-jt-slate">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  Tra cứu phiếu demo đã tạo từ admin trên cùng trình duyệt.
                </p>
              )}
            </div>
          </div>
        </section>

        <section aria-labelledby="warranty-basics" className="pb-12 sm:pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-jt-slate/25 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Điều cần biết</p>
              <h2 id="warranty-basics" className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Thông tin bảo hành sản phẩm
              </h2>
            </div>
            <p className="max-w-lg text-sm leading-6 text-jt-slate">
              Hãy kiểm tra chứng từ mua hàng và chính sách đi kèm sản phẩm để biết chính xác quyền lợi áp dụng.
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-jt-slate/20 bg-white p-5 sm:p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-jt-navy-pastel text-jt-navy">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">Thời hạn theo sản phẩm</h3>
              <p className="mt-2 text-sm leading-6 text-jt-slate">
                Thời hạn được xác định theo thông tin sản phẩm, chứng từ mua hàng và chính sách của hãng hoặc nhà phân phối.
              </p>
            </article>
            <article className="rounded-2xl border border-jt-slate/20 bg-white p-5 sm:p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-jt-burgundy-pastel text-jt-burgundy">
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">Giữ mã nhận diện</h3>
              <p className="mt-2 text-sm leading-6 text-jt-slate">
                Giữ mã Serial/IMEI rõ ràng và cung cấp thông tin mua hàng để hỗ trợ việc đối chiếu sản phẩm.
              </p>
            </article>
            <article className="rounded-2xl border border-jt-slate/20 bg-white p-5 sm:p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-jt-sand-soft text-jt-navy">
                <Laptop className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">Build PC theo từng linh kiện</h3>
              <p className="mt-2 text-sm leading-6 text-jt-slate">
                Cấu hình gồm nhiều linh kiện; thông tin và thời hạn bảo hành có thể khác nhau giữa từng món.
              </p>
            </article>
          </div>
        </section>

        <section aria-labelledby="warranty-conditions" className="pb-12 sm:pb-16">
          <div className="rounded-[1.75rem] bg-jt-sand px-5 py-7 sm:px-8 sm:py-9 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Trước khi gửi yêu cầu</p>
              <h2 id="warranty-conditions" className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Kiểm tra điều kiện tiếp nhận
              </h2>
              <p className="mt-3 text-sm leading-6 text-black/75">
                Điều kiện cụ thể được áp dụng theo từng sản phẩm và chính sách của hãng. Các điểm dưới đây giúp bạn chuẩn bị thông tin trước khi liên hệ.
              </p>
            </div>

            <div className="mt-7 grid gap-6 lg:grid-cols-2 lg:gap-10">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-bold">
                  <Check className="h-5 w-5 text-jt-navy" aria-hidden="true" />
                  Nên chuẩn bị
                </h3>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-black/80">
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />Mã Serial/IMEI và thông tin đơn hàng hoặc chứng từ mua hàng.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />Mô tả lỗi, thời điểm phát sinh và hình ảnh nếu có thể cung cấp.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />Phụ kiện hoặc giấy tờ đi kèm nếu chính sách sản phẩm yêu cầu.</li>
                </ul>
              </div>
              <div className="border-t border-jt-navy/15 pt-6 lg:border-l lg:border-t-0 lg:pl-9 lg:pt-0">
                <h3 className="flex items-center gap-2 font-display text-base font-bold">
                  <XCircle className="h-5 w-5 text-jt-burgundy" aria-hidden="true" />
                  Có thể ngoài phạm vi bảo hành
                </h3>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-black/80">
                  <li className="flex gap-3"><CircleAlert className="mt-1 h-4 w-4 shrink-0 text-jt-burgundy" aria-hidden="true" />Sản phẩm hết thời hạn hoặc không đáp ứng điều kiện của hãng.</li>
                  <li className="flex gap-3"><CircleAlert className="mt-1 h-4 w-4 shrink-0 text-jt-burgundy" aria-hidden="true" />Mã nhận diện không còn, không đọc được hoặc không khớp sản phẩm.</li>
                  <li className="flex gap-3"><CircleAlert className="mt-1 h-4 w-4 shrink-0 text-jt-burgundy" aria-hidden="true" />Hư hỏng do tác động bên ngoài, sử dụng sai hướng dẫn hoặc can thiệp trái điều kiện bảo hành.</li>
                </ul>
              </div>
            </div>
            <p className="mt-6 border-t border-jt-navy/15 pt-4 text-xs leading-5 text-jt-slate">
              Việc tiếp nhận để kiểm tra chưa đồng nghĩa với xác nhận đủ điều kiện bảo hành. Kết luận được đưa ra sau khi đối chiếu chính sách và tình trạng sản phẩm.
            </p>
          </div>
        </section>

        <section id="quy-trinh" aria-labelledby="warranty-process" className="scroll-mt-28 pb-12 sm:pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Từng bước rõ ràng</p>
              <h2 id="warranty-process" className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Quy trình bảo hành
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-jt-slate">Thời gian dự kiến sẽ phụ thuộc vào sản phẩm và kết quả kiểm tra.</p>
          </div>

          <ol className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((step, index) => {
              const Icon = step.icon
              return (
                <li key={step.number} className="relative rounded-2xl border border-jt-slate/20 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold tracking-widest text-jt-terracotta">{step.number}</span>
                    <Icon className="h-5 w-5 text-jt-navy" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-base font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-jt-slate">{step.description}</p>
                  {index < PROCESS_STEPS.length - 1 && (
                    <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 rounded-full bg-jt-sand p-0.5 text-jt-navy lg:block" aria-hidden="true" />
                  )}
                </li>
              )
            })}
          </ol>
        </section>

        <section aria-labelledby="before-sending" className="pb-12 sm:pb-16">
          <div className="grid gap-6 rounded-[1.75rem] border border-jt-slate/20 bg-white p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-jt-terracotta-pastel text-jt-terracotta">
              <CircleAlert className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h2 id="before-sending" className="font-display text-xl font-extrabold">Trước khi gửi thiết bị</h2>
              <p className="mt-2 text-sm leading-6 text-jt-slate">
                Hãy sao lưu dữ liệu quan trọng, ghi lại mã Serial/IMEI và tình trạng bên ngoài. Dữ liệu lưu trong thiết bị không nên được xem là một phần của phạm vi bảo hành. Không gửi mật khẩu tài khoản cá nhân cùng sản phẩm.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="warranty-faq" className="pb-16 sm:pb-20">
          <div className="grid gap-8 lg:grid-cols-[0.65fr_1.35fr] lg:gap-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Cần thêm thông tin?</p>
              <h2 id="warranty-faq" className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Câu hỏi thường gặp</h2>
              <p className="mt-3 text-sm leading-6 text-jt-slate">Một số câu trả lời nhanh về thời hạn, mã sản phẩm và quá trình tiếp nhận.</p>
              <Link to="/ho-tro" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-jt-navy px-5 py-2.5 text-sm font-bold text-jt-navy transition-colors hover:bg-jt-navy hover:text-jt-sand">
                <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                Mở trung tâm hỗ trợ
              </Link>
            </div>
            <div className="divide-y divide-jt-slate/20 border-y border-jt-slate/20">
              {FAQS.map((item) => (
                <details key={item.question} className="group py-4">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-bold sm:text-base [&::-webkit-details-marker]:hidden">
                    <span>{item.question}</span>
                    <ChevronDown className="h-5 w-5 shrink-0 text-jt-navy transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="max-w-3xl pr-7 pt-2 text-sm leading-6 text-jt-slate">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
