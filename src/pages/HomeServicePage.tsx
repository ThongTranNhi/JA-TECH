import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Cable,
  Check,
  ChevronRight,
  CircleHelp,
  Cpu,
  MapPin,
  ShieldCheck,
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

const STEPS = [
  { number: '01', title: 'Chọn hạng mục', text: 'Chia sẻ thiết bị và công việc bạn cần hỗ trợ.' },
  { number: '02', title: 'Gửi thông tin', text: 'Mô tả lỗi, địa điểm và khung giờ mong muốn.' },
  { number: '03', title: 'JATech xác nhận', text: 'Phạm vi, lịch và chi phí cần được xác nhận trước.' },
  { number: '04', title: 'Thực hiện dịch vụ', text: 'Kỹ thuật viên xử lý theo nội dung đã thống nhất.' },
]

const FAQS = [
  {
    q: 'Gửi yêu cầu có đồng nghĩa với việc đã đặt lịch thành công không?',
    a: 'Chưa. Lịch chỉ được xác nhận sau khi thông tin, khu vực, hạng mục và chi phí được trao đổi với JATech.',
  },
  {
    q: 'Dịch vụ tận nhà hỗ trợ thiết bị nào?',
    a: 'Các hạng mục trên trang là nhóm dịch vụ tham khảo cho PC, laptop và thiết bị ngoại vi. Khả năng hỗ trợ cụ thể cần được xác nhận theo thiết bị và địa điểm.',
  },
  {
    q: 'Chi phí được tính như thế nào?',
    a: 'Chi phí có thể phụ thuộc vào hạng mục, vật tư cần dùng và địa điểm. Hãy yêu cầu xác nhận chi phí trước khi đồng ý thực hiện.',
  },
  {
    q: 'Tôi cần chuẩn bị gì trước khi kỹ thuật viên đến?',
    a: 'Bạn nên sao lưu dữ liệu quan trọng, chuẩn bị khu vực thao tác và ghi lại tình trạng thiết bị. Không chia sẻ mật khẩu tài khoản cá nhân trong biểu mẫu.',
  },
]

export function HomeServicePage() {
  const [selectedService, setSelectedService] = useState('')
  const [notice, setNotice] = useState('')

  const submitRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setNotice('Bản demo chưa kết nối hệ thống nhận lịch. Yêu cầu chưa được gửi và lịch chưa được đặt.')
  }

  return (
    <div className="min-h-screen bg-jt-sand-tint text-black">
      <section className="relative isolate min-h-[680px] overflow-hidden bg-jt-navy text-jt-sand sm:min-h-[720px]">
        <img
          src="/images/services/home-service-hero.webp"
          alt="Kỹ thuật viên người Việt sửa một bộ máy tính để bàn trong phòng làm việc"
          className="absolute inset-0 h-full w-full object-cover object-[58%_center]"
        />
        <div className="relative mx-auto flex min-h-[680px] max-w-7xl flex-col px-5 pb-12 pt-7 sm:min-h-[720px] sm:px-8 sm:pb-16 lg:px-12 lg:pb-20">
          <nav aria-label="Đường dẫn" className="text-sm text-jt-sand/75">
            <Link to="/" className="hover:text-jt-sand">Trang chủ</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-jt-sand">Dịch vụ tận nhà</span>
          </nav>

          <div className="mt-12 grid flex-1 items-center gap-10 lg:mt-12 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="max-w-3xl py-8">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-jt-sand/80">
                <span className="h-2 w-2 rounded-full bg-jt-terracotta" />
                JATech · Hỗ trợ kỹ thuật
              </p>
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
                Công nghệ trục trặc?
                <br />
                Gọi hỗ trợ đến tận nơi.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-jt-sand/85 sm:text-lg">
                Chọn hạng mục, mô tả thiết bị và địa điểm. JATech sẽ xác nhận khả năng hỗ trợ, lịch và chi phí trước khi thực hiện.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a href="#gui-yeu-cau" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-jt-burgundy px-6 py-3 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta">
                  Gửi yêu cầu dịch vụ
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a href="#hang-muc" className="inline-flex min-h-12 items-center justify-center rounded-full border border-jt-sand/60 px-6 py-3 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-sand/10">
                  Xem hạng mục hỗ trợ
                </a>
              </div>
            </div>

            <div className="relative mx-auto hidden w-full max-w-sm self-end pb-4 lg:mx-0 lg:block lg:justify-self-end">
              <figure className="overflow-hidden rounded-3xl border border-jt-sand/35 bg-jt-navy p-2 shadow-2xl">
                <img
                  src="/images/services/home-service-detail.webp"
                  alt="Bộ PC, laptop và dụng cụ sửa chữa trên nền trong suốt"
                  className="aspect-[1.22/1] w-full rounded-[1.25rem] bg-jt-navy object-contain object-center"
                />
                <figcaption className="flex items-center gap-2 px-3 py-3 text-xs font-semibold text-jt-sand sm:text-sm">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-jt-sand" aria-hidden="true" />
                  PC · Laptop · Hỗ trợ tại nhà
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      <main>
        <section id="hang-muc" className="scroll-mt-28 mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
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
                  className={`group flex min-h-[250px] flex-col rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-jt-navy sm:p-6 ${isSelected ? 'border-jt-burgundy bg-jt-burgundy text-jt-sand shadow-md' : 'border-jt-slate/20 bg-white hover:border-jt-navy/50'}`}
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

        <section id="quy-trinh" className="scroll-mt-28 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Từ yêu cầu đến hỗ trợ</p>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Rõ từng bước, rõ trước khi làm</h2>
                <p className="mt-4 text-sm leading-6 text-jt-slate">Lịch hẹn chỉ được xác nhận sau khi hai bên thống nhất thiết bị, công việc, địa điểm và chi phí dự kiến.</p>
                <a href="#gui-yeu-cau" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-jt-navy px-5 py-2.5 text-sm font-bold text-jt-navy transition-colors hover:bg-jt-navy hover:text-jt-sand">
                  Bắt đầu yêu cầu
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
              <ol className="grid gap-3 sm:grid-cols-2">
                {STEPS.map((step) => (
                  <li key={step.number} className="rounded-2xl border border-jt-slate/20 bg-jt-sand-tint p-5 sm:p-6">
                    <span className="font-display text-sm font-extrabold tracking-[0.16em] text-jt-terracotta">{step.number}</span>
                    <h3 className="mt-3 font-display text-base font-bold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-jt-slate">{step.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <article className="rounded-[1.75rem] bg-jt-navy p-6 text-jt-sand sm:p-8">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-jt-sand" aria-hidden="true" />
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-sand/75">Khu vực & chi phí</p>
              </div>
              <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Xác nhận trước khi sắp lịch</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-jt-sand/85">Phạm vi phục vụ và chi phí dịch vụ tận nhà của JATech cần được xác nhận theo địa điểm, hạng mục và vật tư cần dùng. Bản demo hiện chưa có bảng giá hoặc bán kính phục vụ chính thức.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {['Thiết bị cần hỗ trợ', 'Hạng mục thực hiện', 'Địa điểm & lịch hẹn'].map((item) => (
                  <div key={item} className="rounded-xl border border-jt-sand/20 bg-jt-sand/5 px-4 py-3 text-xs font-semibold text-jt-sand">{item}</div>
                ))}
              </div>
            </article>
            <article className="flex flex-col justify-between rounded-[1.75rem] border border-jt-slate/20 bg-white p-6 sm:p-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Để buổi hỗ trợ thuận tiện hơn</p>
                <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight">Chuẩn bị thiết bị trước</h2>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-jt-slate">
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />Sao lưu dữ liệu quan trọng trước khi sửa chữa hoặc cài đặt.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />Chuẩn bị khu vực thao tác, ổ cắm và thiết bị/phụ kiện liên quan.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />Không ghi mật khẩu tài khoản cá nhân vào phần mô tả yêu cầu.</li>
                </ul>
              </div>
              <Link to="/bao-hanh" className="mt-6 inline-flex min-h-11 items-center gap-2 self-start text-sm font-bold text-jt-burgundy hover:text-jt-terracotta">
                Xem thông tin bảo hành
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          </div>
        </section>

        <section id="gui-yeu-cau" className="scroll-mt-28 bg-jt-sand pb-12 pt-2 sm:pb-16">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14 lg:px-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jt-terracotta">Bắt đầu từ đây</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Gửi yêu cầu dịch vụ</h2>
              <p className="mt-4 text-sm leading-6 text-black/75">Chia sẻ nhu cầu để đội ngũ có đủ thông tin trao đổi về phạm vi và lịch hỗ trợ.</p>
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-jt-navy/15 bg-white/60 p-4 text-sm leading-6 text-jt-navy">
                <CircleHelp className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p>Biểu mẫu đang là bản xem trước giao diện. Chưa gửi dữ liệu hoặc tạo lịch hẹn thật.</p>
              </div>
            </div>

            <form onSubmit={submitRequest} className="rounded-[1.5rem] border border-jt-slate/20 bg-white p-5 shadow-sm sm:p-7">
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

        <section aria-labelledby="service-faq" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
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
