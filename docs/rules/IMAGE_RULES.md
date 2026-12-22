# IMAGE_RULES – Quy tắc hình ảnh

## 1. Định dạng

- Toàn bộ ảnh sản phẩm, thumbnail, banner và hình ảnh nội dung sử dụng **WebP**.
- JPG và PNG được chuyển sang WebP (qua **Sharp** tại Backend) trước khi lưu vào hệ thống.
- Ngoại lệ đã thống nhất: logo vector (`.svg`), favicon (`.ico`/`.png`), icon hệ thống dạng SVG. Ngoại lệ mới phải được PM phê duyệt và ghi vào mục 7.

## 2. Đặt tên

- kebab-case, không dấu, không khoảng trắng, không ký tự đặc biệt.
- Mẫu ảnh sản phẩm: `<brand>-<model>-<variant>.webp`, ví dụ `msi-mag-b760m-mortar-front.webp`.
- Ảnh do người dùng tải lên: Backend tự sinh tên duy nhất (slug + hash/UUID), không dùng tên gốc từ client.

## 3. Upload & kiểm tra

- Chỉ chấp nhận MIME: `image/jpeg`, `image/png`, `image/webp`.
- Kiểm tra cả **MIME khai báo** và **nội dung thật** của file (magic bytes / Sharp metadata).
- Giới hạn dung lượng tối đa cấu hình qua biến môi trường (đề xuất mặc định 5 MB).
- Giới hạn kích thước tối đa (đề xuất 4000×4000 px); loại bỏ metadata EXIF.
- Toàn bộ xử lý nằm trong module `backend/src/modules/uploads/`.

## 4. Biến thể & thumbnail (đề xuất, chờ UI/UX Designer chốt)

| Biến thể | Kích thước tối đa | Dùng cho |
|---|---|---|
| `thumb` | 300×300 | Danh sách, giỏ hàng |
| `medium` | 800×800 | Trang chi tiết |
| `large` | 1600×1600 | Phóng to / zoom |
| `banner` | 1920×600 | Banner trang chủ |

Chất lượng WebP đề xuất: 80.

## 5. Lưu trữ

- **Không lưu ảnh Base64 trực tiếp trong Database.** Database chỉ lưu đường dẫn tương đối / key lưu trữ.
- File ảnh lưu trên storage (thư mục upload trên VPS hoặc Object Storage – chờ PM quyết định).
- URL công khai được ghép từ `MEDIA_BASE_URL` (biến môi trường).

## 6. Sử dụng trong code

- Không hardcode đường dẫn ảnh rải rác. Dùng hằng số/hàm tiện ích tập trung (ví dụ `frontend/src/constants/image.constants.ts`, `buildImageUrl()`).
- Ảnh tĩnh của giao diện: `frontend/public/images/`. Ảnh gốc/nguồn thiết kế: `assets/`.
- Luôn có `alt` mô tả; dùng ảnh placeholder trong `assets/placeholders/` khi ảnh lỗi.
- Frontend dùng `next/image` để tối ưu tải ảnh.

## 7. Danh sách ngoại lệ đã thống nhất

| Tài nguyên | Định dạng | Lý do |
|---|---|---|
| Logo | SVG | Vector, cần sắc nét mọi kích thước |
| Favicon | ICO/PNG | Yêu cầu trình duyệt |
