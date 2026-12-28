# JATech — Website Demo Cửa Hàng Công Nghệ

**JATech** là phiên bản website thương mại điện tử demo dành cho cửa hàng bán linh kiện PC, phụ kiện PC/laptop, laptop, đồng hồ thông minh và kính mắt thông minh. Giao diện được thiết kế để phục vụ cả khách hàng đã biết rõ sản phẩm cần mua lẫn người cần được hướng dẫn chọn theo nhu cầu và ngân sách (sinh viên, nhân viên văn phòng, dân IT, người làm việc từ xa và người tự build PC).

## Công nghệ chính

- **Framework**: React 19 + TypeScript
- **Build tool**: Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing**: React Router DOM v7
- **Icons**: Lucide React
- **Linter**: Oxlint

## Cài đặt và chạy dự án

Yêu cầu Node.js (khuyến nghị bản LTS trở lên) và `npm`.

```bash
# 1. Cài đặt dependencies
npm install

# 2. Tạo .env.local từ .env.example để dùng API staging
# 3. Chạy server phát triển (mặc định http://localhost:5173)
npm run dev
```

Catalog đọc danh mục, thương hiệu, giá, tồn kho và URL ảnh từ API. Vite chuyển tiếp `/api/v1` đến `JA_TECH_API_PROXY_TARGET` khi chạy dev hoặc preview. Dùng `/tim-kiem` để duyệt toàn bộ catalog. Dữ liệu minh họa về nhu cầu, đánh giá và thông số chưa có trên API vẫn hỗ trợ giao diện demo.

Trên Vercel, đặt Root Directory là `frontend` và dùng `VITE_API_BASE_URL=/api/v1` hoặc để trống để lấy mặc định. `vercel.json` chuyển tiếp ba endpoint catalog tới Render staging và giữ đường dẫn trực tiếp tới các trang sản phẩm.

## Các lệnh kiểm tra và build

```bash
# Kiểm tra TypeScript và đóng gói production (output vào dist/)
npm run build

# Chạy linter (oxlint)
npm run lint

# Xem trước bản build production
npm run preview
```

## Cấu trúc thư mục chính

```text
├── docs/                  # Tài liệu hướng dẫn cấu trúc dự án
├── public/images/         # Hình ảnh sản phẩm và không gian làm việc phục vụ tĩnh
├── src/
│   ├── components/        # Thành phần giao diện dùng chung (Header, Footer, ProductCard...)
│   ├── context/           # React Context (CartContext)
│   ├── data/              # Dữ liệu mẫu sản phẩm và linh kiện Build PC
│   ├── hooks/             # Custom hooks (useCart)
│   ├── pages/             # Các trang ứng dụng theo route
│   ├── styles/            # Style toàn cục và thiết lập Tailwind CSS
│   ├── utils/             # Tiện ích định dạng tiền tệ và tính phần trăm giảm giá
│   ├── App.tsx            # Khai báo routes và layout chính
│   └── main.tsx           # Entry point gắn React app vào DOM
├── index.html             # HTML gốc và khai báo font chữ
├── package.json           # Scripts và dependencies
└── vite.config.ts         # Cấu hình Vite + React + Tailwind
```

Xem chi tiết quy ước đặt tên và hướng dẫn chỉnh sửa từng khu vực tại [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).

## Các trang và tính năng demo

- **Trang chủ (`/`)**: Hero banner, 6 lối vào *Khám phá theo nhu cầu*, 11 *Danh mục sản phẩm*, khu vực sản phẩm bán chạy / hàng mới / ưu đãi mẫu, khối giới thiệu *Build PC* và khối *Tư vấn & Hỗ trợ*.
- **Danh mục Linh kiện PC (`/linh-kien-pc`) & Laptop/Phụ kiện/Thiết bị thông minh (`/laptop-phu-kien`)**: Lọc theo loại, nhu cầu, thương hiệu, mức giá mẫu, từ khóa thông số; sắp xếp theo liên quan, phổ biến, giá; trạng thái không có kết quả.
- **Tìm kiếm (`/tim-kiem`)**: Thanh tìm kiếm trên header có gợi ý sản phẩm theo thời gian thực và trang kết quả tìm kiếm.
- **Trang Ưu đãi (`/uu-dai`)**: Nhóm sản phẩm giảm giá mẫu theo chương trình minh họa.
- **Chi tiết sản phẩm (`/san-pham/:id`)**: Chọn phiên bản, tăng/giảm số lượng, xem thông số, bảo hành placeholder, đánh giá mẫu và sản phẩm liên quan.
- **Công cụ Build PC (`/build-pc`)**: Chọn cấu hình gợi ý theo mục đích và ngân sách hoặc tự phối 8 nhóm linh kiện; tự động tính tổng giá mẫu, kiểm tra tương thích mẫu (socket CPU/Mainboard, chuẩn RAM DDR4/DDR5, công suất nguồn/VGA, chiều dài VGA/Case), lưu cấu hình vào trình duyệt và thêm cấu hình vào giỏ.
- **Giỏ hàng (`/gio-hang`)**: Lưu tạm trên `localStorage`, cập nhật số lượng, xóa sản phẩm, tự tính tổng tiền và hiển thị trạng thái giỏ trống.
- **Tư vấn & Hỗ trợ (`/ho-tro`)**: Lối vào tư vấn chọn laptop, Build PC, kiểm tra tương thích, câu hỏi thường gặp (FAQ) và thông tin liên hệ placeholder.

## Dữ liệu mẫu và các tích hợp chưa có

Toàn bộ dữ liệu sau đây hiện là **dữ liệu mẫu / placeholder** ở frontend:
- Danh sách sản phẩm, giá bán, mức giảm giá, đánh giá và trạng thái còn hàng (`src/data/products.ts`).
- Danh sách linh kiện, cấu hình gợi ý và quy tắc cảnh báo tương thích trong Build PC (`src/data/buildPc.ts`).
- Thông tin bảo hành, email, hotline và địa chỉ cửa hàng (dạng placeholder).

Các tính năng **chưa tích hợp** trong bản demo:
- Backend API và cơ sở dữ liệu thật.
- Đăng nhập / quản lý tài khoản người dùng thực tế.
- Tồn kho thực tế và đồng bộ đơn hàng.
- Cổng thanh toán trực tuyến và quy trình đặt hàng thật.
- Sau khi deploy, mở /tim-kiem và kiểm tra /api/v1/products?pageSize=1 trả JSON.
