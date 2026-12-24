import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Laptop,
  Cpu,
  ShieldCheck,
  ChevronDown,
  Mail,
  Phone,
  MapPin,
  ArrowRight,
} from 'lucide-react'

const FAQS = [
  {
    q: 'Giá sản phẩm và tồn kho trên website có phải dữ liệu thật không?',
    a: 'Không. Toàn bộ giá bán, mức giảm, đánh giá và trạng thái còn hàng hiện tại là dữ liệu mẫu phục vụ bản demo giao diện JATech.',
  },
  {
    q: 'Công cụ Build PC kiểm tra những yếu tố tương thích nào?',
    a: 'Trong bản demo, công cụ kiểm tra các điểm cơ bản gồm: khớp socket giữa CPU và Bo mạch chủ (LGA1700 / AM5), chuẩn RAM (DDR4 / DDR5), công suất nguồn khuyến nghị cho VGA và chiều dài VGA so với vỏ máy.',
  },
  {
    q: 'Chính sách bảo hành, đổi trả và giao hàng chính thức là gì?',
    a: 'Các chính sách bảo hành, đổi trả và vận chuyển chính thức đang ở dạng placeholder và sẽ được cập nhật đầy đủ khi cửa hàng đi vào vận hành thực tế.',
  },
  {
    q: 'Sinh viên hoặc người làm việc từ xa nên bắt đầu chọn máy từ đâu?',
    a: 'Bạn có thể vào mục "Khám phá theo nhu cầu" ở trang chủ (Laptop cho sinh viên, Góc làm việc từ xa) hoặc dùng công cụ Build PC để chọn cấu hình gợi ý theo ngân sách.',
  },
]

export function SupportPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="border-b border-jt-slate/25 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
          <Link to="/" className="hover:text-black">
            Trang chủ
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-black">Tư vấn &amp; Hỗ trợ</span>
        </nav>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
          Tư vấn &amp; Hỗ trợ khách hàng (Demo)
        </h1>
        <p className="mt-1 text-sm text-jt-slate">
          Lối vào nhanh giúp bạn chọn đúng laptop, tự build PC hoặc tra cứu thông tin hỗ trợ dự kiến.
        </p>
      </div>

      {/* Entry Cards */}
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-jt-slate/25 bg-white p-6">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-jt-sand/25 text-black">
              <Laptop className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-black">
              Tư vấn chọn Laptop
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-jt-slate">
              Lọc nhanh laptop theo ngành học (IT, kinh tế, đồ họa), trọng lượng mỏng nhẹ và mức giá mẫu.
            </p>
          </div>
          <Link
            to="/laptop-phu-kien?category=laptop"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-black hover:underline"
          >
            Xem danh mục Laptop
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-jt-slate/25 bg-white p-6">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-jt-sand/25 text-black">
              <Cpu className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-black">
              Tư vấn Build PC
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-jt-slate">
              Chọn sẵn cấu hình mẫu theo mục đích học tập, gaming hoặc sáng tạo nội dung và tùy biến linh kiện.
            </p>
          </div>
          <Link
            to="/build-pc"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-black hover:underline"
          >
            Mở công cụ Build PC
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-jt-slate/25 bg-white p-6">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-jt-sand/25 text-black">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-black">
              Kiểm tra tương thích
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-jt-slate">
              Kiểm tra nhanh socket CPU/Mainboard, chuẩn RAM và công suất nguồn trước khi nâng cấp PC.
            </p>
          </div>
          <Link
            to="/build-pc"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-black hover:underline"
          >
            Kiểm tra ngay trong Build PC
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* FAQ + Contact Placeholder */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-jt-slate/25 bg-white p-6">
          <h2 className="font-display text-xl font-bold text-black">
            Câu hỏi thường gặp
          </h2>
          <div className="mt-4 divide-y divide-jt-slate/25">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={idx} className="py-3.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left font-display text-sm font-bold text-black"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-jt-slate transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-sm leading-relaxed text-jt-slate">{item.a}</p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-jt-slate/25 bg-white p-6">
          <h2 className="font-display text-xl font-bold text-black">
            Thông tin liên hệ (Placeholder)
          </h2>
          <p className="mt-1 text-xs text-jt-slate">
            Các thông tin dưới đây là giữ chỗ cho phiên bản demo, chưa kết nối tổng đài thực tế.
          </p>
          <ul className="mt-5 space-y-4 text-sm text-black">
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-black" aria-hidden="true" />
              <div>
                <p className="font-semibold text-black">Email hỗ trợ (Placeholder)</p>
                <p className="text-jt-slate">support@jatech-demo.example</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-black" aria-hidden="true" />
              <div>
                <p className="font-semibold text-black">Hotline tư vấn (Placeholder)</p>
                <p className="text-jt-slate">1900 0000 (chưa kích hoạt)</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-black" aria-hidden="true" />
              <div>
                <p className="font-semibold text-black">Điểm trải nghiệm (Placeholder)</p>
                <p className="text-jt-slate">Đang cập nhật địa chỉ chính thức</p>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}
