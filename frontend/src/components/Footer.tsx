import { Link } from 'react-router-dom'
import { Cpu } from 'lucide-react'

export function Footer() {
  return (
    <footer className="mt-16 border-t border-jt-slate/30 bg-jt-burgundy text-white/85">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-jt-navy text-white">
                <Cpu className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-extrabold text-white">
                JATech
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-jt-sand/90">
              Hệ thống linh kiện PC, laptop, màn hình và thiết bị thông minh dành cho
              sinh viên, văn phòng, kỹ thuật IT và người dùng tự Build PC.
            </p>
            <Link to="/gioi-thieu" className="mt-3 inline-block text-sm font-semibold text-white underline underline-offset-4">
              Về JATech
            </Link>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Link
                to="/dang-nhap?mode=login"
                className="rounded-full border border-white/30 px-3 py-1 text-white transition-colors hover:bg-white/15"
              >
                Đăng nhập
              </Link>
              <Link
                to="/dang-nhap?mode=register"
                className="rounded-full bg-jt-navy px-3 py-1 text-white transition-colors hover:bg-jt-terracotta"
              >
                Đăng ký
              </Link>
            </div>
          </div>

          {/* Mua sắm & Khám phá */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Mua sắm &amp; Nội dung
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/build-pc" className="transition-colors hover:text-white">
                  Công cụ Build PC
                </Link>
              </li>
              <li>
                <Link to="/uu-dai" className="transition-colors hover:text-white">
                  Tất cả khuyến mãi
                </Link>
              </li>
              <li>
                <Link to="/tin-tuc" className="transition-colors hover:text-white">
                  Tin tức - Review
                </Link>
              </li>
              <li>
                <Link to="/gio-hang" className="transition-colors hover:text-white">
                  Giỏ hàng
                </Link>
              </li>
              <li>
                <Link to="/tim-kiem" className="transition-colors hover:text-white">
                  Tìm kiếm sản phẩm
                </Link>
              </li>
            </ul>
          </div>

          {/* Danh mục */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Danh mục sản phẩm
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  to="/linh-kien-pc?category=pc-gaming"
                  className="transition-colors hover:text-white"
                >
                  PC Gaming &amp; Workstation
                </Link>
              </li>
              <li>
                <Link to="/linh-kien-pc" className="transition-colors hover:text-white">
                  Linh kiện PC (CPU, GPU, RAM, SSD)
                </Link>
              </li>
              <li>
                <Link
                  to="/laptop-phu-kien?category=laptop"
                  className="transition-colors hover:text-white"
                >
                  Laptop học tập &amp; Gaming
                </Link>
              </li>
              <li>
                <Link
                  to="/laptop-phu-kien?category=monitor"
                  className="transition-colors hover:text-white"
                >
                  Màn hình &amp; Phụ kiện
                </Link>
              </li>
              <li>
                <Link
                  to="/laptop-phu-kien?group=smart-devices"
                  className="transition-colors hover:text-white"
                >
                  Đồng hồ &amp; Kính mắt thông minh
                </Link>
              </li>
            </ul>
          </div>

          {/* Dịch vụ & Hỗ trợ */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Dịch vụ &amp; Hỗ trợ
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/bao-hanh" className="transition-colors hover:text-white">
                  Tra cứu bảo hành
                </Link>
              </li>
              <li>
                <Link to="/dich-vu-tan-nha" className="transition-colors hover:text-white">
                  Dịch vụ tận nhà
                </Link>
              </li>
              <li>
                <Link to="/ho-tro" className="transition-colors hover:text-white">
                  Tư vấn cấu hình &amp; Hỗ trợ
                </Link>
              </li>
              <li>
                Website:{' '}
                <a href="https://jathong.com" className="font-semibold text-white hover:underline">
                  jathong.com
                </a>
              </li>
              <li className="text-white/75">
                Email: support@jatech-demo.example
              </li>
              <li className="text-white/75">
                Hotline: 1900 0000
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-jt-slate/40 pt-6 text-xs text-white/85 sm:flex-row sm:items-center">
          <p>© 2026 JATHONG · JATech. Bản quyền thuộc về JATHONG.</p>
          <p>Giao diện mẫu phục vụ kiểm thử trải nghiệm. Chưa tích hợp thanh toán hoặc tồn kho thực tế.</p>
        </div>
      </div>
    </footer>
  )
}
