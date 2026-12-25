# API_REGISTRY – Danh mục Endpoint

> Cập nhật file này **mỗi khi** thêm, sửa hoặc xóa endpoint. Nguồn chính thức vẫn là Swagger (`/api/docs`).
> Trạng thái: `planned` (dự kiến) · `in-progress` · `done` · `deprecated`.

| Module | Method | Endpoint | Auth | Role | Mô tả | Trạng thái | Owner |
|---|---|---|---|---|---|---|---|
| system | GET | `/api/v1/health` | Không | — | Kiểm tra trạng thái dịch vụ (scaffold Phase 0) | done | — |
| system | GET | `/api/docs` | Không | — | Swagger UI | done | — |
| inventory | GET | `/api/v1/admin/inventory` | Có (JWT) | STAFF, ADMIN | Danh sách tồn kho phân trang cho sản phẩm chưa xóa mềm, hỗ trợ lọc `lowStock` | done | — |
| inventory | GET | `/api/v1/admin/inventory/:productId/logs` | Có (JWT) | STAFF, ADMIN | Lịch sử biến động tồn kho phân trang (`createdAt DESC, id DESC`) | done | — |
| inventory | PATCH | `/api/v1/admin/inventory/:productId/adjust` | Có (JWT) | STAFF, ADMIN | Điều chỉnh tồn kho thủ công (`RESTOCK`, `ADJUSTMENT`) trong transaction và ghi 1 log | done | — |
| cart | GET | `/api/v1/cart` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Đọc giỏ hàng của người dùng hiện tại với giá và tồn kho trực tiếp từ DB (không tạo bản ghi nếu rỗng) | done | — |
| cart | POST | `/api/v1/cart/items` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Thêm dòng sản phẩm (201) hoặc cộng dồn số lượng vào dòng đã có (200) | done | — |
| cart | PATCH | `/api/v1/cart/items/:productId` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Cập nhật số lượng tuyệt đối của một dòng trong giỏ | done | — |
| cart | DELETE | `/api/v1/cart/items/:productId` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Xóa một dòng khỏi giỏ (idempotent 204 rỗng) | done | — |
| cart | DELETE | `/api/v1/cart` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Xóa toàn bộ các dòng trong giỏ (idempotent 204 rỗng) | done | — |
| orders | POST | `/api/v1/orders` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Đặt hàng idempotent từ giỏ hiện tại (header `Idempotency-Key` bắt buộc, `COD`/`DEMO_ONLINE`) | done | — |
| orders | GET | `/api/v1/orders` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Danh sách đơn hàng của người dùng hiện tại, phân trang | done | — |
| orders | GET | `/api/v1/orders/:orderCode` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Chi tiết đơn hàng của người dùng hiện tại (404 nếu không thuộc sở hữu) | done | — |
| orders | POST | `/api/v1/orders/:orderCode/cancel` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Hủy đơn `PENDING` và hoàn tồn kho atomic đúng một lần | done | — |
| orders | POST | `/api/v1/orders/:orderCode/demo-pay` | Có (JWT) | CUSTOMER, STAFF, ADMIN | Mô phỏng thanh toán cho đơn `DEMO_ONLINE` chưa thanh toán (`DEMO_PAID`) | done | — |
| orders | GET | `/api/v1/admin/orders` | Có (JWT) | STAFF, ADMIN | Danh sách đơn hàng chưa xóa mềm, phân trang và lọc theo `status` | done | — |
| orders | GET | `/api/v1/admin/orders/:orderCode` | Có (JWT) | STAFF, ADMIN | Chi tiết đơn hàng chưa xóa mềm gồm snapshot và lịch sử trạng thái | done | — |
| orders | PATCH | `/api/v1/admin/orders/:orderCode/status` | Có (JWT) | STAFF, ADMIN | Chuyển trạng thái đơn theo state machine (`422 INVALID_STATUS_TRANSITION`, hoàn tồn khi `CANCELLED`, `COD → PAID` khi `DELIVERED`) | done | — |
| banners | GET | `/api/v1/banners` | Không | — | Danh sách banner đang bật trong khoảng `[startsAt, endsAt)`, hỗ trợ lọc `position` | done | — |
| banners | GET | `/api/v1/admin/banners` | Có (JWT) | STAFF, ADMIN | Danh sách banner phân trang cho quản trị | done | — |
| banners | POST | `/api/v1/admin/banners` | Có (JWT) | STAFF, ADMIN | Tạo banner mới từ `storageKey` đã có `banner.webp`, validate `linkUrl` và ghi audit log | done | — |
| banners | PATCH | `/api/v1/admin/banners/:id` | Có (JWT) | STAFF, ADMIN | Cập nhật banner, validate khoảng thời gian gộp `[startsAt, endsAt)` và ghi audit log | done | — |
| banners | DELETE | `/api/v1/admin/banners/:id` | Có (JWT) | STAFF, ADMIN | Xóa banner (204 rỗng, giữ tệp WebP dùng chung) và ghi audit log | done | — |
| reports | GET | `/api/v1/admin/reports/overview` | Có (JWT) | STAFF, ADMIN | Tổng quan số sản phẩm, tồn thấp, đơn theo trạng thái và số khách hàng `CUSTOMER` | done | — |
| reports | GET | `/api/v1/admin/reports/revenue` | Có (JWT) | STAFF, ADMIN | Doanh thu theo ngày UTC cho đơn `COD` đã `DELIVERED`/`PAID` chưa xóa mềm | done | — |
| audit-logs | GET | `/api/v1/admin/audit-logs` | Có (JWT) | ADMIN | Tra cứu nhật ký thao tác quản trị phân trang, lọc `actorId`/`action`/`entityType`/`entityId` | done | — |
| chatbot | POST | `/api/v1/chatbot/query` | Không | — | Chatbot tìm kiếm catalog grounded trên dữ liệu MySQL thật (`PRODUCT_SEARCH`, `NEEDS_CLARIFICATION`, `BUILD_PC_UNSUPPORTED`) | done | — |

## Ghi chú

- Phase 0 chưa triển khai endpoint nghiệp vụ.
- Endpoint mới phải tuân thủ [API_CONVENTION.md](API_CONVENTION.md).
