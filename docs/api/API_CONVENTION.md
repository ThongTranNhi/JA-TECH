# API_CONVENTION – Quy chuẩn REST API

## 1. Nguồn chính thức

- **Swagger/OpenAPI** do Backend sinh ra tại `GET /api/docs` (UI) và `GET /api/docs-json` (JSON) là hợp đồng chính thức.
- `API_REGISTRY.md` là danh mục tra cứu nhanh, phải cập nhật cùng lúc với code.

## 2. URL

- Base: `/api/v1`.
- Resource danh từ số nhiều, kebab-case: `/api/v1/products`, `/api/v1/audit-logs`.
- Lồng tối đa 1 cấp: `/api/v1/orders/{orderId}/items`.
- Hành động không phải CRUD: động từ sau resource: `POST /api/v1/orders/{id}/cancel`.
- Endpoint quản trị: `/api/v1/admin/<resource>` (yêu cầu role phù hợp).

## 3. HTTP Method

| Method | Mục đích | Mã thành công |
|---|---|---|
| GET | Lấy dữ liệu | 200 |
| POST | Tạo mới / hành động | 201 / 200 |
| PATCH | Cập nhật một phần | 200 |
| PUT | Thay thế toàn bộ (hạn chế) | 200 |
| DELETE | Xóa (ưu tiên soft delete) | 204 |

## 4. Định dạng Response

Thành công:

```json
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "pageSize": 20, "total": 125, "totalPages": 7 }
}
```

Lỗi:

```json
{
  "success": false,
  "error": {
    "code": "PRODUCT_NOT_FOUND",
    "message": "Product not found",
    "details": []
  },
  "timestamp": "2026-01-01T00:00:00.000Z",
  "path": "/api/v1/products/123"
}
```

- `meta` chỉ có ở danh sách có phân trang.
- `error.code`: UPPER_SNAKE_CASE, ổn định để client xử lý.
- Thống nhất qua `TransformResponseInterceptor` và `HttpExceptionFilter` (Backend).

## 5. Mã lỗi HTTP

`400` dữ liệu không hợp lệ · `401` chưa xác thực · `403` không đủ quyền · `404` không tìm thấy · `409` xung đột (trùng, hết hàng) · `422` vi phạm nghiệp vụ · `429` quá giới hạn · `500` lỗi hệ thống (không lộ stack trace).

## 6. Phân trang, lọc, sắp xếp

- `?page=1&pageSize=20` (pageSize tối đa 100).
- `?sortBy=price&sortOrder=asc`.
- Lọc: `?categoryId=...&brandId=...&minPrice=...&maxPrice=...`.
- Tìm kiếm: `?q=keyword`.

## 7. Dữ liệu

- JSON field: camelCase.
- Thời gian: ISO 8601 UTC.
- Tiền tệ: số nguyên VND (không dùng số thực).
- ID: theo quyết định trong DATABASE_CONVENTION.

## 8. Xác thực

- `Authorization: Bearer <accessToken>`.
- Refresh: `POST /api/v1/auth/refresh`.
- Mọi endpoint cần xác thực phải khai báo `@ApiBearerAuth()` trong Swagger.

## 9. Versioning

- Thay đổi phá vỡ tương thích → version mới (`/api/v2`) hoặc được PM phê duyệt.
- Không đổi tên/xóa field đang dùng khi chưa thông báo Frontend/Admin.
