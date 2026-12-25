# JA-TECH — Kế hoạch Triển khai Backend theo Checkpoint (`CP-01` → `CP-17`)

> **Cơ sở:** [JA-TECH_Roadmap_Flowchart_v2.0.docx](file:///D:/JATHONG/web-linh-kien-may-tinh/JA-TECH/JA-TECH_Roadmap_Flowchart_v2.0.docx), [ARCHITECTURE.md](file:///D:/JATHONG/web-linh-kien-may-tinh/JA-TECH/docs/architecture/ARCHITECTURE.md), [API_CONVENTION.md](file:///D:/JATHONG/web-linh-kien-may-tinh/JA-TECH/docs/api/API_CONVENTION.md), [DATABASE_CONVENTION.md](file:///D:/JATHONG/web-linh-kien-may-tinh/JA-TECH/docs/database/DATABASE_CONVENTION.md), [IMAGE_RULES.md](file:///D:/JATHONG/web-linh-kien-may-tinh/JA-TECH/docs/rules/IMAGE_RULES.md), [AGENTS.md](file:///D:/JATHONG/web-linh-kien-may-tinh/JA-TECH/backend/AGENTS.md).
> **Nguyên tắc chạy Checkpoint:** Xong 1 checkpoint → chạy verify tối giản (`typecheck` / `build` / smoke endpoint) → báo bạn duyệt (HITL) → rồi mới qua checkpoint kế tiếp (hoặc commit khi bạn cho phép).

---

## 1. Quy ước kỹ thuật đã chốt

| Hạng mục | Quyết định |
|---|---|
| **Stack** | NestJS 11 + TypeScript + MySQL 8.4 + Prisma 6.15 + `npm` |
| **Primary Key & Tiền tệ** | `BIGINT UNSIGNED AUTO_INCREMENT` + cột `code`/`slug` công khai (`BigInt` → `string` khi JSON); tiền VND `DECIMAL(15,0)` |
| **RBAC (3 role)** | `CUSTOMER`, `STAFF`, `ADMIN` |
| **Order & Payment** | `PENDING → CONFIRMED → SHIPPING → DELIVERED` (`CANCELLED` từ `PENDING`/`CONFIRMED`); `COD` / `DEMO_ONLINE` (`UNPAID`/`DEMO_PAID`/`PAID`/`VOID`) |
| **Banners & Ảnh** | Thêm module `banners/`; **Sharp → WebP** (4 biến thể), lưu local `./storage/uploads` serve qua `/media` |
| **Ngoài MVP** | `pc-builder`, `compatibility`, `promotions`, `warranties` (giữ folder rỗng, schema mở sẵn) |

---

## 2. Sơ đồ tham chiếu nhanh (ERD đề xuất 18 bảng & Order State Machine)

```mermaid
erDiagram
    roles ||--o{ users : assigns
    users ||--o{ refresh_tokens : owns
    users ||--o| carts : has
    users ||--o{ orders : places
    users ||--o{ audit_logs : performs

    categories ||--o{ categories : parent_of
    categories ||--o{ products : contains
    categories ||--o{ spec_definitions : defines
    brands ||--o{ products : manufactures

    products ||--o{ product_images : has
    products ||--o{ product_specs : has
    spec_definitions ||--o{ product_specs : types
    products ||--|| inventory : tracks
    inventory ||--o{ inventory_logs : records

    carts ||--o{ cart_items : contains
    products ||--o{ cart_items : referenced_by

    orders ||--o{ order_items : contains
    products ||--o{ order_items : snapshot_of
    orders ||--o{ order_status_history : logs
```

```mermaid
stateDiagram-v2
    [*] --> PENDING : Checkout thanh cong (tru ton kho atomic)
    PENDING --> CONFIRMED : STAFF / ADMIN xac nhan
    PENDING --> CANCELLED : CUSTOMER / STAFF / ADMIN huy (hoan ton kho)
    CONFIRMED --> SHIPPING : STAFF / ADMIN giao van chuyen
    CONFIRMED --> CANCELLED : STAFF / ADMIN huy (hoan ton kho)
    SHIPPING --> DELIVERED : STAFF / ADMIN hoan tat (COD -> PAID)
    DELIVERED --> [*]
    CANCELLED --> [*]
```

---

## 3. Bảng tổng quan 17 Checkpoint (`CP-01` → `CP-17`)

| CP | Thuộc Task | Phase | Tên Checkpoint | HITL đặc biệt |
|---|---|---|---|---|
| **CP-01** | BE-02 | P1 | Core HTTP Envelope, BigInt Serializer & PrismaModule | Sửa `shared/enums/` |
| **CP-02** | BE-02 | P1 | Prisma schema MVP, migration đầu tiên và ERD/Registry | Duyệt phạm vi schema, chạy migrate dev và cập nhật `docs/` |
| **CP-03** | BE-03 | P2 | Roles & Users cơ bản + Seed Role/Tài khoản dev | Chạy seed dev |
| **CP-04** | BE-03 | P2 | Auth (JWT + Refresh Rotation) & RBAC/Ownership Guards | Cài package JWT/Passport/bcrypt |
| **CP-05** | BE-04 | P2 | Categories & Brands API + Seed 9 danh mục nền | — |
| **CP-06** | BE-05 | P3 | Typed Specifications (định nghĩa & giá trị lọc theo danh mục) | — |
| **CP-07** | BE-05 | P3 | Uploads Sharp → WebP & Static `/media` | Cài `sharp`, `@nestjs/serve-static` |
| **CP-08** | BE-05 | P3 | Products CRUD & Public Catalog (Search / Filter động / Sort / Page) | — |
| **CP-09** | BE-05 | P3 | Inventory Management (Tồn kho không âm & `inventory_logs`) | — |
| **CP-10** | BE-06 | P4 | Cart Module (tính tạm tính từ giá DB thật) | — |
| **CP-11** | BE-06 | P4 | Checkout COD/Demo & Customer Orders (Transaction + Atomic Stock + Idempotency) | — |
| **CP-12** | BE-07 | P4 | Admin Orders State Machine & Hoàn tồn kho khi hủy | — |
| **CP-13** | BE-07 | P4 | Banners, Reports Dashboard & Audit Logs | Tạo module mới `banners/` |
| **CP-14** | BE-08 | P5 | Seed 100–150 sản phẩm giả lập (Idempotent) | Chạy seed đầy đủ (Dev) |
| **CP-15** | BE-08 | P5 | Chatbot Grounded Search (truy vấn MySQL thật, không bịa) | — |
| **CP-16** | BE-09 | P6 | Security Hardening (`helmet`/rate limit) & Full Test Suite | Cài `helmet`, `@nestjs/throttler` + chạy full test |
| **CP-17** | BE-10 | P7 | Production Release Prep (Dockerfile, Nginx, Backup/Rollback Runbook) | Sửa `infrastructure/` (nếu cần) |

### Tiến độ đã xác minh

| Checkpoint | Code | Kiểm thử | Nghiệm thu |
|---|---|---|---|
| CP-01 | Đã triển khai tại working tree nhánh `feature/cp-01-core-http-prisma`, trên HEAD `e977134` | Lint, typecheck, build, unit 9/9, HTTP E2E 8/8 và Prisma generate đạt. Bản build trả health 200, chạy `SELECT 1` trên MySQL dev local và đóng app thành công. | Người phụ trách Backend đã nghiệm thu phạm vi CP-01. Code chưa commit, CI GitHub chưa xác minh. `shared/enums/` đã để ngoài phạm vi bàn giao. |
| CP-02 | Đã triển khai schema 18 bảng, migration `20261222093839_init_mvp_schema` và ERD trong working tree. | Migration đạt trên MySQL cô lập, không còn migration chờ và không lệch schema. Prisma validate/generate, lint, typecheck, build, unit 9/9, E2E 8/8 và health với MySQL dev đều đạt. ERD đã đối chiếu, hash schema và migration giữ nguyên sau khi sửa tài liệu. | Người phụ trách Backend đã nghiệm thu và chốt `BIGINT UNSIGNED`. Thay đổi chưa commit, CI GitHub chưa xác minh. |
| CP-03 | Đã triển khai Roles/Users nội bộ, seed ba role và lệnh integration tự dựng MySQL tạm. Các route quản trị và seed tài khoản dev chuyển sang CP-04. | Unit 19/19, E2E 9/9, MySQL integration 3/3, lint, typecheck và build đạt. Seed hai lần không trùng. Năm route admin trả 404 ở lượt xác minh trước. Schema và migration CP-02 giữ nguyên. | Người phụ trách Backend đã nghiệm thu. Thay đổi hiện nằm trong working tree, CI GitHub chưa xác minh. |
| CP-04 | Đã triển khai Auth/RBAC, hồ sơ cá nhân và năm route admin trong working tree. Logout thu hồi refresh token, access JWT hết hạn tự nhiên theo quyết định của người phụ trách Backend. | Lint, typecheck, build, unit 25/25, E2E 12/12, MySQL integration 4/4 đạt. Xác minh độc lập biên 72/73 byte UTF-8, startup thiếu secret, refresh đồng thời, logout, access JWT hết hạn và quyền admin. | Người phụ trách Backend đã nghiệm thu phạm vi CP-04. |
| CP-05 | Đã triển khai Categories/Brands public và quản trị, cây danh mục, soft delete và seed 9 danh mục, 12 thương hiệu. Schema và migration giữ nguyên. | Lint, typecheck, build, unit 28/28, E2E 14/14 và MySQL integration 5/5 đạt khi chạy riêng. Seed hai lần, ID biên, quyền và hai ca đồng thời đã xác minh độc lập. Một lượt integration song song vượt timeout 5 giây. | Người phụ trách Backend đã nghiệm thu phạm vi CP-05. |
| CP-06 | Đã triển khai Typed Specifications, API bộ lọc public và CRUD quản trị. Giới hạn ENUM đếm Unicode code point sau khi trim. | POST/PATCH nhận 255 emoji và trả 400 ở 256. Unit 32/32, E2E 16/16, MySQL integration 13/13, lint, typecheck và build đạt. Lượt tuần tự cuối không tái hiện ECONNRESET ở CP-05. Schema và migration giữ nguyên. | Người phụ trách Backend đã nghiệm thu phạm vi CP-06. |
| CP-07 | Đã triển khai upload JPEG/PNG/WebP, bốn biến thể WebP và route `/media` dùng storage local. Đã sửa khóa lưu trữ ở biên cắt slug. | Unit 36/36, E2E 20/20, lint, typecheck và build đạt. Kiểm tra độc lập tên file gây lỗi cho upload 201 và cả bốn URL trả 200. Test xác thực HTTP dùng user giả lập, chưa chạy MySQL integration ở lượt cuối. | Người phụ trách Backend đã nghiệm thu phạm vi dev/test. |
| CP-08 | Đã triển khai Products CRUD và Public Catalog. Đã sửa lọc đủ bốn kiểu spec, kiểm tra spec giữ lại khi đổi danh mục và tính tồn khả dụng sau giữ chỗ. Runner tách DB ID biên CP-03. | MySQL tạm chạy tuần tự đạt 20/20, gồm CP-08 7/7, CP-05 1/1 và CP-03 3/3 trên DB riêng. CP-05 không tái hiện `ECONNRESET`. Lượt chạy song song bị timeout 5 giây tại `beforeAll` của CP-05. Lint, typecheck, build đạt. Schema và migration giữ nguyên. | Người phụ trách Backend đã nghiệm thu. |
| CP-09 | Đã triển khai API Inventory cho STAFF/ADMIN, điều chỉnh tồn và ghi log cùng transaction, export service trừ/hoàn tồn. Đã sửa hook kiểm thử để chỉ chạy DDL trên fixture đã xác minh. | Unit 50/50 và MySQL integration 27/27, gồm CP-09 7/7, CP-05 1/1 và CP-08 7/7. Kiểm tra độc lập cả hai nhánh thiếu cấu hình và sai fixture đều dừng trước khi khởi động app hoặc chạy DDL. Hai ca rollback đạt. Schema và migration giữ nguyên. | Người phụ trách Backend đã nghiệm thu. |
| CP-10 | Đã triển khai Cart với giá và tồn đọc trực tiếp từ DB. Đã sửa deadlock khi hai tài khoản khác nhau thêm hàng đồng thời vào giỏ mới hoặc giỏ rỗng. | Unit 54/54 và MySQL integration 33/33, gồm CP-10 6/6, CP-08 7/7, CP-09 7/7. Hai ca cạnh tranh được tái kiểm tra độc lập, đều trả 201/201 và mỗi tài khoản có đúng một giỏ, một dòng. | Người phụ trách Backend đã nghiệm thu. |
| CP-11 | Đã triển khai checkout COD/Demo, idempotency, snapshot đơn, API theo chủ đơn và hủy hoàn tồn. | Codex chạy lại MySQL integration 41/41, gồm CP-11 8/8. Đã xác minh rollback sau lỗi ghi log sản phẩm thứ hai và checkout trả 409 khi tồn khả dụng giảm. E2E 28/28 ở lượt trước. | Người phụ trách Backend đã đồng ý chuyển sang CP-12. |
| CP-12 | Đã triển khai API quản trị đơn, chuyển trạng thái, cập nhật thanh toán COD và hoàn tồn khi hủy, gồm sản phẩm đã xóa mềm. | MySQL integration 46/46, gồm CP-12 5/5 và CP-11 8/8. Đã xác minh quyền, giao COD chuyển PAID, hủy đồng thời chỉ hoàn tồn một lần và rollback khi ghi log hoàn tồn thứ hai lỗi. Unit 61/61, E2E 30/30, lint, typecheck và build đạt. | Người phụ trách Backend đã nghiệm thu. |
| CP-13 | Đã triển khai Banners, Reports và audit cùng transaction cho các thao tác quản trị trong phạm vi. | MySQL integration 49/49, gồm CP-13 3/3 và hồi quy CP-08 đến CP-12. Đã xác minh rollback audit, validation banner, hai admin cập nhật cùng user và doanh thu đúng ngày UTC trên session có ngày địa phương khác. | Người phụ trách Backend đã nghiệm thu. |
| CP-14 | Đã triển khai seed catalog 135 sản phẩm, 36 định nghĩa spec, 3 banner và ảnh WebP. Đã sửa nhận diện banner khi đổi tên và khôi phục biến thể ảnh mẫu bị thiếu. | MySQL integration mặc định 49/49. Kiểm tra độc lập seed lại sau khi đổi tiêu đề và xóa ảnh mẫu vẫn có 135 sản phẩm, 3 banner và đúng ID banner. URL ảnh sản phẩm và banner chuyển từ 404 sang 200 WebP. | Người phụ trách Backend đã nghiệm thu. |
| CP-15 | Đã triển khai Chatbot Grounded Search qua ProductsService. Parser hỏi lại khi cận giá lặp, mâu thuẫn hoặc thiếu dữ kiện. Đã sửa sắp ID số của CP-06. | Unit 84/84, E2E 34/34, MySQL integration 50/50. Đã xác minh cận lặp không gọi catalog và một cận trên kết hợp một cận dưới vẫn tìm đúng sản phẩm. | Người phụ trách Backend đã nghiệm thu. |
| CP-16 | Đã triển khai Helmet, giới hạn request theo phạm vi auth/checkout/chatbot, log lỗi theo danh sách trường cho phép và bỏ query string khỏi `path` trong response lỗi. | Unit 86/86, E2E 36/36, MySQL integration 50/50. Đã kiểm tra HTTP cả hai nhánh 500 và kiểm tra Chrome với Swagger, WebP khác origin, refresh/logout. GitHub Actions chưa xác minh. | Người phụ trách Backend đã nghiệm thu local. |
| CP-17 | Đã hoàn tất Dockerfile nhiều stage, .dockerignore, cấu hình Nginx một hop và [runbook phát hành](../docs/deployment/BACKEND_RUNBOOK.md). | Đã kiểm tra độc lập build hai target, runtime UID 1000, migration và smoke test. Backup/restore MySQL và ảnh WebP cùng mốc đạt. Qua Nginx, client A nhận 10×400 rồi 429 và client B vẫn nhận 400. Kiểm tra schema drift trả 0 khi khớp, 2 khi có drift và 1 khi lỗi kết nối. Lint, typecheck và unit 86/86 đạt. | Người phụ trách Backend đã nghiệm thu CP-17 tại local. |

**Backend MVP:** Đã nghiệm thu phạm vi CP-01 → CP-17 trên working tree nhánh `feature/cp-01-core-http-prisma`, chưa commit hoặc push. HTTPS với domain đích, cookie Secure qua HTTPS, GitHub Actions và triển khai production còn chờ xác minh hoặc phê duyệt theo runbook.

---

## 4. Chi tiết từng Checkpoint

### Phase P1 (`BE-02`) — Nền tảng & Hợp đồng

#### `CP-01` · Core HTTP Envelope, BigInt Serializer & PrismaModule
- **Mục tiêu:** Mọi API tự động trả đúng chuẩn `ApiSuccessResponse` / `ApiErrorResponse` (khớp `shared/contracts/api-response.contract.ts`), serialize `BigInt` không lỗi, có `PrismaService` dùng chung.
- **Phạm vi file:**
  - `backend/src/prisma/prisma.module.ts`, `prisma.service.ts`
  - `backend/src/interceptors/transform-response.interceptor.ts`
  - `backend/src/filters/http-exception.filter.ts`
  - `backend/src/common/dto/pagination-query.dto.ts`
  - `shared/enums/` (`role.enum.ts`, `order-status.enum.ts`, `payment-status.enum.ts`, `product-status.enum.ts`, `spec-data-type.enum.ts`) *(cần HITL)*
- **Verify nhanh:** `npm run typecheck && npm run build` + gọi `GET /api/v1/health` thấy trả về `{ "success": true, "data": { "status": "ok", ... } }` và gọi route sai thấy đúng format lỗi có `timestamp`, `path`.

#### `CP-02` · Prisma schema MVP, migration đầu tiên và ERD/Registry
- **Mục tiêu:** Chốt toàn bộ schema DB MVP và tài liệu hợp đồng để FE có thể bắt đầu mock/đọc contract.
- **Phạm vi file:**
  - `backend/prisma/schema.prisma`. Danh sách hiện tại có 18 bảng nghiệp vụ gồm `roles`, `users`, `refresh_tokens`, `categories`, `brands`, `products`, `product_images`, `spec_definitions`, `product_specs`, `inventory`, `inventory_logs`, `carts`, `cart_items`, `orders`, `order_items`, `order_status_history`, `banners`, `audit_logs`. Đề xuất giữ đủ 18 bảng vì các checkpoint sau dùng cả banner và audit log.
  - Migration `init_mvp_schema`
  - `docs/database/ERD.md` & `docs/api/API_REGISTRY.md` (danh sách endpoint `planned`) *(cần HITL)*
- **Quyết định đã ghi nhận.** Khóa chính nội bộ dùng `BIGINT UNSIGNED AUTO_INCREMENT`, khóa ngoại tham chiếu dùng `BIGINT UNSIGNED`. Schema và migration hiện có áp dụng cho 18 bảng nghiệp vụ.
- **Phần còn lại để nghiệm thu.** Bổ sung `docs/database/ERD.md` và đối chiếu với schema cùng SQL migration đã kiểm thử. API Registry chỉ cần cập nhật nếu có danh sách endpoint dự kiến đã được giao.
- **Thiết kế cần thể hiện trong schema hoặc ERD.** Đồng nhất kiểu PK/FK, cách ánh xạ tên và collation theo quy chuẩn. Mỗi user có tối đa một cart, mỗi product có tối đa một inventory, mỗi cặp cart/product và product/spec có tối đa một bản ghi. Ghi rõ hành vi FK khi xóa, cách giữ snapshot đơn hàng và nhật ký, phạm vi unique của idempotency key cho CP-11, cùng quy tắc unique khi soft delete. Nêu rõ ràng buộc nào áp dụng tại DB và quy tắc nào để tầng nghiệp vụ xử lý.
- **Tiêu chí nghiệm thu.** Review SQL trước khi áp dụng. Migration chạy từ database MySQL dev rỗng và lần kiểm tra lại báo đã cập nhật. Xác minh đúng số bảng nghiệp vụ, FK, unique, index, cột bắt buộc, kiểu khóa và tiền tệ dưới dạng `DECIMAL(15,0)` nếu được duyệt. Thử dữ liệu giả gồm bản ghi hợp lệ, FK mồ côi và bản ghi trùng khóa. Chạy Prisma validate/generate, lint, typecheck, test, build và smoke health với Prisma thật. Dừng nếu công cụ yêu cầu reset hoặc phát hiện drift. Ghi tác động và phương án rollback trước khi áp dụng ngoài môi trường thử nghiệm.

---

### Phase P2 (`BE-03` & `BE-04`) — Auth, RBAC & Danh mục nền

#### `CP-03` · Roles & Users cơ bản + Seed Role/Tài khoản dev
- **Mục tiêu:** Quản lý Role (`CUSTOMER`, `STAFF`, `ADMIN`) và CRUD nội bộ cho User.
- **Phạm vi file:** `src/modules/roles/`, `src/modules/users/` (`controller`, `service`, `repository`, `dto`), `prisma/seed/seed.ts` (seed 3 role + 1 admin/1 staff dev, idempotent).
- **Endpoints:** `GET /admin/roles`, `GET /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/status`, `PATCH /admin/users/:id/role` (chưa khóa guard trước CP-04, hoặc khóa ngay khi sang CP-04).
- **Verify nhanh:** `npm run prisma:seed` chạy 2 lần liên tiếp không lỗi trùng + `npm run typecheck`.

**Đề xuất sau review.** CP-03 triển khai module, service, repository và DTO nội bộ cho Roles/Users cùng seed idempotent ba role. CP-04 đăng ký các route quản trị nêu trên cùng Auth/RBAC và seed tài khoản dev sau khi cơ chế hash mật khẩu được duyệt. Cách chia này giữ phần nền tảng ở CP-03 và tránh mở chức năng đọc thông tin người dùng hoặc sửa quyền khi chưa có guard.

- Bám schema CP-02. Chỉ chọn trường an toàn ở lớp truy vấn, dùng ID dưới dạng chuỗi thập phân trên hợp đồng và `BigInt` ở tầng dữ liệu. Dùng phân trang CP-01. Lọc user soft delete khi đọc và cập nhật. Quy định rõ lỗi với ID sai định dạng, user hoặc role không tồn tại, và thao tác cập nhật lặp lại.
- Seed dùng unique `Role.code`, chỉ chạy với MySQL dev/test được chỉ định và đóng Prisma client sau khi chạy. Kiểm tra hai lần chạy liên tiếp vẫn có đúng ba mã role. Kiểm tra phân trang, projection, soft delete, cập nhật trạng thái/role và xác nhận các route quản trị chưa được đăng ký. Chạy lint, typecheck, unit, E2E và build.

#### `CP-04` · Auth (JWT + Refresh Rotation) & RBAC/Ownership Guards
- **Mục tiêu:** Hoàn chỉnh luồng xác thực & phân quyền server-side.
- **Package cần cài (HITL):** `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `bcryptjs`, `cookie-parser` (+ `@types/*`).
- **Phạm vi file:** `src/modules/auth/`, `src/guards/jwt-auth.guard.ts`, `src/guards/roles.guard.ts`, decorators `@Roles()`, `@CurrentUser()`, `@Public()`, cập nhật `GET/PATCH /users/me` và gắn `@Roles()` cho Admin users/roles.
- **Endpoints:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` (rotation + lưu SHA-256 hash), `POST /auth/logout`, `GET /users/me`, `PATCH /users/me`.
- **Đề xuất cần chốt.** Access JWT qua Bearer, thời hạn đề xuất 15 phút. Refresh token ngẫu nhiên lưu hash, thời hạn đề xuất 7 ngày, truyền qua cookie `HttpOnly` với thuộc tính cookie và bảo vệ CSRF theo môi trường triển khai. Chỉ đăng ký các route admin khi guard đã hoạt động. Đề xuất cả năm route quản trị Roles/Users chỉ dành cho `ADMIN`. `/users/me` lấy danh tính từ JWT đã xác minh và chỉ cho sửa trường hồ sơ được phép.
- **Vòng đời phiên.** Khi refresh, thu hồi token cũ và tạo token mới trong cùng transaction. Điều kiện thu hồi phải bảo đảm chỉ một yêu cầu đồng thời có thể dùng token cũ. Người phụ trách Backend đã chốt logout thu hồi refresh token của phiên và xóa cookie. Access JWT đã cấp vẫn có hiệu lực đến khi hết hạn nếu tài khoản và quyền hiện tại cho phép. Việc thu hồi cả chuỗi refresh token nằm ngoài phạm vi hiện tại.
- **Tái sử dụng CP-03.** Dùng Roles/Users service hiện có. Đường truy vấn thông tin xác thực chỉ cấp hash mật khẩu cho Auth nội bộ. Đường trả người dùng giữ projection an toàn và ID chuỗi. Khi thực thi quyền, kiểm tra trạng thái và role hiện tại, từ chối user bị khóa hoặc soft delete. Seed admin/staff, nếu giao trong CP-04, chỉ dùng cấu hình dev/test và không ghi đè mật khẩu của tài khoản đã tồn tại.
- **Tiêu chí nghiệm thu.** Trên MySQL tạm, kiểm tra đăng ký mặc định `CUSTOMER`, login, hồ sơ chỉ thuộc user hiện tại, refresh đồng thời chỉ có một lần thành công, refresh token cũ bị từ chối sau rotate/logout, tài khoản bị khóa hoặc soft delete, quyền thay đổi có hiệu lực, và ma trận 401/403/200 cho toàn bộ route admin theo chính sách đã duyệt. Kiểm tra Swagger, envelope và health hồi quy. Chạy lint, typecheck, unit, E2E, integration và build. Chỉ cập nhật API Registry trong phạm vi được duyệt.

#### `CP-05` · Categories & Brands API + Seed nền
- **Mục tiêu:** API Public & Admin cho danh mục (hỗ trợ cây cha/con) và thương hiệu.
- **Phạm vi file:** `src/modules/categories/`, `src/modules/brands/`, mở rộng `prisma/seed/seed.ts` (9 danh mục phần cứng MVP + ~12 thương hiệu phổ biến).
- **Endpoints:**
  - Public: `GET /categories`, `GET /categories/:slug`, `GET /brands`, `GET /brands/:slug`
  - Admin (`STAFF`, `ADMIN`) dùng `POST /admin/categories`, `POST /admin/brands` để tạo, trả `201`. Dùng `PATCH /admin/categories/:id` và `PATCH /admin/brands/:id` để cập nhật, trả `200`. Dùng `DELETE` trên hai resource theo ID để xóa mềm, trả `204` với body rỗng. Mọi route nằm dưới `/api/v1`.
- **Đề xuất sau review.** Danh sách public phân trang theo DTO có sẵn, danh mục trả danh sách phẳng có `parentId`. List và detail chỉ hiện bản ghi active, chưa xóa. Danh mục chỉ public nếu mọi tổ tiên đều active và chưa xóa. Sắp xếp ổn định theo `sortOrder, id` cho danh mục và `name, id` cho thương hiệu. ID và `parentId` đi qua API dưới dạng chuỗi thập phân; `parentId: null` nghĩa là danh mục gốc.
- **Toàn vẹn dữ liệu.** Chặn parent không tồn tại hoặc đã xóa, tự làm cha và chu trình, kể cả đổi cha đồng thời. Đề xuất trả `409` khi xóa mềm danh mục còn con hoặc sản phẩm chưa xóa, hoặc còn định nghĩa thông số. Thương hiệu còn sản phẩm chưa xóa cũng trả `409`. Giữ slug unique cả sau soft delete và chuyển xung đột unique thành `409`. Giữ schema CP-02.
- **Seed và nghiệm thu.** Đề xuất 9 danh mục phần cứng nền gồm CPU, VGA, Mainboard, RAM, SSD, HDD, PSU, Case và Tản nhiệt. Chốt danh sách tên/slug và khoảng 12 thương hiệu theo dữ liệu UI nếu đã có. Seed dev/test theo slug, không hồi sinh bản ghi đã xóa hoặc ghi đè chỉnh sửa hiện có. Dùng MySQL tạm để kiểm tra seed hai lần, public list/detail, phân trang, xung đột slug, chu trình, soft delete, DELETE 204 rỗng và ma trận quyền `401/403/2xx`. Kiểm tra ID lớn như CP-03 và giữ test Auth CP-04. Cập nhật Swagger theo response thật và API Registry trong phạm vi được duyệt.

---

### Phase P3 (`BE-05`) — Catalog, Specs, Uploads & Tồn kho

#### `CP-06` · Typed Specifications (Thông số theo danh mục)
- **Mục tiêu:** Admin định nghĩa bộ thông số có kiểu dữ liệu (`TEXT`, `NUMBER`, `BOOLEAN`, `ENUM`, `unit`) cho từng danh mục; Public lấy danh sách filter cho sidebar.
- **Phạm vi file:** `src/modules/specifications/`
- **Endpoints:**
  - Public dùng `GET /api/v1/categories/:slug/spec-definitions` cho sidebar. Tái sử dụng kiểm tra danh mục public của CP-05, gồm cả tổ tiên. Đề xuất chỉ trả định nghĩa `isFilterable=true` của danh mục hiện tại, sắp theo `sortOrder, id`. Danh mục không public trả `404`; danh mục hiện hữu chưa có filter trả `200` và danh sách rỗng.
  - Admin (`STAFF`, `ADMIN`) dùng `GET /api/v1/admin/spec-definitions` có phân trang và lọc theo `categoryId`, `POST` trên collection, `PATCH/DELETE` theo `:id`. DELETE thành công trả `204` rỗng. ID dùng chuỗi thập phân qua API và giữ độ chính xác đầy đủ của `BIGINT UNSIGNED`.
- **Quy tắc kiểu dữ liệu đề xuất.** `code` dùng `snake_case` và unique theo danh mục. Trùng cặp `(categoryId, code)` trả `409` kể cả khi ghi đồng thời. `ENUM` bắt buộc danh sách chuỗi không rỗng, không trùng, mỗi mục tối đa 255 ký tự để dùng với `ProductSpec.valueText`. Các kiểu khác lưu `enumOptions = null`. `unit` là tùy chọn cho `NUMBER`; các kiểu khác lưu `null`. PATCH validate trạng thái sau khi ghép với dữ liệu cũ.
- **Toàn vẹn dữ liệu.** Chặn tạo hoặc chuyển spec sang danh mục đã xóa mềm. Cùng dùng cơ chế khóa danh mục của CP-05 để tránh tạo spec đồng thời với xóa danh mục. Khi đã có `product_specs` tham chiếu, trả `409` nếu xóa hoặc sửa `categoryId`, `code`, `dataType`, `unit` hay `enumOptions`. Vẫn cho sửa nhãn, thứ tự và cờ lọc. Giữ schema/migration CP-02. API gán giá trị cho sản phẩm và lọc sản phẩm động thuộc CP-08.
- **Kiểm thử trên MySQL tạm.** Tạo fixture cho đủ bốn kiểu, gồm CPU `socket`, VGA `vram_gb` và RAM `memory_type`. Kiểm tra enum sai, PATCH khi đổi kiểu, unique trong/cross danh mục, tạo trùng đồng thời, tạo spec đồng thời xóa danh mục, định nghĩa đang được dùng, ID biên và ma trận `401/403/2xx`. Kiểm tra cả danh mục ẩn do tổ tiên, sắp xếp public, DELETE 204 rỗng và hợp đồng Swagger. Chạy lint, typecheck, unit, E2E, integration và build.

#### `CP-07` · Uploads Sharp → WebP & Static `/media`
- **Mục tiêu:** Upload ảnh an toàn đúng `IMAGE_RULES.md`.
- **Phạm vi.** Module `src/modules/uploads/`, đăng ký trong `app.module.ts`, cấu hình qua `src/config/app.config.ts` và gắn media vào điểm tích hợp HTTP dùng chung nếu cần. Dự kiến dùng `sharp`. Chỉ thêm gói serve static hoặc kiểu Multer nếu cần cho phương án và đã được duyệt. Tách quyết định lưu trữ production khỏi CP-07. Storage file local dùng cho dev/test theo đề xuất, với output riêng và được Git bỏ qua.
- **Hợp đồng đề xuất.** `POST /api/v1/admin/uploads/images` nhận đúng một ảnh ở field multipart `file`, dùng guard CP-04 cho `STAFF` và `ADMIN`, trả `201` theo envelope với `storageKey` và URL `thumb`, `medium`, `large`, `banner`. URL ghép từ `MEDIA_BASE_URL` và key do server cấp. Public chỉ đọc ảnh đã xử lý qua `GET /media/…` nằm ngoài prefix API. Liên kết ảnh vào sản phẩm hoặc banner ở CP-08/CP-13. Giữ schema và migration.
- **Pipeline.** Giới hạn một file và dung lượng trước decode, mặc định theo `UPLOAD_MAX_SIZE_MB=5`. Chỉ nhận JPEG, PNG, WebP có MIME khớp nội dung và giải mã được. Chặn ảnh vượt 4000 px ở bất kỳ cạnh nào, đặt giới hạn pixel và đề xuất chỉ nhận ảnh tĩnh. Xoay theo EXIF trước resize rồi bỏ metadata khi ghi WebP. Quality đề xuất 80. Bốn khung tối đa `300×300`, `800×800`, `1600×1600`, `1920×600`. Đề xuất giữ tỷ lệ, không phóng lớn, chưa crop banner. Sinh tên duy nhất ở server. Chỉ công bố kết quả sau khi đủ biến thể và dọn file tạm hoặc file dở khi xử lý lỗi.
- **Tiêu chí nghiệm thu.** Kiểm tra ma trận quyền `401/403/201`, upload và đọc JPEG/PNG/WebP đã chuyển, MIME response WebP đúng, ảnh không còn EXIF, kích thước và tỷ lệ đúng, từ chối ảnh hỏng/MIME lệch/thiếu file (`400`) và quá dung lượng (`413`). Kiểm tra tên output duy nhất, giới hạn phạm vi media và không còn file dở khi thất bại. Test dùng thư mục tạm, có MySQL thì dùng runner cô lập. Chạy lint, typecheck, test, E2E, integration liên quan và build. Cập nhật Swagger theo response thật và API Registry trong phạm vi được duyệt.

#### `CP-08` · Products CRUD & Public Catalog (Search / Filter động / Sort / Page)
- **Mục tiêu:** Toàn bộ luồng duyệt, tìm kiếm, lọc theo thông số typed và xem chi tiết sản phẩm + CRUD Admin.
- **Phạm vi.** `src/modules/products/`, đăng ký trong `app.module.ts`, DTO, Swagger và test liên quan. Tái sử dụng hợp đồng danh mục/thương hiệu CP-05, định nghĩa spec CP-06, storage key CP-07 và guard CP-04. Giữ schema và migration. CP-08 chỉ đọc tồn kho. Ghi và điều chỉnh tồn kho thuộc CP-09.
- **Public.** `GET /api/v1/products` và `GET /api/v1/products/:slug` chỉ hiện sản phẩm `ACTIVE`, chưa xóa, có thương hiệu và danh mục public theo CP-05 (kể cả tổ tiên). List nhận `q`, một trong `categorySlug`/`categoryId`, `brandId`, `minPrice/maxPrice`, `inStock`, `spec[code]`, sort và phân trang. Đề xuất lọc đúng danh mục được chọn, tìm `q` theo tên/SKU, cho sort theo giá/tên/ngày tạo với `id` làm tiêu chí phụ. Dùng chung điều kiện cho list và count. `inStock=true` khi tồn có thể bán lớn hơn 0 (`stockQuantity - reservedQuantity`), thiếu bản ghi tồn kho tính là hết hàng.
- **Filter typed.** Muốn dùng `spec[code]` thì chọn danh mục. Chuẩn hóa query chữ viết ngoặc vuông trước khi validate, từ chối key, mã hoặc giá trị không hợp lệ bằng `400`. Chỉ cho filter các định nghĩa `isFilterable` trong danh mục được chọn. Kết hợp nhiều mã bằng AND. Đề xuất khớp giá trị chính xác theo kiểu, gồm chuỗi, lựa chọn ENUM đã khai báo, boolean `true/false` và decimal theo `DECIMAL(15,4)`. Dùng query theo tham số và danh sách sort cố định. Không dựng SQL từ giá trị người dùng.
- **Admin.** `STAFF` và `ADMIN` dùng `GET/POST /api/v1/admin/products`, `GET/PATCH/DELETE /api/v1/admin/products/:id`. DELETE xóa mềm trả `204` rỗng. SKU/slug giữ unique kể cả soft delete; lỗi trùng đồng thời trả `409`. ID qua API là chuỗi, tiền là số nguyên VND trong miền `DECIMAL(15,0)`. Admin được xem draft/inactive chưa xóa. Bản ghi đã xóa trả `404`.
- **Ảnh, spec và giao dịch.** Đề xuất gửi ảnh bằng `storageKey` CP-07. Backend xác minh output thuộc storage và đủ biến thể sản phẩm, rồi sinh URL từ cấu hình. Không nhận đường dẫn tùy ý từ client. Mỗi sản phẩm có tối đa một ảnh chính. Giá trị spec thuộc đúng danh mục, duy nhất theo định nghĩa và chỉ ghi vào cột tương ứng kiểu; giá trị `ENUM` phải thuộc danh sách đã khai báo. Khi PATCH, bỏ qua collection không gửi, `[]` xóa toàn bộ collection tương ứng. Khi đổi danh mục, validate lại các spec giữ lại. Đồng bộ sản phẩm, ảnh và spec trong một transaction, bảo vệ trước xóa mềm danh mục/thương hiệu và thay đổi định nghĩa đồng thời. Xóa liên kết ảnh không xóa file WebP ở checkpoint này.
- **Nghiệm thu.** Dùng MySQL tạm và thư mục ảnh tạm. Kiểm tra phân trang có thứ tự ổn định, lọc tổ hợp đủ bốn kiểu, ranh giới giá, thiếu tồn kho, public ẩn sản phẩm không đủ điều kiện, quyền `401/403/2xx`, ID biên có bản ghi thật và xung đột SKU/slug. Kiểm tra rollback toàn bộ khi ảnh/spec sai, sửa collection và soft delete. Chia test integration theo luồng và chạy tuần tự. Chạy lint, typecheck, unit, E2E, integration và build. Cập nhật Swagger cùng API Registry trong phạm vi được duyệt.

#### `CP-09` · Inventory Management
- **Phạm vi.** Module `src/modules/inventory/`, đăng ký trong `src/app.module.ts`, thêm DTO, Swagger, API Registry và test. Bảng `inventory` và `inventory_logs` đã có. CP-08 tạo bản ghi kho trong transaction tạo sản phẩm, còn catalog tính khả dụng bằng tồn vật lý trừ số lượng giữ chỗ. Giữ schema, migration và logic CP-08.
- **Hợp đồng đề xuất.** `STAFF` và `ADMIN` dùng `GET /api/v1/admin/inventory`, `GET /api/v1/admin/inventory/:productId/logs` và `PATCH /api/v1/admin/inventory/:productId/adjust`. Danh sách và lịch sử dùng envelope phân trang. Lọc `lowStock` theo `availableQuantity <= lowStockThreshold`, thống nhất list/count. Ẩn sản phẩm xóa mềm, vẫn hiển thị draft/inactive chưa xóa. Điều chỉnh và đọc lịch sử trả `404` khi sản phẩm hoặc bản ghi kho không tồn tại. ID dùng chuỗi.
- **Điều chỉnh.** Nhận `changeAmount` nguyên có dấu, khác 0, trong miền `INT`, cùng `reason` là `RESTOCK` (số dương) hoặc `ADJUSTMENT`, và `note` tùy chọn. Actor lấy từ người dùng đã xác thực. Payload sai trả `400`. Tồn mới thấp hơn lượng giữ chỗ hoặc vượt miền `INT UNSIGNED` trả `409`. Khóa hàng sản phẩm rồi hàng kho, xác minh lại trạng thái trong cùng transaction và ghi đúng một log cho mỗi lần điều chỉnh thành công.
- **Tích hợp checkpoint sau.** Export `deductStockAtomic()` và `restoreStockAtomic()`, nhận `Prisma.TransactionClient` của caller và số lượng nguyên dương, dùng lý do `ORDER_DEDUCT` và `ORDER_CANCEL_RESTORE`. Bảo toàn lượng giữ chỗ. Caller ở CP-11/CP-12 chịu trách nhiệm idempotency và trạng thái đơn.
- **Nghiệm thu.** Kiểm tra quyền, phân trang, lọc tồn thấp tại ngưỡng, nhập `+10` và xuất `-3`, không xuất vượt tồn khả dụng, biên số lượng và ID trên MySQL thật, hai lần xuất cạnh tranh, rollback khi ghi log lỗi và rollback transaction của caller. Kiểm tra catalog phản ánh tồn mới và toàn bộ integration chạy tuần tự trên MySQL tạm. Dùng ID trên `2^63` với bảng dùng chung để tránh làm cạn `AUTO_INCREMENT`, cô lập DB nếu cần bản ghi ID `2^64−1`.

---

### Phase P4 (`BE-06` & `BE-07`) — Giỏ hàng, Checkout, Đơn hàng & Admin

#### `CP-10` · Cart Module
- **Phạm vi.** `src/modules/cart/`, đăng ký tại `src/app.module.ts`, DTO, Swagger, API Registry và test. Dùng `carts` và `cart_items` hiện có. Schema đã ràng buộc mỗi user có tối đa một giỏ và mỗi sản phẩm có tối đa một dòng trong giỏ. Giữ schema và migration. Cart chỉ đọc tồn kho, checkout và thay đổi tồn thuộc CP-11.
- **Hợp đồng đề xuất.** Cả năm route dưới `/api/v1/cart` dùng JWT cho `CUSTOMER`, `STAFF`, `ADMIN`, chỉ thao tác giỏ của principal hiện tại. `GET /cart` trả `200`, giỏ chưa có dữ liệu trả `items: []` và `subtotal: "0"` mà không tạo bản ghi. `POST /cart/items` cộng số lượng, trả `201` khi tạo dòng và `200` khi gộp. `PATCH /cart/items/:productId` thay số lượng tuyệt đối, trả `200` hoặc `404` nếu thiếu dòng. Hai route DELETE trả `204` rỗng kể cả khi đã xóa, thao tác clear xóa dòng và giữ bản ghi giỏ nếu có.
- **Sản phẩm, tồn và giá.** Thêm hoặc sửa số lượng chỉ với sản phẩm public theo CP-08. Tồn khả dụng là `max(0, stockQuantity - reservedQuantity)`, thiếu inventory tính là 0. Trả `404` khi sản phẩm không public và `409` nếu tổng số lượng yêu cầu vượt tồn khả dụng. Giữ dòng đã có nếu sản phẩm về sau không public hoặc thiếu tồn để người dùng có thể xóa. Trả trạng thái `UNAVAILABLE` hoặc `INSUFFICIENT_STOCK` tương ứng. Tính `unitPrice`, `lineTotal` và `subtotal` chính xác từ giá DB hiện tại, xuất chuỗi VND. Dòng mất trạng thái public trả `unitPrice` và `lineTotal` là `null`, không tính vào subtotal. Dòng còn public vẫn tính vào subtotal dù thiếu tồn. ID luôn là chuỗi.
- **Toàn vẹn dữ liệu.** Tạo giỏ khi POST đầu tiên thành công. Gom thay đổi giỏ và dòng vào một transaction, dùng unique key và tuần tự hóa thao tác trên cùng giỏ để lần thêm đồng thời không ghi đè số lượng hoặc tạo dòng trùng. Kiểm tra số lượng nguyên dương trong miền `INT UNSIGNED` và kiểm tra tổng sau merge. Lỗi giữ nguyên nội dung giỏ. Khi cần khóa sản phẩm và tồn, theo thứ tự sản phẩm rồi tồn như CP-09. Chuẩn bị dịch vụ đọc giỏ theo owner cho Orders, để CP-11 kiểm tra lại giá và tồn tại thời điểm checkout.
- **Nghiệm thu.** Chạy MySQL tạm để kiểm tra cách ly hai tài khoản, thêm/gộp/đặt lại số lượng/xóa, giá thay đổi sau khi thêm, số tiền vượt giới hạn số nguyên an toàn của JS, sản phẩm mất public, tồn giữ chỗ, ID biên và hai POST đồng thời ở lần tạo giỏ đầu. Kiểm tra đúng một giỏ và một dòng, lỗi không ghi dở dữ liệu, kho và log kho không đổi. Chạy đầy đủ integration tuần tự, gồm hồi quy CP-08 và CP-09.

#### `CP-11` · Checkout COD/Demo & Customer Orders
- **Mục tiêu:** Tạo đơn an toàn giao dịch, chống oversell và chống bấm trùng.
- **Phạm vi file:** `src/modules/orders/` (customer controller + service/repo), `src/modules/payments/` (xử lý `COD` / `DEMO_ONLINE`).
- **Endpoints (`CUSTOMER`+, ownership bắt buộc):**
  - `POST /orders` (hỗ trợ header `Idempotency-Key`, transaction: kiểm giá DB → trừ tồn kho atomic → tạo `orders` + `order_items` snapshot + `order_status_history` + `inventory_logs` → xóa giỏ hàng)
  - `GET /orders`, `GET /orders/:orderCode`
  - `POST /orders/:orderCode/cancel` (chỉ khi `PENDING`, hoàn tồn kho atomic)
  - `POST /orders/:orderCode/demo-pay` (chỉ cho `DEMO_ONLINE`, ghi nhãn rõ demo)
- **Verify nhanh:** Đặt đơn → tồn kho giảm đúng → gửi lại cùng `Idempotency-Key` không tạo đơn thứ 2 → hủy đơn `PENDING` thấy tồn kho tăng lại → user khác gọi xem đơn bị `403`/`404`.
- **Điểm tích hợp đã xác minh.** `orders` có unique `(user_id, idempotency_key)` với key nullable, `order_items` lưu snapshot và `order_status_history` lưu chuyển trạng thái. Cart export `getCartByOwner(userId, tx)`. Inventory export `deductStockAtomic(tx, ...)` và `restoreStockAtomic(tx, ...)`, mỗi lần gọi ghi log trong transaction của caller. Giá là `DECIMAL(15,0)`, trả chuỗi VND. `orders` và `payments` hiện chỉ có scaffold.
- **Hợp đồng triển khai đề xuất.** Bắt buộc `Idempotency-Key` cho checkout, dài 1–100 ký tự sau trim. Cùng user và key trả lại đơn đã tạo trước khi kiểm tra giỏ. Schema hiện chưa lưu request fingerprint nên key được xem là định danh cho kết quả checkout đầu tiên, kể cả khi body retry khác. Hai request cùng key phải tạo đúng một đơn. Checkout từ giỏ không rỗng, kiểm lại sản phẩm public, giá và tồn tại thời điểm đặt. Sắp khóa sản phẩm theo ID tăng dần, rồi tồn theo cùng thứ tự, đồng bộ với khóa user của Cart. Số lượng/giá vượt miền `DECIMAL(15,0)` trả lỗi có kiểm soát và rollback. Shipping fee bằng 0 trong CP-11.
- **Hủy và thanh toán demo.** Hủy chỉ khi `PENDING`, hoàn tồn đúng một lần, ghi lịch sử và VOID trạng thái thanh toán phù hợp. Demo pay chỉ cho `DEMO_ONLINE`, cập nhật `DEMO_PAID` đúng một lần, không gọi cổng thật. Mọi route đọc/sửa đơn lọc theo user đã xác thực. Luồng admin chuyển trạng thái thuộc CP-12.
- **Nghiệm thu mở rộng.** Trên MySQL tạm kiểm tra retry cùng key sau khi giỏ đã xóa, cùng key với body khác vẫn trả kết quả đầu tiên, key giống nhau ở hai user, hai checkout đồng thời cùng key, hai user tranh tồn cuối, rollback khi bất kỳ bước ghi đơn/log/giỏ lỗi, snapshot và tổng tiền chính xác, hủy không hoàn kho hai lần, demo pay không lặp, quyền sở hữu và hồi quy CP-08–CP-10.

#### `CP-12` · Admin Orders State Machine
- **Mục tiêu:** Quản trị xem và chuyển trạng thái đơn đúng quy trình.
- **Phạm vi file:** `src/modules/orders/` (admin controller + transition validator).
- **Endpoints (`STAFF`, `ADMIN`):** `GET /admin/orders`, `GET /admin/orders/:orderCode`, `PATCH /admin/orders/:orderCode/status`.
- **Quy tắc:** Chỉ cho phép các cạnh hợp lệ trên State Machine; chuyển sai trả `422 INVALID_STATUS_TRANSITION`; chuyển `CANCELLED` hoàn tồn kho; chuyển `DELIVERED` với `COD` tự cập nhật `paymentStatus = PAID`.
- **Verify nhanh:** Thử luồng `PENDING → CONFIRMED → SHIPPING → DELIVERED` thành công; thử nhảy cóc `PENDING → DELIVERED` hoặc sửa đơn đã `CANCELLED` bị chặn `422`.
- **Chi tiết triển khai.** Admin được hủy từ `PENDING` hoặc `CONFIRMED`. `DELIVERED` và `CANCELLED` là trạng thái cuối. Khóa hàng đơn trước khi xác nhận chuyển trạng thái theo trạng thái mới nhất. Ghi lịch sử và cập nhật tồn, thanh toán trong cùng transaction. `changedBy` và actor log kho lấy từ tài khoản thực hiện. COD chuyển `PAID` khi giao xong, demo giữ trạng thái thanh toán hiện tại khi giao xong, hủy chuyển `VOID` như CP-11.
- **Hoàn tồn khi hủy.** Tái sử dụng logic hoàn tồn cho customer và admin, giữ điều kiện customer chỉ hủy `PENDING`. `restoreStockAtomic()` hiện từ chối sản phẩm xóa mềm. Cho phép hoàn tồn nội bộ của đơn đã đặt nếu bản ghi sản phẩm và kho còn tồn tại, giữ các điều kiện kiểm tra của trừ kho và điều chỉnh thủ công. Hoàn theo thứ tự ID sản phẩm và kiểm tra rollback nếu ghi log thất bại.

#### `CP-13` · Banners, Reports Dashboard & Audit Logs
- **Mục tiêu:** Hoàn thiện phần quản trị còn lại của MVP.
- **Phạm vi file:** `src/modules/banners/` *(module mới)*, `src/modules/reports/`, `src/modules/audit-logs/` (gắn ghi log vào các service Admin ở Products/Inventory/Orders/Users/Banners).
- **Endpoints:**
  - Public: `GET /banners`
  - Admin (`STAFF`, `ADMIN`): `GET/POST/PATCH/DELETE /admin/banners`, `GET /admin/reports/overview`, `GET /admin/reports/revenue`
  - Admin (`ADMIN` only): `GET /admin/audit-logs`
- **Verify nhanh:** Thao tác đổi trạng thái đơn/sửa sản phẩm → gọi `GET /admin/audit-logs` thấy có bản ghi `before_data`/`after_data`; kiểm tra `GET /admin/reports/overview`.
- **Banner.** Đề xuất nhận `storageKey` của Uploads, kiểm tra biến thể `banner.webp` và lưu URL do server tạo. Public chỉ trả banner đang bật trong khoảng `[startsAt, endsAt)`, với mốc null là không giới hạn. Lọc theo `position`, sắp theo `sortOrder`, rồi `id`. PATCH/DELETE dùng `:id`. DELETE xóa bản ghi banner và giữ tệp ảnh dùng chung.
- **Báo cáo.** Đề xuất overview đếm sản phẩm, tồn thấp, đơn theo trạng thái và user `CUSTOMER` chưa xóa mềm. Áp dụng công thức tồn khả dụng CP-09 và chỉ tính sản phẩm có bản ghi kho. Revenue tính tổng `totalAmount` của COD `DELIVERED`/`PAID` theo thời điểm giao trong lịch sử, gom theo ngày UTC. Bỏ đơn xóa mềm và thanh toán demo. Tiền VND trả dạng chuỗi.
- **Audit.** Ghi biến động quản trị cho Products, Inventory, Orders, Users và Banners trong cùng transaction với thay đổi nghiệp vụ. Dữ liệu trước/sau chỉ gồm các trường cần truy vết. Lấy actor từ principal, giữ nguyên quyền hiện có của từng endpoint. Audit API chỉ dành cho ADMIN, hỗ trợ phân trang và lọc, dùng thứ tự `createdAt DESC, id DESC`. Giữ schema và migration.

---

### Phase P5 (`BE-08`) — Dữ liệu mẫu đầy đủ & Chatbot

#### `CP-14` · Seed 100–150 sản phẩm giả lập (Idempotent)
- **Mục tiêu:** Có bộ dữ liệu phong phú, thực tế cho FE/Admin/Chatbot demo và test.
- **Phạm vi file:** `backend/prisma/seed/` (tách file theo danh mục: `categories.seed.ts`, `specs.seed.ts`, `products.seed.ts`, `banners.seed.ts`).
- **Quy tắc:** 100–150 sản phẩm phân bổ đều 9 danh mục, đủ thông số typed, tồn kho hợp lệ, ảnh WebP hợp lệ, **idempotent (`upsert`)**, chặn chạy trên `NODE_ENV=production`.
- **Verify nhanh:** Chạy `npm run prisma:seed -- --catalog` hai lần và đối chiếu số bản ghi theo khóa mẫu sau mỗi lượt.
- **Hợp đồng triển khai đề xuất.** `npm run prisma:seed -- --catalog` nạp 135 sản phẩm, mỗi danh mục 15. Lệnh seed mặc định tiếp tục xử lý role, category và brand để đáp ứng các suite hồi quy hiện có. Cả hai chế độ chỉ chạy khi `NODE_ENV` là `development` hoặc `test`. Chạy catalog hai lần trên MySQL tạm riêng.
- **Dữ liệu và chạy lại.** Dùng SKU, slug và khóa ảnh dành riêng cho dữ liệu mẫu. Tạo sản phẩm cùng spec, ảnh và tồn trong một transaction. Lượt chạy lại giữ các bản ghi mẫu đã chỉnh hoặc xóa mềm, tồn kho và dữ liệu ngoài bộ mẫu. Chặn va chạm khóa và báo rõ điều kiện thiếu hoặc không tương thích. Tạo ảnh placeholder WebP bằng Sharp sẵn có trong thư mục upload cấu hình, xác minh phục vụ qua `/media` và dùng biến thể `banner.webp` cho banner mẫu.

#### `CP-15` · Chatbot Grounded Search
- **Mục tiêu:** Chatbot trả lời dựa 100% trên dữ liệu MySQL thật, không bịa giá/tồn kho.
- **Phạm vi file:** `src/modules/chatbot/`
- **Endpoint:** `POST /api/v1/chatbot/query`
- **Nghiệp vụ:** Parser trích xuất ý định (danh mục, ngân sách `dưới X triệu`/`từ X đến Y triệu`, từ khóa model/thông số như `RTX 4060`, `DDR5`, `32GB`, `AM5`) → gọi `ProductsService` truy vấn DB → trả lời kèm thẻ sản phẩm thật (`name`, `slug`, `price`, `inStock`, `stockQuantity`, `thumbnailUrl`, `productUrl`). Nếu hỏi *"Build PC"* → thông báo chưa hỗ trợ module Build PC trong MVP và gợi ý sản phẩm đơn lẻ nếu có. Nếu không khớp → trả `noResult: true` rõ ràng.
- **Verify nhanh:** Test đúng 5 ca trong mục 8.2 tài liệu v2.0 (*"VGA dưới 5 triệu"*, *"RAM DDR5 32GB"*, *"Có RTX 4060 không?"*, *"Sản phẩm không tồn tại"*, *"Build PC 20 triệu"*).
- **Hợp đồng đề xuất.** Endpoint public nhận `message` tiếng Việt, trả `intent`, `message`, `noResult` và `products` qua response envelope. MVP dùng parser quy tắc và câu trả lời mẫu, truy vấn qua `ProductsService.listPublic()` để dùng chung phạm vi hiển thị và dữ liệu giá, tồn, ảnh. Chỉ chuyển spec khi có danh mục phù hợp. Ngân sách `dưới X` là nhỏ hơn X, khoảng `từ X đến Y` lấy cả hai đầu. Nếu truy vấn thiếu ngữ cảnh thì hỏi rõ; Build PC trả thông báo riêng. Đề xuất dùng `/products/<slug>` làm đường dẫn client và giữ giới hạn tối đa 5 thẻ theo thứ tự ổn định.
- **Nghiệm thu bổ sung.** Chạy HTTP trên MySQL tạm có `--catalog`. Kiểm tra giá và tồn cập nhật từ DB, giá đúng ngưỡng bị loại với `dưới`, VGA/RAM theo đúng spec và sản phẩm ẩn không xuất hiện. Phân biệt kết quả rỗng với lỗi hệ thống. Giữ seed mặc định của bộ hồi quy.

---

### Phase P6–P7 (`BE-09` & `BE-10`) — Hardening, Test toàn bộ & Release

#### `CP-16` · Security Hardening & Full Test Suite
- **Mục tiêu:** Đạt Gate P6 (`QA-01`) & CI xanh hoàn toàn.
- **Package cần cài (HITL):** `helmet`, `@nestjs/throttler`.
- **Phạm vi:** Bật `helmet` + rate limit cho `/auth/*`, `/orders`, `/chatbot/query`; rà soát không lộ PII/password; viết & chạy đầy đủ **Unit + Integration + E2E tests** (401/403, ownership, filter specs, invalid upload, checkout race condition & rollback, invalid order transition, chatbot accuracy); chốt Swagger `/api/docs` + cập nhật toàn bộ `docs/api/API_REGISTRY.md` sang `done` + `CHANGELOG.md`.
- **Verify đầy đủ:** `npm run lint && npm run typecheck && npm test && npm run test:e2e && npm run build`.
- **Điểm cần duyệt trước.** Theo `backend/AGENTS.md` mục 6, xin duyệt hai dependency, phiên bản dự kiến tương thích với NestJS 11 và thay đổi `backend/package.json` cùng `backend/package-lock.json` trước khi cài. Phần rà log, quyền và kiểm thử hiện có có thể làm trước. Nếu cần chỉnh tài liệu hoặc workflow ngoài Backend, xin duyệt danh sách file theo cùng quy trình.
- **Hardening và tương thích.** Tích hợp header ở điểm bootstrap HTTP dùng chung. Kiểm tra Swagger UI và JSON, CORS có credentials, cookie refresh/logout và WebP trên origin frontend thực tế. Chỉ áp dụng giới hạn theo route đã xác định, thống nhất envelope `429`, kiểm thử hết thời hạn và chống tin nhầm header proxy. Rà `HttpExceptionFilter` vì hiện ghi nguyên stack và URL vào log. Dùng dữ liệu log cho phép rõ ràng, kiểm thử response và log với chuỗi nhạy cảm giả.
- **Bằng chứng nghiệm thu.** Chạy thêm `npm run test:integration` trên MySQL tạm và ghi số ca cho từng suite. Workflow `verify.yml` hiện chạy lint, typecheck, unit và build. Báo riêng kết quả local, GitHub Actions và các kiểm tra môi trường còn thiếu. Chỉ đánh dấu `done` cho endpoint đã đối chiếu với route và Swagger thực tế.

#### `CP-17` · Production Release Prep & Runbook
- **Mục tiêu:** Sẵn sàng bàn giao Production theo Gate P7 (`REL-01`/`REL-02`).
- **Phạm vi:** Multi-stage `backend/Dockerfile`, rà soát `infrastructure/nginx/default.conf.template` cho `/api/` và `/media/`, viết `docs/deployment/BACKEND_RUNBOOK.md` (lệnh `mysqldump` backup, test restore, `prisma migrate deploy`, quy trình rollback, checklist smoke test).
- **Verify:** Build Docker image thành công + test chạy container kiểm tra `GET /api/v1/health`.
- **Đóng gói và cấu hình.** Đề xuất Dockerfile nhiều stage trong `backend/`, cài theo lockfile, generate Prisma Client trong môi trường Linux trước khi build và chạy image bằng user không phải root. Dữ liệu ảnh dùng volume và cấu hình URL công khai theo môi trường. Migration là tác vụ release riêng dùng CLI và migration đã khóa phiên bản. Health hiện là liveness, nên smoke test thêm một endpoint đọc catalog qua MySQL.
- **Reverse proxy và diễn tập.** Nginx chuyển tiếp /api/ và /media/. Mô hình một Nginx dùng TRUST_PROXY=1 và chỉ Nginx được truy cập cổng Backend. Runbook ghi lại bước migrate, kiểm tra schema drift, backup/restore MySQL và ảnh cùng mốc, cùng phương án rollback theo khả năng tương thích schema. Checklist HTTPS, cookie Secure và CI/CD áp dụng khi có môi trường đích.
- **HITL.** Duyệt riêng thay đổi template Nginx và runbook ngoài Backend. Duyệt riêng khi cần thay deployment workflow, thao tác DB production, push image hoặc deploy thật.

---

## 5. Chốt nhanh trước khi chạy `CP-01` (HITL)

1. **Nhánh Git:** Tạo nhánh `feature/be-02-schema-and-core` từ `main` để bắt đầu `CP-01` & `CP-02`, hay đợi PM tạo `develop` trước?
2. **Chạm file ngoài `backend/` cho `CP-01`/`CP-02`:** Bạn duyệt cho mình tạo `shared/enums/*` (ở `CP-01`) và cập nhật `docs/database/ERD.md`, `docs/api/API_REGISTRY.md` (ở `CP-02`) chứ?
3. **File `backend/AGENTS.md`:** Tạm để local không commit, hay commit riêng?
