# Rà soát MVP JATech

Đối chiếu phạm vi người dùng cung cấp với code local. Chưa tìm thấy JA-TECH_Roadmap_Flowchart_v2.0.docx trong repository. Số phase dưới đây tham chiếu bản audit hiện có, cần đối chiếu tài liệu gốc trước khi xác nhận gate.

| Phase | Trạng thái | Bằng chứng |
| --- | --- | --- |
| P0 | Một phần | package.json và vite.config.ts chạy một app Vite; chưa thấy app Admin/Backend hay workspace. |
| P1 | Một phần | src/App.tsx khai báo route, docs/architecture/ROUTE_REGISTRY.md ghi route. Chưa xác minh phê duyệt Figma, ERD, API và role matrix. |
| P2 | Chưa có | Router không có đăng nhập/đăng ký. Chưa thấy server xác thực, JWT hay phân quyền. |
| P3 | Một phần | CatalogPage lọc và tìm từ PRODUCTS, ProductDetailPage và ProductCard hiển thị dữ liệu mẫu. Chưa có API và CRUD Admin. |
| P4 | Một phần | /gio-hang dùng CartContext với localStorage. Checkout và lịch sử đơn chưa có trong router. |
| P5 | Một phần | src/data/products.ts và catalogExpansion.ts cung cấp dữ liệu mẫu. Chưa có seed DB hoặc chatbot. Số lượng và định dạng ảnh cần kiểm kê trước khi chốt seed. |
| P6 | Chưa có | package.json có lint và build gồm tsc; chưa có script unit, integration hoặc E2E. UAT chưa xác minh. |
| P7 | Chưa có bằng chứng | Chưa xác minh môi trường release, rollback hoặc phê duyệt triển khai. |

## Bước ưu tiên

P3, làm rõ dữ liệu mẫu tại trang chi tiết sản phẩm. Đầu vào là dữ liệu frontend hiện có. Đầu ra là thông báo giá và tồn kho minh họa cạnh thông tin sản phẩm. Thay đổi ProductDetailPage, không thay đổi hợp đồng API hoặc luồng đặt hàng. Rủi ro thấp, cần kiểm tra bố cục ở 390, 768 và 1440 px. Đây chưa phải xác nhận hoàn tất P3.

## Chờ quyết định

- Kiến trúc Next.js/NestJS/MySQL/Prisma và mô hình root/workspace cần PM duyệt. Migration ảnh hưởng router, asset URL, dữ liệu và quy trình build. Cần kế hoạch chuyển đổi và rollback.
- PM cần chốt COD hoặc trạng thái demo, chuyển trạng thái đơn, role matrix, ERD và hợp đồng API trước khi triển khai server và checkout.
- Cần xác nhận quyền sử dụng ảnh, danh mục seed và cách chuyển WebP. Build PC, ưu đãi/bảo hành nâng cao, thanh toán thật và AI trả phí cần duyệt phạm vi riêng.
- Chưa có bằng chứng gate đạt hoặc môi trường staging/production được duyệt.
