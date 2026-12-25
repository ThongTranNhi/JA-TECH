# ERD — JA-TECH MVP Database (CP-02)

> **Nguồn đối chiếu:**
> - [schema.prisma](../../backend/prisma/schema.prisma)
> - [20261222093839_init_mvp_schema/migration.sql](../../backend/prisma/migrations/20261222093839_init_mvp_schema/migration.sql)
>
> **Quy ước** — MySQL 8.x (`utf8mb4` / `utf8mb4_unicode_ci`), tên bảng/cột `snake_case`, khóa chính dùng `BIGINT UNSIGNED AUTO_INCREMENT`, khóa ngoại tham chiếu dùng `BIGINT UNSIGNED`. Tiền tệ dùng `DECIMAL(15, 0)` (VND nguyên). Schema và migration khớp nhau về **18 bảng nghiệp vụ** và **21 khóa ngoại**. Prisma quản lý thêm bảng `_prisma_migrations`.

---

## 1. Sơ đồ ERD (18 bảng nghiệp vụ)

```mermaid
erDiagram
    roles {
        bigint_unsigned id PK
        enum code UK "CUSTOMER | STAFF | ADMIN"
        varchar name
        varchar description "nullable"
        datetime created_at
        datetime updated_at
    }

    users {
        bigint_unsigned id PK
        bigint_unsigned role_id FK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar phone "nullable"
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }

    refresh_tokens {
        bigint_unsigned id PK
        bigint_unsigned user_id FK
        varchar token_hash UK
        datetime expires_at
        datetime revoked_at "nullable"
        varchar user_agent "nullable"
        varchar ip_address "nullable"
        datetime created_at
        datetime updated_at
    }

    categories {
        bigint_unsigned id PK
        bigint_unsigned parent_id FK "nullable"
        varchar slug UK
        varchar name
        text description "nullable"
        varchar image_url "nullable"
        int sort_order
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }

    brands {
        bigint_unsigned id PK
        varchar slug UK
        varchar name
        varchar logo_url "nullable"
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }

    products {
        bigint_unsigned id PK
        varchar sku UK
        varchar slug UK
        bigint_unsigned category_id FK
        bigint_unsigned brand_id FK
        varchar name
        varchar short_specs "nullable"
        longtext description "nullable"
        decimal price "DECIMAL(15,0)"
        decimal original_price "nullable"
        enum status "DRAFT | ACTIVE | INACTIVE"
        boolean is_featured
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }

    product_images {
        bigint_unsigned id PK
        bigint_unsigned product_id FK
        varchar storage_key
        varchar url_thumb
        varchar url_medium
        varchar url_large
        varchar alt_text "nullable"
        boolean is_primary
        int sort_order
        datetime created_at
        datetime updated_at
    }

    spec_definitions {
        bigint_unsigned id PK
        bigint_unsigned category_id FK
        varchar code "UK(category_id, code)"
        varchar label
        enum data_type "TEXT | NUMBER | BOOLEAN | ENUM"
        varchar unit "nullable"
        json enum_options "nullable"
        boolean is_filterable
        int sort_order
        datetime created_at
        datetime updated_at
    }

    product_specs {
        bigint_unsigned id PK
        bigint_unsigned product_id FK "UK(product_id, spec_definition_id)"
        bigint_unsigned spec_definition_id FK "UK(product_id, spec_definition_id)"
        varchar value_text "nullable"
        decimal value_number "nullable"
        boolean value_boolean "nullable"
        datetime created_at
        datetime updated_at
    }

    inventory {
        bigint_unsigned id PK
        bigint_unsigned product_id FK, UK
        int_unsigned stock_quantity
        int_unsigned reserved_quantity
        int_unsigned low_stock_threshold
        datetime created_at
        datetime updated_at
    }

    inventory_logs {
        bigint_unsigned id PK
        bigint_unsigned inventory_id FK
        bigint_unsigned actor_id FK "nullable"
        int change_amount
        enum reason "RESTOCK | ORDER_DEDUCT | ORDER_CANCEL_RESTORE | ADJUSTMENT"
        varchar reference_code "nullable"
        varchar note "nullable"
        datetime created_at
        datetime updated_at
    }

    carts {
        bigint_unsigned id PK
        bigint_unsigned user_id FK, UK
        datetime created_at
        datetime updated_at
    }

    cart_items {
        bigint_unsigned id PK
        bigint_unsigned cart_id FK "UK(cart_id, product_id)"
        bigint_unsigned product_id FK "UK(cart_id, product_id)"
        int_unsigned quantity
        datetime created_at
        datetime updated_at
    }

    orders {
        bigint_unsigned id PK
        varchar order_code UK
        bigint_unsigned user_id FK
        varchar idempotency_key "nullable, UK(user_id, idempotency_key)"
        enum status "PENDING | CONFIRMED | SHIPPING | DELIVERED | CANCELLED"
        enum payment_method "COD | DEMO_ONLINE"
        enum payment_status "UNPAID | DEMO_PAID | PAID | VOID"
        decimal subtotal "DECIMAL(15,0)"
        decimal shipping_fee "DECIMAL(15,0)"
        decimal total_amount "DECIMAL(15,0)"
        varchar shipping_name
        varchar shipping_phone
        varchar shipping_address
        varchar note "nullable"
        varchar cancelled_reason "nullable"
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }

    order_items {
        bigint_unsigned id PK
        bigint_unsigned order_id FK
        bigint_unsigned product_id FK
        varchar product_name_snapshot
        varchar product_sku_snapshot
        varchar product_image_snapshot "nullable"
        decimal unit_price_snapshot "DECIMAL(15,0)"
        int_unsigned quantity
        decimal line_total "DECIMAL(15,0)"
        datetime created_at
        datetime updated_at
    }

    order_status_history {
        bigint_unsigned id PK
        bigint_unsigned order_id FK
        enum from_status "nullable"
        enum to_status
        bigint_unsigned changed_by FK "nullable"
        varchar note "nullable"
        datetime created_at
        datetime updated_at
    }

    banners {
        bigint_unsigned id PK
        varchar title
        varchar subtitle "nullable"
        varchar image_url
        varchar link_url "nullable"
        enum position "HOME_HERO | HOME_PROMO"
        int sort_order
        boolean is_active
        datetime starts_at "nullable"
        datetime ends_at "nullable"
        datetime created_at
        datetime updated_at
    }

    audit_logs {
        bigint_unsigned id PK
        bigint_unsigned actor_id FK "nullable"
        varchar action
        varchar entity_type
        varchar entity_id "nullable"
        json before_data "nullable"
        json after_data "nullable"
        varchar ip_address "nullable"
        datetime created_at
        datetime updated_at
    }

    roles ||--o{ users : "role_id (RESTRICT)"
    users ||--o{ refresh_tokens : "user_id (CASCADE)"
    categories |o--o{ categories : "parent_id optional (SET NULL)"
    categories ||--o{ products : "category_id (RESTRICT)"
    brands ||--o{ products : "brand_id (RESTRICT)"
    products ||--o{ product_images : "product_id (CASCADE)"
    categories ||--o{ spec_definitions : "category_id (RESTRICT)"
    products ||--o{ product_specs : "product_id (CASCADE)"
    spec_definitions ||--o{ product_specs : "spec_definition_id (RESTRICT)"
    products ||--o| inventory : "product_id 1-1 (CASCADE)"
    inventory ||--o{ inventory_logs : "inventory_id (CASCADE)"
    users |o--o{ inventory_logs : "actor_id optional (SET NULL)"
    users ||--o| carts : "user_id 1-1 (CASCADE)"
    carts ||--o{ cart_items : "cart_id (CASCADE)"
    products ||--o{ cart_items : "product_id (CASCADE)"
    users ||--o{ orders : "user_id (RESTRICT)"
    orders ||--o{ order_items : "order_id (CASCADE)"
    products ||--o{ order_items : "product_id (RESTRICT)"
    orders ||--o{ order_status_history : "order_id (CASCADE)"
    users |o--o{ order_status_history : "changed_by optional (SET NULL)"
    users |o--o{ audit_logs : "actor_id optional (SET NULL)"
```

> *Lưu ý:* `banners` là bảng độc lập (0 khóa ngoại), phục vụ cấu hình banner trang chủ.

---

## 2. Ràng buộc Unique quan trọng

| Bảng | Tên index | Cột | Mục đích |
|---|---|---|---|
| `roles` | `uq_roles_code` | `code` | Mỗi mã role (`CUSTOMER`, `STAFF`, `ADMIN`) duy nhất |
| `users` | `uq_users_email` | `email` | Chống trùng tài khoản theo email |
| `refresh_tokens` | `uq_refresh_tokens_token_hash` | `token_hash` | Mỗi hash refresh token là duy nhất |
| `categories` | `uq_categories_slug` | `slug` | Định danh URL danh mục duy nhất |
| `brands` | `uq_brands_slug` | `slug` | Định danh URL thương hiệu duy nhất |
| `products` | `uq_products_sku`, `uq_products_slug` | `sku`, `slug` | Mã SKU và slug sản phẩm duy nhất |
| `spec_definitions` | `uq_spec_definitions_category_code` | `(category_id, code)` | Không trùng mã thông số trong cùng danh mục |
| `product_specs` | `uq_product_specs_product_spec_def` | `(product_id, spec_definition_id)` | Mỗi sản phẩm chỉ có 1 giá trị cho 1 định nghĩa thông số |
| `inventory` | `uq_inventory_product_id` | `product_id` | Quan hệ 1–1: tối đa 1 bản ghi tồn kho mỗi sản phẩm |
| `carts` | `uq_carts_user_id` | `user_id` | Quan hệ 1–1: tối đa 1 giỏ hàng mỗi người dùng |
| `cart_items` | `uq_cart_items_cart_product` | `(cart_id, product_id)` | Mỗi sản phẩm chỉ xuất hiện 1 dòng trong 1 giỏ |
| `orders` | `uq_orders_order_code` | `order_code` | Mã đơn hàng công khai duy nhất |
| `orders` | `uq_orders_user_idempotency_key` | `(user_id, idempotency_key)` | Chống tạo đơn trùng khi retry cùng user (xem mục 3) |

---

## 3. Idempotency Key, Soft Delete & Snapshot đơn hàng

- **Phạm vi idempotency key.** Cột `orders.idempotency_key` chấp nhận `NULL`. Ràng buộc `uq_orders_user_idempotency_key` bảo đảm mỗi giá trị khác `NULL` chỉ xuất hiện một lần trên mỗi user. Việc checkout có bắt buộc key hay không và quyền truy cập từng đơn hàng sẽ do tầng nghiệp vụ kiểm tra ở CP-11.
- **Soft delete.** Năm bảng `users`, `categories`, `brands`, `products` và `orders` có cột `deleted_at DATETIME(3) NULL` kèm index. Việc lọc `deleted_at IS NULL` thuộc tầng truy vấn nghiệp vụ ở các checkpoint triển khai module tương ứng. Các bảng con, lịch sử và nhật ký trong schema hiện tại không có cột soft delete.
- **Snapshot đơn hàng (`order_items`):** Khi tạo đơn ở `CP-11`, backend chép dữ liệu sản phẩm tại thời điểm mua vào `product_name_snapshot`, `product_sku_snapshot`, `product_image_snapshot`, `unit_price_snapshot` (VND `DECIMAL(15, 0)`), `quantity`, `line_total`. Nhờ đó, việc cập nhật tên/giá/ảnh sản phẩm về sau không làm sai lệch lịch sử đơn hàng đã đặt.

---

## 4. Hành vi khi xóa (`ON DELETE` — toàn bộ 21 FK dùng `ON UPDATE CASCADE`)

| Chính sách | Các khóa ngoại áp dụng | Lý do |
|---|---|---|
| **`RESTRICT`** *(7 FK)* | `users.role_id`, `products.category_id`, `products.brand_id`, `spec_definitions.category_id`, `product_specs.spec_definition_id`, `orders.user_id`, `order_items.product_id` | Chặn xóa cứng khi còn dữ liệu tham chiếu (tài chính, catalog, định nghĩa thông số) |
| **`SET NULL`** *(4 FK)* | `categories.parent_id`, `inventory_logs.actor_id`, `order_status_history.changed_by`, `audit_logs.actor_id` | Cho phép xóa cha/actor nhưng giữ nguyên danh mục con và lịch sử truy vết |
| **`CASCADE`** *(10 FK)* | `refresh_tokens.user_id`, `product_images.product_id`, `product_specs.product_id`, `inventory.product_id`, `inventory_logs.inventory_id`, `carts.user_id`, `cart_items.cart_id`, `cart_items.product_id`, `order_items.order_id`, `order_status_history.order_id` | Dọn dẹp bản ghi con phụ thuộc hoàn toàn vào bản ghi cha |

> **Tổng kiểm đối chiếu:** `7 (RESTRICT) + 4 (SET NULL) + 10 (CASCADE) = 21 FK` — khớp 100% với 21 lệnh `ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY` trong `20261222093839_init_mvp_schema/migration.sql`.
