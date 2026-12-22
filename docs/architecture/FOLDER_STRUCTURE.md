# FOLDER_STRUCTURE – Cấu trúc thư mục

## Thư mục gốc

Chỉ chứa các thư mục chính và `README.md`. **Không** đặt file cấu hình, test, log, script tại gốc.

```
.
├── README.md
├── .github/            # Workflows, issue templates, PR template
├── frontend/           # Website khách hàng (Next.js)
├── admin/              # Admin Dashboard (React + Vite)
├── backend/            # REST API (NestJS + Prisma)
├── shared/             # Hợp đồng, kiểu, enum, hằng số dùng chung
├── assets/             # Tài nguyên gốc (branding, sản phẩm, banner, placeholder)
├── docs/               # Tài liệu kỹ thuật
├── testing/            # Kiểm thử liên ứng dụng (E2E toàn hệ thống), test plan
└── infrastructure/     # Docker, Nginx, môi trường, script, backup
```

## frontend/

```
frontend/
├── public/images/      # Ảnh phục vụ trực tiếp
├── src/
│   ├── app/            # Trang & routing (App Router)
│   ├── components/     # Component dùng chung
│   ├── features/       # Chức năng nghiệp vụ
│   ├── hooks/          # Custom React hooks
│   ├── services/       # Kết nối Backend API
│   ├── types/          # Kiểu riêng của Frontend
│   ├── constants/      # Hằng số
│   ├── utils/          # Hàm tiện ích
│   └── styles/         # Styles & design tokens
└── tests/              # Kiểm thử Frontend
```

## admin/

```
admin/
├── public/
├── src/
│   ├── pages/  layouts/  components/  features/  routes/
│   ├── services/  hooks/  types/  constants/  utils/
└── tests/
```

## backend/

```
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/
├── src/
│   ├── main.ts  app.module.ts
│   ├── common/  config/  guards/  middleware/  filters/  interceptors/
│   └── modules/
│       ├── auth/ users/ roles/ products/ categories/ brands/
│       ├── specifications/ inventory/ cart/ orders/ payments/
│       ├── promotions/ warranties/ compatibility/ pc-builder/
│       └── chatbot/ reports/ uploads/ audit-logs/
└── tests/
    ├── unit/  integration/  e2e/
```

Cấu trúc chuẩn bên trong một module (khi triển khai):

```
modules/products/
├── dto/
├── products.controller.ts
├── products.service.ts
├── products.repository.ts
└── products.module.ts
```

## shared/

```
shared/
├── contracts/   # Hợp đồng request/response API
├── types/       # Kiểu dữ liệu dùng chung
├── enums/       # Enum dùng chung (OrderStatus, ...)
├── constants/   # Hằng số dùng chung
└── validators/  # Validator thuần (không phụ thuộc framework)
```

Không chứa business logic phụ thuộc Backend hoặc Frontend.

## assets/ · docs/ · infrastructure/ · .github/

```
assets/        branding/ products/ banners/ placeholders/
docs/          requirements/ architecture/ database/ design/ api/ testing/ deployment/ management/ rules/
infrastructure/ docker/ nginx/ environments/ scripts/ backup/
.github/       workflows/ ISSUE_TEMPLATE/ pull_request_template.md
```

## Quy định

1. Thư mục gốc chỉ chứa thư mục chính và `README.md`.
2. File cấu hình của mỗi app nằm trong thư mục app tương ứng.
3. Không tạo thư mục/file trùng chức năng; không tạo file tạm.
4. Mỗi app có `.gitignore` riêng.
5. `.gitkeep` chỉ dùng khi cần Git theo dõi thư mục rỗng; xóa khi thư mục đã có file.
6. Công cụ bắt buộc yêu cầu file cấu hình tại gốc → báo cáo và xin phép PM trước.
