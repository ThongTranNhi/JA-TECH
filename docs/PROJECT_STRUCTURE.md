# Hướng dẫn cấu trúc mã nguồn JATech

Tài liệu này giúp thành viên mới nhanh chóng xác định vị trí mã nguồn cần chỉnh sửa và nắm rõ quy ước đặt tên của dự án.

## Bản đồ mã nguồn (`src/`)

| Thư mục / File | Vai trò | Khi nào cần sửa? |
| --- | --- | --- |
| `src/main.tsx` | Entry point khởi tạo React và nạp `src/styles/global.css`. | Hiếm khi cần sửa, trừ khi thêm provider toàn cục cấp cao nhất. |
| `src/App.tsx` | Khai báo `BrowserRouter`, `CartProvider`, `Header`, `Footer` và toàn bộ `Routes`. | Khi thêm trang mới hoặc thay đổi đường dẫn (route). |
| `src/styles/global.css` | Nạp Tailwind CSS, font chữ, biến CSS màu sắc, focus ring và `prefers-reduced-motion`. | Khi điều chỉnh token màu sắc, font chữ hoặc style toàn cục. |
| `src/components/` | Thành phần giao diện dùng lại across nhiều trang (`Header.tsx`, `Footer.tsx`, `ProductCard.tsx`, `ToastContainer.tsx`). | Khi cập nhật thanh điều hướng, chân trang hoặc thẻ sản phẩm chung. |
| `src/pages/` | Các trang chính gắn trực tiếp với từng route (`HomePage.tsx`, `CatalogPage.tsx`, `DealsPage.tsx`, `ProductDetailPage.tsx`, `BuildPcPage.tsx`, `CartPage.tsx`, `SupportPage.tsx`). | Khi thay đổi bố cục hoặc luồng tương tác của một trang cụ thể. |
| `src/context/CartContext.tsx` | Quản lý state giỏ hàng, lưu trữ `localStorage` và thông báo toast. | Khi mở rộng logic giỏ hàng (ví dụ: thêm mã giảm giá mẫu). |
| `src/hooks/useCart.ts` | Custom hook truy cập `CartContext`. | Khi cần dùng trạng thái giỏ hàng trong component mới. |
| `src/data/products.ts` | Dữ liệu mẫu của 11 danh mục, 6 nhu cầu và danh sách sản phẩm demo. | Khi thêm/sửa sản phẩm mẫu, thông số hoặc danh mục. |
| `src/data/buildPc.ts` | Dữ liệu linh kiện Build PC, cấu hình gợi ý (`BUILD_PRESETS`) và hàm kiểm tra tương thích (`checkBuildCompatibility`). | Khi thêm linh kiện Build PC hoặc bổ sung quy tắc kiểm tra tương thích. |
| `src/utils/format.ts` | Hàm `formatVnd` và `calcDiscountPercent`. | Khi cần thêm hàm tiện ích định dạng dữ liệu dùng chung. |

## Tài nguyên tĩnh (`public/`)

- `public/images/`: Chứa toàn bộ ảnh sản phẩm và ảnh minh họa đang sử dụng trong ứng dụng (`hero-workspace.jpg`, `build-pc-showcase.jpg`, `laptop-studio.jpg`, `pc-components.jpg`, `smart-wearables.jpg`). Khi tham chiếu trong code, dùng đường dẫn bắt đầu bằng `/images/...`.

## Quy ước đặt tên

1. **Trang (Pages)**: Đặt theo mẫu `<TenTrang>Page.tsx` bằng `PascalCase` (ví dụ: `BuildPcPage.tsx`, `CartPage.tsx`).
2. **Component**: Đặt bằng `PascalCase` thể hiện đúng vai trò giao diện (ví dụ: `ProductCard.tsx`, `ToastContainer.tsx`).
3. **Hooks**: Đặt theo mẫu `use<TenHook>.ts` bằng `camelCase` (ví dụ: `useCart.ts`).
4. **Dữ liệu & Tiện ích**: Đặt bằng `camelCase` mô tả đúng nội dung (ví dụ: `products.ts`, `buildPc.ts`, `format.ts`).

## File mặc định từ template Vite được giữ nguyên

Một số file từ template khởi tạo ban đầu của Vite vẫn được giữ nguyên vị trí để tránh xóa nhầm tài nguyên chưa xác minh:
- `src/App.css`
- `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`
- `public/favicon.svg`, `public/icons.svg`
- Các file cấu hình gốc: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `.oxlintrc.json`, `.gitignore`.
