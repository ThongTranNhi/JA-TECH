import { Link } from 'react-router-dom'
import { Cpu } from 'lucide-react'

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#61787b]/30 bg-[#2b5278] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#a52e45] text-white">
                <Cpu className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-extrabold text-white">
                JATech
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-[#ead8b1]/90">
              Cửa hàng công nghệ demo dành cho sinh viên, nhân viên văn phòng, dân IT,
              người làm việc từ xa và khách hàng tự build PC.
            </p>
            <p className="mt-3 text-xs text-slate-300">
              Lưu ý: Toàn bộ giá, tồn kho, đánh giá và ưu đãi trên trang là dữ liệu mẫu minh họa.
            </p>
          </div>

          {/* Mua sắm */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Mua sắm
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/build-pc" className="hover:text-white transition-colors">
                  Công cụ Build PC (Demo)
                </Link>
              </li>
              <li>
                <Link to="/uu-dai" className="hover:text-white transition-colors">
                  Ưu đãi minh họa
                </Link>
              </li>
              <li>
                <Link to="/gio-hang" className="hover:text-white transition-colors">
                  Giỏ hàng mẫu
                </Link>
              </li>
              <li>
                <Link to="/tim-kiem" className="hover:text-white transition-colors">
                  Tìm kiếm sản phẩm
                </Link>
              </li>
            </ul>
          </div>

          {/* Danh mục */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Danh mục
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/linh-kien-pc" className="hover:text-white transition-colors">
                  Linh kiện PC (CPU, GPU, RAM, SSD)
                </Link>
              </li>
              <li>
                <Link
                  to="/laptop-phu-kien?category=laptop"
                  className="hover:text-white transition-colors"
                >
                  Laptop học tập &amp; làm việc
                </Link>
              </li>
              <li>
                <Link
                  to="/laptop-phu-kien?category=monitor"
                  className="hover:text-white transition-colors"
                >
                  Màn hình &amp; Phụ kiện
                </Link>
              </li>
              <li>
                <Link
                  to="/laptop-phu-kien?group=smart-devices"
                  className="hover:text-white transition-colors"
                >
                  Đồng hồ &amp; Kính mắt thông minh
                </Link>
              </li>
            </ul>
          </div>

          {/* Hỗ trợ & Liên hệ (Placeholder) */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Hỗ trợ &amp; JATech
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/ho-tro" className="hover:text-white transition-colors">
                  Tư vấn cấu hình &amp; Hỗ trợ
                </Link>
              </li>
              <li className="text-slate-300">
                Email (Placeholder): support@jatech-demo.example
              </li>
              <li className="text-slate-300">
                Hotline (Placeholder): 1900 0000 (chưa kích hoạt)
              </li>
              <li className="text-slate-300">
                Địa chỉ (Placeholder): Đang cập nhật khi vận hành chính thức
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#61787b]/40 pt-6 text-xs text-slate-200 sm:flex-row sm:items-center">
          <p>© 2026 JATech Demo Storefront. Giao diện mẫu phục vụ kiểm thử trải nghiệm.</p>
          <p>Chưa tích hợp thanh toán, tài khoản hoặc tồn kho thực tế.</p>
        </div>
      </div>
    </footer>
  )
}
