# API_REGISTRY – Danh mục Endpoint

> Cập nhật file này **mỗi khi** thêm, sửa hoặc xóa endpoint. Nguồn chính thức vẫn là Swagger (`/api/docs`).
> Trạng thái: `planned` (dự kiến) · `in-progress` · `done` · `deprecated`.

| Module | Method | Endpoint | Auth | Role | Mô tả | Trạng thái | Owner |
|---|---|---|---|---|---|---|---|
| system | GET | `/api/v1/health` | Không | — | Kiểm tra trạng thái dịch vụ (scaffold Phase 0) | done | — |
| system | GET | `/api/docs` | Không | — | Swagger UI | done | — |

## Ghi chú

- Phase 0 chưa triển khai endpoint nghiệp vụ.
- Endpoint mới phải tuân thủ [API_CONVENTION.md](API_CONVENTION.md).
