# DATABASE_CONVENTION – Quy chuẩn Cơ sở dữ liệu

## 1. Công nghệ

- MySQL 8.x, charset `utf8mb4`, collation `utf8mb4_unicode_ci`.
- ORM: Prisma. Schema: `backend/prisma/schema.prisma`.

## 2. Đặt tên

| Đối tượng | Quy chuẩn | Ví dụ |
|---|---|---|
| Table | snake_case, số nhiều | `products`, `order_items` |
| Column | snake_case | `category_id`, `created_at` |
| Primary key | `id` | `id` |
| Foreign key | `<table số ít>_id` | `product_id` |
| Index | `idx_<table>_<columns>` | `idx_products_category_id` |
| Unique | `uq_<table>_<columns>` | `uq_users_email` |
| Prisma model | PascalCase số ít + `@@map` | `model OrderItem { ... @@map("order_items") }` |
| Prisma field | camelCase + `@map` | `createdAt DateTime @map("created_at")` |

## 3. Cột bắt buộc

- `id`, `created_at`, `updated_at` cho mọi bảng nghiệp vụ.
- `deleted_at` (nullable) cho bảng cần soft delete (products, users, orders...).
- Tiền tệ: `DECIMAL(15,0)` hoặc `BIGINT` (VND) – không dùng FLOAT/DOUBLE.

## 4. Khóa chính

Người phụ trách Backend đã chốt tại CP-02 dùng `BIGINT UNSIGNED AUTO_INCREMENT` cho khóa chính nội bộ. Khóa ngoại tham chiếu dùng `BIGINT UNSIGNED` cùng kiểu với khóa chính. Trong Prisma, dùng `BigInt @db.UnsignedBigInt` và chỉ thêm `@default(autoincrement())` cho khóa chính. Dùng mã công khai hoặc slug riêng khi cần định danh tài nguyên qua API.

## 5. Migration

- Chỉ tạo migration bằng `npx prisma migrate dev --name <snake_case_description>` tại môi trường phát triển.
- Không sửa migration đã merge vào `develop`; tạo migration mới để thay đổi.
- Production chỉ dùng `prisma migrate deploy`, **chỉ khi có phê duyệt**.
- Không `migrate reset`, `db push --force-reset` trên bất kỳ DB dùng chung nào.
- Mỗi migration phải được review trong PR và ghi ảnh hưởng tới DB.

## 6. Seed

- Script seed trong `backend/prisma/seed/`, chỉ cho development/staging.
- Không chứa dữ liệu thật hoặc mật khẩu thật.

## 7. Bảo mật & toàn vẹn

- Mật khẩu: hash bcrypt/argon2, không lưu plaintext.
- Refresh token: lưu hash.
- Không lưu ảnh Base64 – chỉ lưu đường dẫn ([IMAGE_RULES](../rules/IMAGE_RULES.md)).
- Dùng transaction cho thao tác nhiều bảng (đặt hàng, trừ tồn kho).
- Backup định kỳ: `infrastructure/backup/`.

## 8. Tài liệu

- ERD và mô tả bảng: `docs/database/` (cập nhật cùng migration).
