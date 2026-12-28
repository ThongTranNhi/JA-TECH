# JA-Tech – Website thương mại điện tử linh kiện máy tính

> ⚠️ **Bắt buộc:** Mọi thành viên và AI Agent phải đọc [`docs/rules/AI_RULES.md`](docs/rules/AI_RULES.md) và [`docs/rules/GIT_RULES.md`](docs/rules/GIT_RULES.md) **trước khi bắt đầu bất kỳ nhiệm vụ nào**.

## 1. Giới thiệu

> JA-TECH – E-commerce platform for PC components, computer hardware, peripherals, and AI-powered product recommendations.

JA-Tech là hệ thống thương mại điện tử bán linh kiện máy tính: CPU, VGA, Mainboard, RAM, SSD, HDD, PSU, Case, tản nhiệt, màn hình và thiết bị ngoại vi. Dự án được phát triển bởi nhiều thành viên kết hợp AI Coding Agent, hướng tới triển khai Production thực tế.

**Trạng thái hiện tại:** Phase 0 – khởi tạo kiến trúc, cấu trúc thư mục, tài liệu và quy tắc. Chưa triển khai nghiệp vụ.

## 2. Mục tiêu & phạm vi sản phẩm

- **Website khách hàng:** duyệt/tìm kiếm/lọc sản phẩm theo thông số, giỏ hàng, đặt hàng, thanh toán, khuyến mãi, tra cứu bảo hành, PC Builder kiểm tra tương thích, chatbot tư vấn.
- **Admin Dashboard:** quản lý sản phẩm, danh mục, thương hiệu, thông số, tồn kho, đơn hàng, khuyến mãi, bảo hành, người dùng & phân quyền, báo cáo, nhật ký thao tác.
- **Backend API:** REST API dùng chung cho cả hai ứng dụng.

Lộ trình: [`docs/management/ROADMAP.md`](docs/management/ROADMAP.md).

## 3. Technology Stack

| Lớp | Công nghệ |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Admin | React, Vite, TypeScript, Tailwind CSS |
| Backend | NestJS, TypeScript |
| Database / ORM | MySQL, Prisma |
| API | REST, Swagger/OpenAPI |
| Auth | JWT + Refresh Token |
| Ảnh | Sharp, WebP |
| Testing | Jest, Playwright |
| VCS / CI/CD | Git, GitHub, GitHub Actions |
| Deployment | Docker, Nginx, VPS |
| Kiến trúc | Monorepo, Modular Monolith |

Không thay đổi Technology Stack khi chưa được Project Manager chấp thuận.

## 4. Cấu trúc thư mục

```
.
├── README.md
├── .github/          # CI workflows, issue & PR templates
├── frontend/         # Website khách hàng (Next.js)
├── admin/            # Admin Dashboard (React + Vite)
├── backend/          # REST API (NestJS + Prisma)
├── shared/           # Contracts, types, enums, constants, validators dùng chung
├── assets/           # Tài nguyên gốc
├── docs/             # Tài liệu kỹ thuật
├── testing/          # Kiểm thử liên ứng dụng
└── infrastructure/   # Docker, Nginx, environments, scripts, backup
```

Chi tiết: [`docs/architecture/FOLDER_STRUCTURE.md`](docs/architecture/FOLDER_STRUCTURE.md).

## 5. Cài đặt

Yêu cầu: Node.js ≥ 22 LTS, npm ≥ 10, Docker (cho MySQL local), Git, GitHub CLI (khuyến nghị).

Mỗi ứng dụng là một project npm độc lập (không có `package.json` ở thư mục gốc):

```bash
cd frontend && npm install
cd ../admin && npm install
cd ../backend && npm install
```

## 6. Cấu hình môi trường

Mỗi app có `.env.example`. Sao chép và điền giá trị thật (không commit file `.env`):

```bash
cp frontend/.env.example frontend/.env.local
cp admin/.env.example admin/.env.local
cp backend/.env.example backend/.env
cp infrastructure/environments/.env.dev.example infrastructure/environments/.env.dev
```

## 7. Kết nối MySQL (development)

```bash
docker compose -f infrastructure/docker/docker-compose.dev.yml \
  --env-file infrastructure/environments/.env.dev up -d
```

Sau đó đặt `DATABASE_URL` trong `backend/.env` khớp thông tin trên, ví dụ:
`mysql://ja_tech:<password>@localhost:3306/ja_tech_dev`.

## 8. Migration & Seed (chỉ môi trường phát triển)

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate:dev -- --name <ten_migration>
npm run prisma:seed
```

Không chạy migration/reset trên Production khi chưa được phê duyệt. Xem [`docs/database/DATABASE_CONVENTION.md`](docs/database/DATABASE_CONVENTION.md).

## 9. Chạy ứng dụng

| App | Lệnh | URL |
|---|---|---|
| Backend | `cd backend && npm run start:dev` | http://localhost:4000/api/v1 · Swagger: http://localhost:4000/api/docs |
| Frontend | `cd frontend && npm run dev` | http://localhost:3000 |
| Admin | `cd admin && npm run dev` | http://localhost:5173 |

## 10. Kiểm thử

Trong từng app:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

E2E: `npm run test:e2e` (frontend: Playwright, backend: Jest e2e). CI chạy các bước trên qua `.github/workflows/verify.yml`.

## 11. Làm việc với Git

- Không làm việc trực tiếp trên `main`. Tạo branch từ `develop`: `feature/*`, `fix/*`, `docs/*`, `chore/*`, `refactor/*`.
- Commit theo Conventional Commits: `feat(products): add product search`.
- Mọi thay đổi vào `develop`/`main` qua Pull Request có ít nhất 1 phê duyệt.
- Chi tiết: [`docs/rules/GIT_RULES.md`](docs/rules/GIT_RULES.md).

## 12. Tài liệu kỹ thuật

| Tài liệu | Nội dung |
|---|---|
| [AI_RULES](docs/rules/AI_RULES.md) | Quy tắc cho AI Agent & thành viên |
| [GIT_RULES](docs/rules/GIT_RULES.md) | Branch, commit, PR, CI/CD |
| [NAMING_CONVENTION](docs/rules/NAMING_CONVENTION.md) | Quy chuẩn đặt tên |
| [IMAGE_RULES](docs/rules/IMAGE_RULES.md) | Quy tắc hình ảnh (WebP, Sharp) |
| [ARCHITECTURE](docs/architecture/ARCHITECTURE.md) | Kiến trúc hệ thống |
| [FOLDER_STRUCTURE](docs/architecture/FOLDER_STRUCTURE.md) | Cấu trúc thư mục |
| [API_CONVENTION](docs/api/API_CONVENTION.md) | Quy chuẩn REST API |
| [API_REGISTRY](docs/api/API_REGISTRY.md) | Danh mục endpoint |
| [DATABASE_CONVENTION](docs/database/DATABASE_CONVENTION.md) | Quy chuẩn Database |
| [ROADMAP](docs/management/ROADMAP.md) | Lộ trình |
| [CHANGELOG](docs/management/CHANGELOG.md) | Lịch sử thay đổi |

## 13. Thành viên thực hiện

| Vai trò | Thành viên |
|---|---|
| PM | Trần Hoàng Thông |
| Backend | Phát Cao |
| Front-end | Hiếu Đỗ |

Website: [jathong.com](https://jathong.com)

© 2026 Công Ty TNHH JA.
