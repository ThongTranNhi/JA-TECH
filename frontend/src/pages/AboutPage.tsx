import { useEffect } from 'react'
import { ArrowRight, Headphones, ShieldCheck, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'

const explorationLinks = [
  { title: 'Khám phá linh kiện', description: 'Xem thông số và chọn linh kiện phù hợp với cấu hình bạn cần.', to: '/linh-kien-pc' },
  { title: 'Tự Build PC', description: 'Bắt đầu từ nhu cầu sử dụng, sau đó tùy chỉnh theo ngân sách.', to: '/build-pc' },
  { title: 'Hỗ trợ kỹ thuật', description: 'Xem các hạng mục kiểm tra, bảo dưỡng và nâng cấp thiết bị.', to: '/dich-vu-tan-nha' },
]

export function AboutPage() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Về JATech | Công nghệ đúng nhu cầu'
    return () => {
      document.title = previousTitle
    }
  }, [])

  return (
    <>
      <section aria-labelledby="about-title" className="bg-[#f7f3ee]">
        <div className="mx-auto grid max-w-[1760px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col items-start justify-center px-6 py-12 sm:px-10 lg:py-16 xl:px-16">
            <p className="mb-5 flex items-center gap-3 text-sm font-extrabold uppercase tracking-[0.12em] text-[#a80c3e]">
              Về JATech <span aria-hidden="true" className="h-px w-9 bg-jt-burgundy" />
            </p>
            <h1 id="about-title" className="max-w-[16ch] text-balance font-display text-[clamp(2.4rem,4.35vw,4.75rem)] font-extrabold leading-[1.03] tracking-tight text-black">
              Công nghệ đúng nhu cầu. PC đúng ngân sách.
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-neutral-700 sm:text-lg">
              Khám phá laptop, PC và linh kiện theo cách bạn học tập, làm việc và chơi game. Tự chọn cấu hình theo ngân sách của mình.
            </p>
            <Link to="/build-pc" className="mt-8 inline-flex min-h-12 items-center gap-4 rounded-lg bg-jt-burgundy px-6 py-3 font-bold text-black transition-colors hover:bg-[#ff3772] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jt-burgundy">
              Tự Build PC <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
          </div>
          <img
            src="/images/about/about-build-workbench.webp"
            alt="Kỹ thuật viên lắp linh kiện vào thùng máy PC tại bàn làm việc"
            width={1440}
            height={1080}
            fetchPriority="high"
            className="aspect-[4/3] w-full object-cover lg:aspect-auto lg:h-full lg:min-h-[510px]"
          />
        </div>
      </section>

      <section aria-labelledby="about-intro" className="mx-auto grid max-w-7xl gap-6 px-6 py-12 sm:px-10 sm:py-16 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <h2 id="about-intro" className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Câu chuyện JATech</h2>
        <div className="space-y-4 text-base leading-relaxed text-neutral-700 sm:text-lg md:border-l md:border-jt-navy/25 md:pl-8">
          <p className="font-semibold text-black">
            Một sinh viên chọn laptop để mang đi học mỗi ngày, một người làm video cần dựng và xuất file nhanh hơn, một game thủ muốn chơi mượt trên màn hình đang có. Cả ba đều đang tìm một chiếc máy, nhưng mỗi người có lý do khác nhau để chọn.
          </p>
          <p>
            JATech bắt đầu từ câu hỏi đó: bạn sẽ dùng chiếc máy này để làm gì? Với người thường xuyên di chuyển, trọng lượng và thời lượng pin có thể quyết định chiếc laptop nào phù hợp. Với người dựng video, câu trả lời còn phụ thuộc vào phần mềm, độ phân giải và dung lượng những dự án họ thường làm. Những chi tiết trong một ngày sử dụng giúp các thông số trên bảng cấu hình trở nên dễ hiểu hơn.
          </p>

          <h3 className="pt-4 font-display text-xl font-extrabold text-black sm:text-2xl">Từ nhu cầu đến cấu hình</h3>
          <p>
            Khi có một ngân sách cụ thể, việc chọn máy cũng là chuyện cân nhắc nên dành tiền cho phần nào trước. Nếu bạn đã có màn hình Full HD và chủ yếu chơi game trên đó, hãy bắt đầu với những tựa game bạn muốn chơi. Nếu công việc của bạn thường phải mở nhiều ứng dụng cùng lúc, dung lượng RAM sẽ là một trong những mục cần xem kỹ. Những ưu tiên ấy giúp bạn thu hẹp danh sách và có cơ sở để so sánh các lựa chọn gần giá nhau.
          </p>
          <p>
            Đó là cách JATech sắp xếp trải nghiệm trên website. Bạn có thể duyệt laptop, PC lắp sẵn và linh kiện theo từng nhóm, mở trang chi tiết để đọc thông số, hoặc dùng công cụ Build PC để thử một cấu hình theo nhu cầu rồi điều chỉnh từng món trong ngân sách của mình.
          </p>

          <h3 className="pt-4 font-display text-xl font-extrabold text-black sm:text-2xl">Khi chiếc máy cần thay đổi</h3>
          <p>
            Sau một thời gian sử dụng, bạn có thể bắt đầu làm những việc mà ngày đầu chưa tính đến. Chiếc máy từng dùng để học có thể trở thành máy làm việc. Bộ PC chơi game có thể cần thêm ổ cứng để lưu dự án. Có lúc bạn chỉ muốn tìm hiểu vì sao máy nóng hơn bình thường. Bạn có thể quay lại JATech để xem linh kiện nâng cấp, đọc các hạng mục hỗ trợ kỹ thuật hoặc tìm thông tin bảo hành cho thiết bị.
          </p>
        </div>
      </section>

      <section aria-label="Khám phá cùng JATech" className="bg-jt-navy-pastel">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-6 py-12 sm:px-10 sm:py-16 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-12">
          <img
            src="/images/about/about-motherboard.webp"
            alt="Cận cảnh thao tác lắp bộ vi xử lý trên bo mạch chủ"
            width={1200}
            height={800}
            loading="lazy"
            decoding="async"
            className="aspect-[3/2] w-full object-cover"
          />
          <ul className="divide-y divide-jt-navy/35">
            {explorationLinks.map(({ title, description, to }) => (
              <li key={to}>
                <Link to={to} className="group flex min-h-16 items-center justify-between gap-4 py-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy">
                  <div>
                    <h3 className="font-display text-xl font-extrabold tracking-tight group-hover:underline sm:text-2xl">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-700">{description}</p>
                  </div>
                  <ArrowRight className="size-5 shrink-0 text-[#a80c3e]" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="about-support" className="mx-auto max-w-7xl px-6 pt-12 sm:px-10 sm:pt-16">
        <div className="grid overflow-hidden rounded-3xl bg-jt-navy text-white shadow-sm lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="flex flex-col justify-center p-8 sm:p-10 lg:p-12">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-jt-sand">
              Hỗ trợ &amp; Bảo hành
            </p>
            <h2
              id="about-support"
              className="mt-3 max-w-xl text-balance font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              Bạn cần hỗ trợ với thiết bị của mình?
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
              Từ kiểm tra lỗi phần cứng, vệ sinh bảo dưỡng tận nhà đến nâng cấp linh kiện hoặc tra cứu tình trạng bảo hành — JATech luôn có lộ trình rõ ràng trước khi thực hiện.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                to="/dich-vu-tan-nha"
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-white px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-jt-sand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Xem dịch vụ tận nhà <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                to="/bao-hanh#tra-cuu"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/40 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Tra cứu bảo hành
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-center divide-y divide-white/15 border-t border-white/15 bg-black/10 p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
            <Link
              to="/dich-vu-tan-nha"
              className="group flex items-start gap-4 py-4 first:pt-0 last:pb-0"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-jt-sand">
                <Wrench className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-white group-hover:underline">
                  Dịch vụ kỹ thuật tận nhà
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                  Kiểm tra, vệ sinh, tra keo tản nhiệt và nâng cấp PC/Laptop theo lịch hẹn.
                </p>
              </div>
              <ArrowRight className="mt-1 size-4 shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
            </Link>

            <Link
              to="/bao-hanh#tra-cuu"
              className="group flex items-start gap-4 py-4 first:pt-0 last:pb-0"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-jt-sand">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-white group-hover:underline">
                  Tra cứu &amp; Chính sách bảo hành
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                  Kiểm tra thời hạn bảo hành theo nhóm sản phẩm và quy trình tiếp nhận.
                </p>
              </div>
              <ArrowRight className="mt-1 size-4 shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
            </Link>

            <Link
              to="/ho-tro"
              className="group flex items-start gap-4 py-4 first:pt-0 last:pb-0"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-jt-sand">
                <Headphones className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-white group-hover:underline">
                  Tư vấn cấu hình &amp; Hỗ trợ
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/75 sm:text-sm">
                  Giải đáp thắc mắc, kiểm tra tương thích và gợi ý nâng cấp phù hợp ngân sách.
                </p>
              </div>
              <ArrowRight className="mt-1 size-4 shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
