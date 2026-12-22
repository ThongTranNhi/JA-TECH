# shared

Hợp đồng dữ liệu, kiểu, enum, hằng số và validator **thuần TypeScript** dùng chung cho `frontend`, `admin`, `backend`.

- `contracts/` – Kiểu request/response API (phải khớp Swagger).
- `types/` – Kiểu dữ liệu dùng chung.
- `enums/` – Enum dùng chung.
- `constants/` – Hằng số dùng chung.
- `validators/` – Hàm validate thuần.

Quy tắc: không import framework (NestJS, React, Next, Prisma); không chứa business logic. Import qua alias `@shared/*`.
