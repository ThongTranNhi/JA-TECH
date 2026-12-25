# Kiểm tra trùng lặp — danh sách laptop

## Kết quả

- Không phát hiện tên/model nào bị lặp nguyên văn trong danh sách.
- Danh sách có 161 dòng sản phẩm theo số lượng ghi ở từng hãng.
- Có 5 dòng chứa nhiều model được ngăn bằng dấu `/`: 4 dòng MacBook (các chip M4/M5) và 1 dòng MSI (Raider GE78 HX 14VHG / Titan 18 HX). Nếu tách từng model thành một sản phẩm riêng, danh sách tương ứng 166 model.
- Dòng MSI Raider / Titan gộp hai dòng máy khác nhau; nên tách thành hai sản phẩm trong dữ liệu backend.
- Các phiên bản cùng dòng nhưng khác kích thước, thế hệ chip, mã model hoặc cấu hình được xem là khác sản phẩm, không phải bản trùng.

## Cần làm rõ trước khi tạo ảnh

Tên model không đồng nghĩa ảnh có thể tái tạo chính xác. Ảnh AI có thể sai thiết kế vỏ, cổng kết nối, logo hoặc mã SKU. Nếu cần ảnh đúng từng sản phẩm để đưa vào catalog, nên dùng ảnh sản phẩm từ nhà sản xuất/nhà bán lẻ; ảnh AI chỉ phù hợp làm hình minh họa gần đúng.
