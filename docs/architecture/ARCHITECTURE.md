# ARCHITECTURE – Kiến trúc hệ thống

## 1. Tổng quan

- **Kiến trúc:** Monorepo + Modular Monolith.
- **Ứng dụng:**
  - `frontend/` – Website khách hàng (Next.js App Router, React, TypeScript, Tailwind CSS).
  - `admin/` – Admin Dashboard (React, Vite, TypeScript, Tailwind CSS) – ứng dụng **riêng biệt**, dùng chung Backend API.
  - `backend/` – REST API (NestJS, TypeScript, Prisma, MySQL), tài liệu Swagger/OpenAPI.
- **Dùng chung:** `shared/` – hợp đồng dữ liệu, kiểu, enum, hằng số, validator thuần (không phụ thuộc framework).

```
[Khách hàng] ──HTTPS──> Nginx ──> frontend (Next.js :3000)
[Quản trị]   ──HTTPS──> Nginx ──> admin (static build, Vite)
                         │
                         └──/api/──> backend (NestJS :4000) ──> MySQL 8
                                          │
                                          └──> Storage ảnh (WebP, Sharp)
```

## 2. Backend – Modular Monolith

Mỗi nghiệp vụ là một NestJS module độc lập trong `backend/src/modules/`:

| Module | Trách nhiệm |
|---|---|
| `auth` | Đăng nhập, JWT access token, refresh token, đăng xuất |
| `users` | Tài khoản khách hàng & nhân viên |
| `roles` | Vai trò, phân quyền (RBAC) |
| `products` | Sản phẩm linh kiện |
| `categories` | Danh mục (CPU, VGA, Mainboard, RAM, SSD, HDD, PSU, Case, Tản nhiệt, Màn hình, Ngoại vi) |
| `brands` | Thương hiệu |
| `specifications` | Thông số kỹ thuật theo danh mục |
| `inventory` | Tồn kho, nhập/xuất |
| `cart` | Giỏ hàng |
| `orders` | Đơn hàng |
| `payments` | Thanh toán |
| `promotions` | Khuyến mãi, mã giảm giá |
| `warranties` | Bảo hành |
| `compatibility` | Quy tắc tương thích linh kiện (socket, chipset, RAM, công suất PSU...) |
| `pc-builder` | Xây dựng cấu hình PC (sử dụng `compatibility`) |
| `chatbot` | Trợ lý tư vấn |
| `reports` | Báo cáo, thống kê |
| `uploads` | Upload & xử lý ảnh (Sharp → WebP) |
| `audit-logs` | Nhật ký thao tác quản trị |

### Phân lớp trong mỗi module

```
controller  → nhận request, validate DTO, gọi service (không chứa business logic)
service     → business logic
repository  → truy cập dữ liệu qua Prisma
dto         → hợp đồng request/response (Swagger decorators)
```

### Quy tắc phụ thuộc giữa module

- Module chỉ giao tiếp qua **service được export** của module khác, không truy cập trực tiếp repository/bảng của module khác.
- Không phụ thuộc vòng; nếu cần, báo PM để điều chỉnh thiết kế.
- Thành phần cắt ngang đặt tại `common/`, `config/`, `guards/`, `middleware/`, `filters/`, `interceptors/`.

## 3. Frontend & Admin

- `features/<tên-nghiệp-vụ>/` chứa logic, hook, component riêng của nghiệp vụ.
- `services/` là lớp duy nhất gọi Backend API; component không gọi `fetch` trực tiếp.
- Kiểu dữ liệu API lấy từ `shared/` hoặc sinh từ OpenAPI.

## 4. Xác thực

- Access token JWT thời hạn ngắn (đề xuất 15 phút) + Refresh token thời hạn dài (đề xuất 7 ngày), refresh token được lưu dạng hash trong DB và có cơ chế thu hồi (rotation).
- Cơ chế truyền token phía client (HttpOnly cookie hay Authorization header): **chờ PM phê duyệt** (đề xuất: refresh token trong HttpOnly cookie, access token trong memory).
- Authorization (RBAC) kiểm tra tại Backend bằng Guard.

## 5. Triển khai

- Docker image cho từng app; Nginx làm reverse proxy & TLS; chạy trên VPS.
- Môi trường: `development`, `staging`, `production` (cấu hình trong `infrastructure/environments/`).
- CI: GitHub Actions `verify.yml`. CD: `deploy.yml` (chưa kích hoạt).

## 6. Quyết định kiến trúc

Mọi thay đổi kiến trúc phải được PM phê duyệt và ghi vào `docs/management/CHANGELOG.md`.
