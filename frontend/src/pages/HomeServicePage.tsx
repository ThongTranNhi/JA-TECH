import { useState, type FormEvent } from 'react'
import { operationId, saveOperations, type Appointment } from '../data/adminOperations'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Cable,
  Check,
  ChevronRight,
  CircleHelp,
  Cpu,
  MapPin,
  Sparkles,
  Wrench,
} from 'lucide-react'

const SERVICE_OPTIONS = [
  {
    id: 'kiem-tra',
    number: '01',
    title: 'Kiểm tra & xử lý sự cố',
    description: 'Mô tả tình trạng để được hướng dẫn bước kiểm tra phù hợp cho thiết bị.',
    detail: 'PC · Laptop · Thiết bị ngoại vi',
    icon: Wrench,
  },
  {
    id: 'bao-duong',
    number: '02',
    title: 'Vệ sinh & bảo dưỡng',
    description: 'Tìm hiểu hạng mục chăm sóc thiết bị và các lưu ý trước khi kỹ thuật thao tác.',
    detail: 'PC · Laptop',
    icon: Sparkles,
  },
  {
    id: 'lap-dat',
    number: '03',
    title: 'Lắp đặt & nâng cấp',
    description: 'Trao đổi khả năng tương thích, linh kiện cần lắp và khu vực hỗ trợ.',
    detail: 'RAM · SSD · VGA · Phụ kiện',
    icon: Cpu,
  },
  {
    id: 'thiet-lap',
    number: '04',
    title: 'Thiết lập góc công nghệ',
    description: 'Hỗ trợ kết nối màn hình, thiết bị ngoại vi và sắp xếp setup làm việc.',
    detail: 'Màn hình · Thiết bị ngoại vi',
    icon: Cable,
  },
]

const FAQS = [
  {
    q: 'Gửi yêu cầu có đồng nghĩa với việc đã đặt lịch thành công không?',
    a: 'Chưa. Sau khi bạn gửi thông tin, JATech sẽ liên hệ xác nhận lại tình trạng thiết bị, khu vực hỗ trợ, khung giờ hẹn và báo giá trọn gói trước khi cử kỹ thuật viên.',
  },
  {
    q: 'Những trường hợp nào được miễn phí dịch vụ tận nhà trong 30 ngày đầu?',
    a: 'PC hoặc Laptop mua tại JATech trong vòng 30 ngày kể từ ngày nhận máy (dữ liệu mẫu) sẽ được miễn phí công kiểm tra và phí di chuyển khi phát sinh lỗi kỹ thuật hoặc cần hỗ trợ ban đầu.',
  },
  {
    q: 'Dịch vụ tận nhà hỗ trợ những thiết bị và hạng mục nào?',
    a: 'JATech hỗ trợ tại nhà cho PC để bàn, Laptop, màn hình và thiết bị ngoại vi với các hạng mục: kiểm tra xử lý sự cố, vệ sinh & tra keo tản nhiệt, lắp đặt nâng cấp RAM/SSD/VGA và thiết lập góc làm việc.',
  },
  {
    q: 'Chi phí dịch vụ tận nhà được tính như thế nào?',
    a: 'Chi phí = Phí di chuyển + Phí kỹ thuật + Linh kiện thay thế (nếu có). Theo bảng tham khảo mẫu, phí di chuyển là 10.000đ/km (tối thiểu 40.000đ, tối đa 500.000đ) và mọi khoản phí đều được báo rõ trước khi thực hiện.',
  },
  {
    q: 'Khu vực cách trung tâm trên 50 km có được hỗ trợ không?',
    a: 'Hiện dịch vụ kỹ thuật viên đến tận nơi áp dụng trong bán kính dưới 50 km. Nếu ở khu vực xa hơn, bạn có thể đóng gói chống sốc và gửi máy về trung tâm bảo hành JATech để được kiểm tra miễn phí.',
  },
  {
    q: 'Nếu lắp đặt hoặc nâng cấp linh kiện tại nhà thì chế độ bảo hành ra sao?',
    a: 'Linh kiện mới lắp đặt vẫn được hưởng nguyên thời hạn bảo hành chính hãng (36–60 tháng tùy linh kiện) và lưu thông tin theo số Serial tại trang Tra cứu bảo hành của JATech.',
  },
  {
    q: 'Tôi cần chuẩn bị gì trước khi kỹ thuật viên đến?',
    a: 'Bạn nên sao lưu dữ liệu quan trọng, chuẩn bị khu vực thao tác có ổ cắm điện cùng dây nguồn/phụ kiện đi kèm, và tuyệt đối không ghi mật khẩu tài khoản cá nhân vào biểu mẫu.',
  },
]

export function HomeServicePage() {
  const [selectedService, setSelectedService] = useState('')
  const [notice, setNotice] = useState('')

  const submitRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const get = (key: string) => String(form.get(key) ?? '').trim()
    const name = get('name')
    const phone = get('phone')
    const device = get('device')
    const location = get('location')
    const description = get('description')
    const category = SERVICE_OPTIONS.find(({ id }) => id === get('category'))?.title
    if (!name || !phone || !device || !location || !description || !category) {
      setNotice('Vui lòng điền đủ thông tin yêu cầu.')
      return
    }
    const entry: Appointment = { id: operationId('DV'), name, phone, device, category, location, description, date: '', status: 0 }
    try {
      saveOperations((current) => ({ ...current, appointments: [entry, ...current.appointments] }))
      event.currentTarget.reset()
      setSelectedService('')
      setNotice(`Đã lưu yêu cầu demo ${entry.id} trên trình duyệt này. Lịch đang chờ xác nhận trong admin.`)
    } catch {
      setNotice('Không lưu được yêu cầu demo trên trình duyệt này.')
    }
  }

  return (
    <div className="min-h-screen bg-jt-sand-tint text-black">
      <section className="border-b border-jt-slate/15 bg-jt-sand-tint text-jt-navy">
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-8 sm:pb-16 lg:px-12 lg:pb-20">
          <nav aria-label="Đường dẫn" className="text-sm text-jt-slate">
            <Link to="/" className="transition-colors hover:text-jt-burgundy">Trang chủ</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="font-semibold text-jt-navy">Dịch vụ tận nhà</span>
          </nav>

          <div className="mt-8 grid items-center gap-9 lg:mt-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
            <div className="max-w-2xl py-2 sm:py-6">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-jt-burgundy">
                <span className="h-2 w-2 rounded-full bg-jt-terracotta" />
                JATech · Hỗ trợ kỹ thuật tại nhà
              </p>
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.04] tracking-[-0.045em] sm:text-5xl lg:text-[3.4rem] xl:text-6xl">
                Sửa PC tại nhà,
                <br className="hidden sm:block" />
                rõ việc trước khi làm.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-jt-slate sm:text-lg sm:leading-8">
                Mô tả thiết bị và nhu cầu hỗ trợ. JATech sẽ trao đổi phạm vi, lịch hẹn và chi phí trước khi thực hiện.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a href="#gui-yeu-cau" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-jt-burgundy px-6 py-3 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy focus-visible:ring-offset-2">
                  Gửi yêu cầu dịch vụ
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a href="#hang-muc" className="inline-flex min-h-12 items-center justify-center rounded-full border border-jt-navy/30 px-6 py-3 text-sm font-bold text-jt-navy transition-colors hover:border-jt-navy hover:bg-jt-burgundy hover:text-jt-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-navy focus-visible:ring-offset-2">
                  Xem hạng mục hỗ trợ
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-jt-slate/20 pt-5 text-xs font-semibold text-jt-slate sm:text-sm">
                <span>PC &amp; linh kiện</span>
                <span>Laptop</span>
                <span>Báo chi phí trước</span>
              </div>
            </div>

            <figure className="relative mx-auto w-full max-w-[620px] overflow-hidden rounded-[1.75rem] border border-jt-slate/20 bg-white p-2 shadow-lg lg:justify-self-end">
              <img
                src="/images/services/home-service-collage.webp"
                alt="Kỹ thuật viên người Việt sửa PC tại nhà, kèm hình cận cảnh linh kiện và dụng cụ"
                className="aspect-[1.16/1] w-full rounded-[1.25rem] bg-[#132238] object-cover object-center sm:aspect-[1.3/1]"
              />
              <figcaption className="relative mt-3 flex items-center justify-between gap-4 px-1 text-xs font-semibold text-jt-slate sm:text-sm">
                <span>Hỗ trợ PC tại nhà</span>
                <span className="uppercase tracking-[0.14em] text-jt-burgundy">JATech service</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <main>
        <section id="hang-muc" className="scroll-mt-28 mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-jt-slate/25 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Hạng mục tham khảo</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Bạn cần hỗ trợ việc gì?</h2>
            </div>
            <p className="max-w-lg text-sm leading-6 text-jt-slate">Chọn một nhu cầu để đưa vào yêu cầu. Phạm vi hỗ trợ cụ thể sẽ được xác nhận theo thiết bị và địa điểm.</p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {SERVICE_OPTIONS.map((service) => {
              const Icon = service.icon
              const isSelected = selectedService === service.id
              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedService(isSelected ? '' : service.id)
                    setNotice('')
                  }}
                  className={`group flex min-h-[250px] flex-col rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-navy focus-visible:ring-offset-2 sm:p-6 ${isSelected ? 'border-jt-burgundy bg-jt-burgundy text-jt-sand shadow-md' : 'border-jt-slate/20 bg-white hover:border-jt-navy/50'}`}
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${isSelected ? 'bg-jt-sand/15 text-jt-sand' : 'bg-jt-navy-pastel text-jt-navy'}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className={`mt-5 text-[11px] font-bold tracking-[0.18em] ${isSelected ? 'text-jt-sand/75' : 'text-jt-terracotta'}`}>{service.number}</span>
                  <span className="mt-1 font-display text-lg font-bold leading-snug">{service.title}</span>
                  <span className={`mt-2 text-sm leading-6 ${isSelected ? 'text-jt-sand/85' : 'text-jt-slate'}`}>{service.description}</span>
                  <span className={`mt-auto flex items-center justify-between gap-2 pt-5 text-xs font-semibold ${isSelected ? 'text-jt-sand' : 'text-jt-navy'}`}>
                    {service.detail}
                    {isSelected ? <Check className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Chính sách ưu tiên & phạm vi hỗ trợ (Bảng tiêu chuẩn, không dùng thẻ) */}
        <section id="chinh-sach-ho-tro" className="scroll-mt-28 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-black pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-burgundy">
                  Cam kết dịch vụ JATech
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
                  Chính sách ưu tiên &amp; phạm vi hỗ trợ tại nhà
                </h2>
              </div>
              <Link
                to="/ho-tro#bao-hanh"
                className="inline-flex items-center gap-2 text-sm font-bold text-jt-navy hover:text-jt-burgundy"
              >
                Kiểm tra thời hạn bảo hành máy
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  group: 'Trong 30 ngày đầu',
                  highlight: 'Miễn phí công kiểm tra & di chuyển',
                  detail: 'Áp dụng cho PC / Laptop mua tại JATech kể từ ngày bàn giao (dữ liệu mẫu).',
                  to: '#gui-yeu-cau',
                  isAnchor: true,
                  cta: 'Đặt lịch hỗ trợ',
                  accent: 'text-jt-burgundy',
                },
                {
                  group: 'Ưu tiên tiếp nhận',
                  highlight: 'Xử lý lịch hẹn trong 24 giờ',
                  detail: 'Ưu tiên sắp xếp kỹ thuật viên sớm cho máy nhận trong 7 ngày hoặc khách hàng thân thiết.',
                  to: '/ho-tro#bao-hanh',
                  isAnchor: false,
                  cta: 'Tra cứu mã phiếu',
                  accent: 'text-jt-burgundy',
                },
                {
                  group: 'Sau 30 ngày sử dụng',
                  highlight: 'Báo phí minh bạch trước khi làm',
                  detail: 'Chi phí xác nhận trước theo quãng đường và hạng mục vệ sinh, cài đặt hoặc nâng cấp.',
                  to: '/build-pc',
                  isAnchor: false,
                  cta: 'Xem linh kiện nâng cấp',
                  accent: 'text-jt-navy',
                },
                {
                  group: 'Phạm vi phục vụ',
                  highlight: 'Hỗ trợ tận nhà bán kính dưới 50 km',
                  detail: 'Khu vực xa hơn 50 km tiếp nhận gửi máy về trung tâm JATech để kiểm tra.',
                  to: '/ho-tro',
                  isAnchor: false,
                  cta: 'Xem điểm tiếp nhận',
                  accent: 'text-black',
                },
              ].map((row) => (
                <div
                  key={row.group}
                  className="flex min-h-[260px] flex-col rounded-2xl border border-jt-slate/20 bg-jt-sand-tint p-5 sm:p-6"
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-jt-slate">
                    {row.group}
                  </span>
                  <h3 className={`mt-3 font-display text-lg font-extrabold leading-snug ${row.accent}`}>
                    {row.highlight}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-jt-slate">{row.detail}</p>
                  {row.isAnchor ? (
                    <a
                      href={row.to}
                      className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-bold text-jt-navy hover:text-jt-burgundy"
                    >
                      {row.cta}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={row.to}
                      className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-bold text-jt-navy hover:text-jt-burgundy"
                    >
                      {row.cta}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Minh bạch chi phí tham khảo (Bố cục phẳng kiểu bảng kê) */}
        <section className="border-y border-jt-slate/20 bg-jt-slate-tint/35">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-burgundy">
                  Minh bạch chi phí tham khảo
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
                  Chi phí = Phí di chuyển + Phí kỹ thuật + Linh kiện (nếu có)
                </h2>
                <p className="mt-3 text-sm leading-6 text-jt-slate">
                  JATech luôn báo giá trọn gói dựa trên khoảng cách từ trung tâm gần nhất và hạng
                  mục bạn yêu cầu trước khi kỹ thuật viên khởi hành.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href="#gui-yeu-cau"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-jt-burgundy px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-jt-terracotta"
                  >
                    Gửi yêu cầu báo giá
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <Link
                    to="/build-pc"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-jt-navy px-6 py-2.5 text-sm font-bold text-jt-navy transition-colors hover:bg-jt-burgundy hover:text-white"
                  >
                    Chọn linh kiện nâng cấp
                  </Link>
                </div>
              </div>

              <div className="border-t-2 border-black bg-white">
                <div className="divide-y divide-jt-slate/20">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-jt-navy">
                        1. Phí di chuyển (mẫu)
                      </p>
                      <p className="mt-0.5 text-xs text-jt-slate">
                        Tối thiểu 40.000đ · Tối đa 500.000đ (bán kính dưới 50 km)
                      </p>
                    </div>
                    <span className="font-display text-lg font-extrabold text-black tabular-nums">
                      10.000đ / km
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-jt-navy">
                        2. Phí kỹ thuật &amp; vật tư
                      </p>
                      <p className="mt-0.5 text-xs text-jt-slate">
                        Xác nhận rõ công vệ sinh, cài đặt hoặc giá linh kiện thay thế trước khi làm
                      </p>
                    </div>
                    <span className="font-display text-base font-extrabold text-black">
                      Theo hạng mục
                    </span>
                  </div>

                  <div className="bg-jt-navy px-5 py-5 text-white">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-jt-sand">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        Ví dụ tính thử (Dữ liệu mẫu)
                      </span>
                      <span className="font-display text-xl font-extrabold text-jt-sand tabular-nums">
                        Tổng: 190.000đ
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-white/85">
                      9 km di chuyển (90.000đ) + Cài đặt hệ điều hành &amp; kiểm tra máy (100.000đ) +
                      Phát sinh vật tư (0đ).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="gui-yeu-cau" className="scroll-mt-28 bg-jt-navy text-jt-sand">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14 lg:px-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Bắt đầu từ đây</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Gửi yêu cầu dịch vụ</h2>
              <p className="mt-4 text-sm leading-6 text-jt-sand/80">Chia sẻ nhu cầu để đội ngũ có đủ thông tin trao đổi về phạm vi và lịch hỗ trợ.</p>
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-jt-sand/20 bg-jt-sand/10 p-4 text-sm leading-6 text-jt-sand">
                <CircleHelp className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p>Biểu mẫu lưu yêu cầu mẫu trên trình duyệt này để xem trong admin. Hãy dùng thông tin liên hệ mẫu.</p>
              </div>
            </div>

            <form onSubmit={submitRequest} className="rounded-[1.5rem] border border-jt-slate/20 bg-white p-5 text-black shadow-xl sm:p-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold" htmlFor="service-name">
                  Họ tên
                  <input id="service-name" name="name" required autoComplete="name" className="mt-2 min-h-12 w-full rounded-xl border border-jt-slate/30 px-4 text-sm font-normal outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15" placeholder="Tên người liên hệ" />
                </label>
                <label className="block text-sm font-bold" htmlFor="service-phone">
                  Số điện thoại
                  <input id="service-phone" name="phone" required autoComplete="tel" inputMode="tel" className="mt-2 min-h-12 w-full rounded-xl border border-jt-slate/30 px-4 text-sm font-normal outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15" placeholder="Số điện thoại liên hệ" />
                </label>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold" htmlFor="service-device">
                  Thiết bị
                  <select id="service-device" name="device" defaultValue="" required className="mt-2 min-h-12 w-full rounded-xl border border-jt-slate/30 bg-white px-4 text-sm font-normal outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15">
                    <option value="" disabled>Chọn loại thiết bị</option>
                    <option>PC / Máy tính để bàn</option>
                    <option>Laptop</option>
                    <option>Màn hình / Thiết bị ngoại vi</option>
                    <option>Khác</option>
                  </select>
                </label>
                <label className="block text-sm font-bold" htmlFor="service-category">
                  Hạng mục cần hỗ trợ
                  <select id="service-category" name="category" value={selectedService} onChange={(event) => setSelectedService(event.target.value)} required className="mt-2 min-h-12 w-full rounded-xl border border-jt-slate/30 bg-white px-4 text-sm font-normal outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15">
                    <option value="" disabled>Chọn hạng mục</option>
                    {SERVICE_OPTIONS.map((service) => <option key={service.id} value={service.id}>{service.title}</option>)}
                  </select>
                </label>
              </div>
              <label className="mt-4 block text-sm font-bold" htmlFor="service-location">
                Khu vực cần hỗ trợ
                <input id="service-location" name="location" required className="mt-2 min-h-12 w-full rounded-xl border border-jt-slate/30 px-4 text-sm font-normal outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15" placeholder="Quận / huyện, tỉnh / thành phố" />
              </label>
              <label className="mt-4 block text-sm font-bold" htmlFor="service-description">
                Mô tả tình trạng hoặc công việc
                <textarea id="service-description" name="description" rows={4} required className="mt-2 w-full resize-y rounded-xl border border-jt-slate/30 px-4 py-3 text-sm font-normal outline-none transition focus:border-jt-navy focus:ring-2 focus:ring-jt-navy/15" placeholder="Ví dụ: máy không lên nguồn, cần nâng cấp SSD… Không nhập mật khẩu cá nhân." />
              </label>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-sm text-xs leading-5 text-jt-slate">Không gửi mật khẩu hoặc dữ liệu riêng tư trong phần mô tả.</p>
                <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-jt-burgundy px-6 py-3 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta">
                  Gửi yêu cầu
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {notice && <p role="status" className="mt-4 rounded-xl border border-jt-terracotta/30 bg-jt-terracotta/10 p-3 text-sm leading-5 text-black">{notice}</p>}
            </form>
          </div>
        </section>

        <section aria-labelledby="service-faq" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-14">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Thông tin rõ ràng</p>
              <h2 id="service-faq" className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Câu hỏi thường gặp</h2>
              <p className="mt-3 text-sm leading-6 text-jt-slate">Xem trước cách yêu cầu dịch vụ hoạt động và các điều cần chuẩn bị.</p>
            </div>
            <div className="divide-y divide-jt-slate/20 border-y border-jt-slate/20">
              {FAQS.map((faq) => (
                <details key={faq.q} className="group py-4">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-bold sm:text-base [&::-webkit-details-marker]:hidden">
                    <span>{faq.q}</span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-jt-navy transition-transform group-open:rotate-90" aria-hidden="true" />
                  </summary>
                  <p className="max-w-3xl pr-7 pt-2 text-sm leading-6 text-jt-slate">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
