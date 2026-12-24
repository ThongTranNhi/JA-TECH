# JATech — Đánh giá hiện trạng & Backlog MVP (Đối chiếu Roadmap v2.0)

> **Lưu ý:** Tài liệu này đối chiếu mã nguồn thực tế tại `d:\Linh-Kien` với kế hoạch đề xuất trong `JA-TECH_Roadmap_Flowchart_v2.0.docx`. Roadmap v2.0 là kế hoạch đề xuất; tài liệu này **không** xác nhận các quyết định chờ PM duyệt hay các gate P0–P7 đã hoàn tất.

---

## 1. Tóm tắt hiện trạng repository

- **Stack thực tế đang chạy (local):** React 19 + Vite 8 + TypeScript + Tailwind CSS v4 (`package.json`, `vite.config.ts`, `src/`).
- **Trạng thái Git:** Đang có các thay đổi chưa commit ở local (`src/App.tsx`, `src/components/ProductCard.tsx`, `src/pages/CatalogPage.tsx`, `src/pages/HomePage.tsx`, `src/data/products.ts`, `src/data/catalogExpansion.ts`, `public/images/products/`, `hinh-anh/`). Nhánh `origin/main` trên GitHub đang có cấu trúc monorepo phase-0 khác (`.github`, `admin`, `assets`, `backend`, `docs`, `frontend`, `infrastructure`, `shared`, `testing`) và chưa đồng bộ với local.
- **Scripts kiểm thử hiện có:** `npm run build` (`tsc -b && vite build`), `npm run lint` (`oxlint`). Chưa có unit/integration test (Jest/Vitest) và E2E (Playwright).

---

## 2. Bảng đối chiếu hiện trạng theo Phase P0–P7

| Phase (v2.0) | Hạng mục theo Roadmap | Trạng thái thực tế | Bằng chứng cụ thể trong repo local | Ghi chú / Rủi ro |
| :--- | :--- | :--- | :--- | :--- |
| **P0** | Cấu trúc monorepo (`frontend/`, `admin/`, `backend/`, `shared/`), CI `verify.yml`, rules | **Mới có một phần** | Có `README.md`, `docs/PROJECT_STRUCTURE.md`, `.oxlintrc.json`, `.gitignore`. Chưa có `admin/`, `backend/`, `shared/`, `.github/workflows/`. | Root hiện là single Vite app; chuyển sang cấu trúc 3 app cần PM duyệt mô hình root/workspace. |
| **P1** | Chốt nghiệp vụ, Figma, ERD, Role Matrix, API contract v1, `ROUTE_REGISTRY` | **Mới có một phần** | Đã bổ sung `docs/architecture/ROUTE_REGISTRY.md` khớp `src/App.tsx`. Chưa có Figma link duyệt, ERD, OpenAPI, `API_REGISTRY.md`. | Chưa có hợp đồng API/DB để BE và FE tích hợp. |
| **P2** | Auth (đăng ký/đăng nhập/JWT/refresh), API danh mục/thương hiệu, Admin shell | **Chưa có** | `Header.tsx` có icon tài khoản nhưng chưa có màn hình/luồng `/dang-nhap`, `/dang-ky`; chưa có Backend/Admin. | Bị chặn bởi quyết định kiến trúc, Role Matrix và Backend Auth. |
| **P3** | Catalog, tìm kiếm, lọc, sắp xếp, chi tiết sản phẩm; Admin CRUD & upload WebP | **Mới có một phần** | Đã có UI demo hoàn chỉnh ở `CatalogPage.tsx`, `ProductCard.tsx`, `ProductDetailPage.tsx` với dữ liệu mẫu. Chưa có API thật và Admin CRUD/upload. | Đang dùng dữ liệu tĩnh ở `src/data/products.ts` và `src/data/catalogExpansion.ts`. |
| **P4** | Giỏ hàng, checkout COD/demo, lịch sử & theo dõi đơn hàng; Admin quản lý đơn | **Mới có một phần** | Đã có `CartPage.tsx` và `CartContext.tsx` (thêm/sửa/xóa giỏ hàng demo). Chưa có form checkout COD/demo, lịch sử đơn, Backend transaction và Admin đơn hàng. | Order status transitions & quy tắc COD/demo đang chờ PM chốt. |
| **P5** | Seed 100–150 sản phẩm WebP, Chatbot tra cứu dữ liệu thật, banner | **Mới có một phần** | Đã có ~199 sản phẩm mẫu với ảnh riêng tại `public/images/products/`. Chưa có Chatbot widget và Backend MySQL seed. | Một số ảnh hiện ở định dạng `.jpg`/`.png`/`.webp`; cần chuẩn hóa WebP nếu áp dụng pipeline Sharp. |
| **P6** | Tích hợp API thật, E2E (Playwright), responsive 390/768/1440px, UAT staging | **Chưa có** | Chưa có môi trường staging, API thật và bộ test tự động E2E/unit. | Chỉ mới kiểm tra được `tsc -b && vite build` và `oxlint`. |
| **P7** | Release từ `main`, Docker/Nginx/VPS, HTTPS, rollback, runbook | **Chưa có** | Chưa có cấu hình deploy/HTTPS/backup/rollback ở local. | Cần hoàn tất P0–P6 và PM duyệt release gate (`REL-01`). |
| **Ngoài MVP** | Build PC & kiểm tra tương thích, Ưu đãi nâng cao, Thanh toán thật, AI trả phí | **Đã có bản demo UI** | Đã có `BuildPcPage.tsx` (`/build-pc`), `DealsPage.tsx` (`/uu-dai`), `SupportPage.tsx` (`/ho-tro`) dùng dữ liệu mẫu. | Giữ nguyên trạng thái demo; không mở rộng tính năng thật khi PM chưa duyệt phạm vi bổ sung. |

---

## 3. Rủi ro chuyển đổi kiến trúc (Migration Risks)

1. **Khác biệt stack Website khách hàng:** Roadmap đề xuất **Next.js** nhưng app hiện tại là **React 19 + Vite + `react-router-dom`**. Chuyển sang Next.js sẽ ảnh hưởng toàn bộ routing (`src/App.tsx`), `useSearchParams`, asset paths và cấu trúc build.
2. **Xung đột cấu trúc Root & Git:** Thư mục gốc hiện chứa `package.json` của Vite app, trong khi `origin/main` trên GitHub đang có cấu trúc phase-0 (`frontend/`, `backend/`, `admin/`...). Không được tự ý gộp hoặc ghi đè khi chưa có chỉ thị rõ.
3. **Dữ liệu & Ảnh:** Dữ liệu sản phẩm hiện nằm hoàn toàn ở frontend (`src/data/`). Khi có Backend NestJS + MySQL/Prisma, cần tách phần seed sang Backend và giữ lớp adapter/mock theo môi trường.

---

## 4. Quyết định còn chờ PM duyệt (Không tự ý quyết)

- **Kiến trúc & Stack:** Giữ React/Vite cho Website khách hàng hay migrate sang Next.js theo Roadmap v2.0.
- **Mô hình Root & Git:** Cách xử lý giữa code local (`d:\Linh-Kien`) và nhánh `origin/main` trên GitHub; chọn mô hình root độc lập hay `pnpm workspace`.
- **Thiết kế & Hợp đồng (Gate P1):** Phê duyệt Figma Design System, ERD, Role Matrix, Order Status Transitions, danh sách thuộc tính lọc chuẩn theo danh mục và OpenAPI contract v1.
- **Dữ liệu & Hình ảnh:** Xác nhận quyền sử dụng bộ ảnh sản phẩm hiện có và phương án lưu trữ/chuyển đổi WebP.
- **Thanh toán & Phạm vi ngoài MVP:** Quy chuẩn nhãn COD/demo và việc giữ hay tách các trang ngoài MVP (`Build PC`, `Ưu đãi` nâng cao).

---

## 5. Bước tiếp theo đề xuất (Ưu tiên nhỏ nhất, an toàn)

- **Đã hoàn thành ở bước này (P0/P1 Alignment):** Lập bản đối chiếu hiện trạng & tạo `docs/architecture/ROUTE_REGISTRY.md` khớp router thực tế.
- **Đề xuất bước kế tiếp (khi PM đồng ý phạm vi FE demo trước khi có BE):**
  1. Bổ sung màn hình **Checkout COD (Demo)** gắn nhãn minh họa rõ ràng trong `CartPage.tsx` + trang **Lịch sử đơn hàng mẫu** (`/don-hang`) dùng `localStorage`.
  2. Hoặc hoàn thiện luồng **Đăng nhập / Đăng ký (Demo)** gắn với biểu tượng tài khoản trên `Header.tsx`.
