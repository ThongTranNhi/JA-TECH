# Route Registry — Website Khách Hàng JATech (Local Vite App)

> **Nguồn sự thật:** Đối chiếu trực tiếp với `src/App.tsx` (React Router v7).  
> **Trạng thái tích hợp:** Toàn bộ route hiện đang dùng dữ liệu mẫu ở frontend (`src/data/`), chưa kết nối Backend `/api/v1`.

| App | Route | Component | Quyền truy cập | Query Params | Dữ liệu / Endpoint phụ thuộc | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Website | `/` | `HomePage` | Public | — | `PRODUCTS` (demo), `SHOP_ENTRIES` | Đã có (Demo) |
| Website | `/linh-kien-pc` | `CatalogPage` (`mode="pc-parts"`) | Public | `category`, `need`, `q` | `PRODUCTS`, `CATEGORIES`, `NEEDS` (demo) | Đã có (Demo) |
| Website | `/laptop-phu-kien` | `CatalogPage` (`mode="laptop-accessories"`) | Public | `category`, `need`, `group`, `q` | `PRODUCTS`, `CATEGORIES`, `NEEDS` (demo) | Đã có (Demo) |
| Website | `/tim-kiem` | `CatalogPage` (`mode="search"`) | Public | `q`, `category`, `need` | `PRODUCTS` (demo) | Đã có (Demo) |
| Website | `/uu-dai` | `DealsPage` | Public | — | `PRODUCTS` lọc theo `originalPrice` / `deal` (demo) | Đã có (Demo) |
| Website | `/san-pham/:id` | `ProductDetailPage` | Public | — | `PRODUCTS` theo `id` (demo) | Đã có (Demo) |
| Website | `/build-pc` | `BuildPcPage` | Public | — | `buildPc.ts`, `PRODUCTS` (Ngoài MVP — bản demo) | Đã có (Demo ngoài MVP) |
| Website | `/gio-hang` | `CartPage` | Public | — | `CartContext` (`localStorage` demo) | Đã có (Giỏ hàng demo, chưa có checkout) |
| Website | `/ho-tro` | `SupportPage` | Public | — | Nội dung tĩnh & form minh họa | Đã có (Demo) |
| Website | `*` | `Navigate to="/"` | Public | — | Redirect về trang chủ | Đã có |

## Route MVP theo Roadmap v2.0 chưa triển khai
- `/dang-nhap`, `/dang-ky`, `/tai-khoan` (Auth — `FE-03`, chờ hợp đồng API `BE-03` hoặc duyệt UI demo).
- `/thanh-toan` (Checkout COD/demo — `FE-07`, chờ duyệt quy chuẩn COD/demo & order state).
- `/don-hang`, `/don-hang/:id` (Lịch sử & theo dõi đơn — `FE-07`, chờ `BE-06`).
- Admin routes (`/admin/*` — `FE-04`, `FE-06`, `FE-08`, chưa có app `admin/` ở local).
