# NAMING_CONVENTION – Quy chuẩn đặt tên

## 1. Tổng quát

| Đối tượng | Quy chuẩn | Ví dụ |
|---|---|---|
| Function / method | camelCase, bắt đầu bằng động từ | `getProductById`, `calculateCartTotal` |
| Variable | camelCase | `productPrice`, `isInStock` |
| Boolean | tiền tố `is/has/can/should` | `isActive`, `hasDiscount` |
| Class | PascalCase | `ProductService` |
| Interface / Type | PascalCase, không tiền tố `I` | `Product`, `CreateProductDto` |
| Enum | PascalCase, member UPPER_SNAKE_CASE | `OrderStatus.PENDING_PAYMENT` |
| Constant | UPPER_SNAKE_CASE | `MAX_UPLOAD_SIZE_MB` |
| Folder | kebab-case | `pc-builder`, `audit-logs` |
| Env variable | UPPER_SNAKE_CASE | `DATABASE_URL` |

## 2. Frontend & Admin (React)

| Loại | Quy chuẩn | Ví dụ |
|---|---|---|
| Component | PascalCase `.tsx` | `ProductCard.tsx` |
| Hook | camelCase, tiền tố `use` | `useCart.ts` |
| Service (API client) | kebab-case + `.service.ts` | `product.service.ts` |
| Utility | kebab-case `.ts` | `format-currency.ts` |
| Type file | kebab-case + `.types.ts` | `product.types.ts` |
| Constant file | kebab-case + `.constants.ts` | `route.constants.ts` |
| Test | `<tên file>.test.ts(x)` / `.spec.ts` (Playwright) | `ProductCard.test.tsx` |
| Next.js route folder | kebab-case (theo App Router) | `app/product-detail/[slug]/page.tsx` |

## 3. Backend (NestJS)

Tên file: `kebab-case.<vai-trò>.ts`.

| Vai trò | Ví dụ file | Ví dụ class |
|---|---|---|
| Module | `products.module.ts` | `ProductsModule` |
| Controller | `products.controller.ts` | `ProductsController` |
| Service | `products.service.ts` | `ProductsService` |
| Repository | `products.repository.ts` | `ProductsRepository` |
| DTO | `create-product.dto.ts` | `CreateProductDto` |
| Entity/Model mapper | `product.entity.ts` | `ProductEntity` |
| Guard | `jwt-auth.guard.ts` | `JwtAuthGuard` |
| Interceptor | `transform-response.interceptor.ts` | `TransformResponseInterceptor` |
| Filter | `http-exception.filter.ts` | `HttpExceptionFilter` |
| Middleware | `request-logger.middleware.ts` | `RequestLoggerMiddleware` |
| Unit test | `products.service.spec.ts` | — |
| E2E test | `products.e2e-spec.ts` | — |

Tên module trùng với tên thư mục trong `backend/src/modules/` (số nhiều, kebab-case).

## 4. Database (Prisma + MySQL)

- Table: snake_case, số nhiều – `products`, `order_items` (dùng `@@map`).
- Column: snake_case – `created_at`, `category_id` (dùng `@map`).
- Prisma model: PascalCase số ít – `model Product`; field camelCase – `createdAt`.
- Chi tiết: [DATABASE_CONVENTION.md](../database/DATABASE_CONVENTION.md).

## 5. API

- Prefix: `/api/v1`.
- Resource: danh từ số nhiều, kebab-case – `/api/v1/products`, `/api/v1/pc-builder/builds`.
- Query param: camelCase – `?pageSize=20&sortBy=price`.
- JSON field: camelCase.
- Chi tiết: [API_CONVENTION.md](../api/API_CONVENTION.md).

## 6. Git

- Branch: `type/kebab-case-description`.
- Commit: Conventional Commits. Xem [GIT_RULES.md](GIT_RULES.md).

## 7. Hình ảnh & tài nguyên

- kebab-case, không dấu, không khoảng trắng: `asus-rog-strix-rtx-4070-front.webp`.
- Xem [IMAGE_RULES.md](IMAGE_RULES.md).
