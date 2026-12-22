# AI_RULES – Quy tắc bắt buộc cho AI Coding Agent và thành viên

> Áp dụng cho **mọi** AI Agent và lập trình viên. Vi phạm quy tắc phải được báo cáo cho Project Manager (PM).
> Tài liệu liên quan: [GIT_RULES](GIT_RULES.md) · [NAMING_CONVENTION](NAMING_CONVENTION.md) · [IMAGE_RULES](IMAGE_RULES.md) · [ARCHITECTURE](../architecture/ARCHITECTURE.md) · [API_CONVENTION](../api/API_CONVENTION.md)

## 1. Quy trình trước khi code

AI Agent bắt buộc thực hiện theo thứ tự:

1. Đọc `README.md` ở thư mục gốc.
2. Đọc `AI_RULES.md` (file này) và các tài liệu liên quan đến nhiệm vụ (`GIT_RULES.md`, `NAMING_CONVENTION.md`, `API_CONVENTION.md`, `DATABASE_CONVENTION.md`, `IMAGE_RULES.md`...).
3. Kiểm tra cấu trúc thư mục hiện tại, đối chiếu với `docs/architecture/FOLDER_STRUCTURE.md`.
4. Tìm kiếm các hàm, component, service, API và kiểu dữ liệu **đã tồn tại** trước khi tạo mới (bao gồm `shared/` và `docs/api/API_REGISTRY.md`).
5. Xác định rõ phạm vi file cần thay đổi; không sửa ngoài phạm vi.
6. Lập kế hoạch thực hiện (viết ra) trước khi chỉnh sửa nghiệp vụ phức tạp; xin xác nhận nếu kế hoạch ảnh hưởng nhiều module.

## 2. Đồng bộ Naming và đường dẫn

- Không tự ý đặt tên khác cho các hàm đã được định nghĩa.
- Không tạo hàm mới có chức năng trùng lặp với hàm hiện có.
- Không tự ý đổi tên file, class, module, route hoặc endpoint.
- Trước khi đổi tên (đã được phê duyệt), kiểm tra **toàn bộ** nơi đang import hoặc sử dụng và cập nhật đồng bộ.
- Sử dụng kiểu dữ liệu dùng chung trong `shared/` khi phù hợp; không định nghĩa lại cùng một kiểu ở nhiều nơi.
- Frontend và Admin phải tuân thủ hợp đồng API chính thức của Backend.
- **OpenAPI/Swagger (`/api/docs`) là nguồn chính thức của hợp đồng API.**
- Không tự suy đoán request, response hoặc endpoint Backend. Nếu chưa có hợp đồng → hỏi PM / Backend owner.
- Cập nhật `docs/api/API_REGISTRY.md` khi thêm hoặc thay đổi endpoint.

## 3. Quy chuẩn đặt tên (tóm tắt)

| Đối tượng | Quy chuẩn | Ví dụ |
|---|---|---|
| Function | camelCase | `getProductById` |
| Variable | camelCase | `productPrice` |
| Class | PascalCase | `ProductService` |
| React Component | PascalCase | `ProductCard.tsx` |
| Backend File | kebab-case + hậu tố vai trò | `product.service.ts` |
| Folder | kebab-case | `pc-builder/` |
| Database table/column | snake_case | `order_items`, `created_at` |
| Constant | UPPER_SNAKE_CASE | `MAX_UPLOAD_SIZE` |
| API | `/api/v1/<resource số nhiều, kebab-case>` | `/api/v1/products` |

Chi tiết: [NAMING_CONVENTION.md](NAMING_CONVENTION.md).

## 4. Code Quality

- Tuân thủ SOLID, DRY, Separation of Concerns.
- Mỗi hàm phải có comment (JSDoc/TSDoc) mô tả mục đích.
- Không sử dụng `any` tùy tiện; nếu bắt buộc, dùng `unknown` + type guard hoặc ghi chú lý do.
- Không hardcode thông tin môi trường (URL, port, credential) – đọc từ biến môi trường thông qua module config.
- Không bỏ qua lỗi TypeScript để build thành công (cấm `// @ts-ignore`, `as any` để lách lỗi, tắt `strict`).
- Không viết business logic trực tiếp trong component giao diện hoặc controller – đặt trong service/hook/feature.
- Không thêm thư viện khi chưa kiểm tra tính cần thiết; thư viện mới phải được ghi vào báo cáo và PM chấp thuận.
- Không chỉnh sửa các module ngoài phạm vi nhiệm vụ.
- Không xóa chức năng đang hoạt động để xử lý lỗi tạm thời.
- Không tạo file tạm (`test2.ts`, `fix.js`, `backup-final.ts`...).

## 5. Security

- Không hardcode API Key, mật khẩu, Token hoặc Database Credential.
- Không đưa file `.env` chứa thông tin thật lên GitHub.
- Mỗi ứng dụng phải có `.env.example` tương ứng (chỉ chứa giá trị mẫu).
- Validate toàn bộ dữ liệu đầu vào (Backend: `class-validator` + `ValidationPipe`).
- Kiểm tra Authentication và Authorization tại Backend (không tin tưởng kiểm tra ở client).
- Không chỉnh sửa hoặc reset Database Production khi chưa được phê duyệt.
- Không tự ý mở rộng quyền hạn của tài khoản, role hoặc token.

## 6. Kiểm thử và nghiệm thu

Trước khi báo hoàn thành nhiệm vụ, AI phải:

1. Chạy lint.
2. Chạy typecheck.
3. Chạy các bài test liên quan.
4. Chạy build.
5. Kiểm tra lỗi hồi quy ở các module bị ảnh hưởng.
6. Thực hiện Code Review (tự review diff).
7. Báo cáo **trung thực** kết quả kiểm thử (kèm output lỗi nếu có).
8. Cập nhật tài liệu liên quan (API_REGISTRY, CHANGELOG, ...).

Nếu chưa kiểm thử được, phải ghi rõ nguyên nhân. **Không được báo đã hoàn thành hoặc test thành công khi chưa thực hiện.**

## 7. Làm việc với nhiều AI Agent

- Mỗi AI Agent chỉ phụ trách phạm vi được giao.
- Sử dụng branch hoặc Git Worktree riêng khi phát triển song song.
- Không đồng thời sửa cùng một nhóm file khi chưa thống nhất.
- Không tự ý ghi đè thay đổi của thành viên khác.
- Nếu phát hiện xung đột kiến trúc, naming hoặc API, phải báo PM trước khi tiếp tục.

## 8. Giới hạn hành động

- Không tự động commit, push, merge hoặc deploy khi chưa có sự cho phép của người dùng/PM.
- Không thay đổi Technology Stack khi chưa được PM chấp thuận.
- Không tạo file cấu hình tại thư mục gốc; nếu công cụ bắt buộc yêu cầu, báo cáo và xin phép trước.
