# GIT_RULES – Quy tắc Git, GitHub & CI/CD cho AI Coding

> Áp dụng cho mọi thành viên và AI Agent. Đọc cùng [AI_RULES.md](AI_RULES.md).
> Các quy tắc được đánh số 1–57 để tham chiếu trong review và báo cáo (ví dụ: "vi phạm GIT-27").

## 1. Quy tắc sử dụng công cụ

1. Ưu tiên sử dụng Git CLI khi thao tác với source code cục bộ.
2. Ưu tiên GitHub CLI (`gh`) khi làm việc với Pull Request, Issues, Actions, Releases và CI/CD.
3. Chỉ sử dụng GitHub MCP khi cần tích hợp trực tiếp hoặc GitHub CLI không đáp ứng được yêu cầu.
4. Sử dụng Git qua SSH nếu remote đã được cấu hình SSH.
5. Không lặp lại thao tác qua nhiều công cụ khi một công cụ đã hoàn thành nhiệm vụ.
6. Ưu tiên phương pháp đơn giản, an toàn, ít tool call và tiết kiệm token.

## 2. Quy tắc trước khi thực hiện nhiệm vụ

7. Kiểm tra repository, remote, branch hiện tại và Git status trước khi chỉnh sửa source code.
8. Kiểm tra các thay đổi chưa được commit để tránh ghi đè công việc của người dùng hoặc thành viên khác.
9. Đồng bộ thông tin từ remote (`git fetch`) trước khi tạo branch hoặc chuẩn bị tích hợp code.
10. Nếu phát hiện conflict hoặc working tree có thay đổi ngoài phạm vi nhiệm vụ, phải báo cáo trước khi xử lý.
11. Đọc `README.md`, `AI_RULES.md` và `GIT_RULES.md` trước khi thực hiện nhiệm vụ.

Lệnh kiểm tra nhanh:

```bash
git remote -v
git branch --show-current
git status
git fetch --all --prune
```

## 3. Branch Strategy

12. Phân chia branch theo mục đích:

| Branch | Mục đích |
|---|---|
| `main` | Source code Production. Chỉ nhận merge từ `develop` hoặc `hotfix/*`. |
| `develop` | Tích hợp và kiểm thử. |
| `feature/*` | Phát triển chức năng. |
| `fix/*` | Sửa lỗi. |
| `hotfix/*` | Sửa lỗi Production khẩn cấp (tách từ `main`, merge về cả `main` và `develop`). |
| `refactor/*` | Cải thiện cấu trúc code. |
| `docs/*` | Cập nhật tài liệu. |
| `chore/*` | Cấu hình và bảo trì. |

13. Không phát triển trực tiếp trên branch `main`.
14. Mỗi nhiệm vụ phải sử dụng branch riêng, ngoại trừ trường hợp được Project Manager cho phép.
15. Khi nhiều AI Agent làm việc song song, sử dụng Git Worktree và branch riêng cho từng Agent.
16. Không tự ý xóa branch hoặc Worktree đang được thành viên khác sử dụng.

Quy ước tên branch: kebab-case, có thể kèm mã issue, ví dụ `feature/123-product-filter`.
Hướng merge: `feature/*`, `fix/*`, `refactor/*`, `docs/*`, `chore/*` → `develop` → `main`.

## 4. Quy tắc Commit

17. Trước mỗi commit, bắt buộc:
    - Kiểm tra Git status và Git diff.
    - Kiểm tra toàn bộ staged changes (`git diff --staged`).
    - Kiểm tra đúng phạm vi nhiệm vụ.
    - Kiểm tra lỗi bảo mật và thông tin bí mật.
    - Chạy lint, typecheck và các bài test liên quan.
    - Review lại các thay đổi.
18. Sử dụng Conventional Commits với cấu trúc `type(scope): description`.
    - `type`: `feat`, `fix`, `docs`, `test`, `chore`, `refactor`, `perf`, `style`, `ci`, `build`.
    - `scope`: tên module/app, ví dụ `products`, `auth`, `admin`, `frontend`, `ci`, `repo`.
    - `description`: tiếng Anh, thể mệnh lệnh, chữ thường, không có dấu chấm cuối.
    - Ví dụ: `feat(products): add product filtering`, `fix(auth): resolve refresh token error`, `docs(api): update API documentation`, `test(cart): add checkout test cases`, `chore(ci): configure verification workflow`.
19. Một commit chỉ nên giải quyết một mục đích rõ ràng.
20. Không sử dụng commit message chung chung như `update`, `fix bug` hoặc `final code`.
21. Không stage toàn bộ file một cách thiếu kiểm soát (`git add .`, `git add -A`). Phải kiểm tra và chỉ stage các file thuộc phạm vi nhiệm vụ.
22. Không tự ý commit khi chưa được người dùng yêu cầu hoặc ủy quyền.

## 5. Quy tắc Push

23. Trước khi push, bắt buộc kiểm tra:
    - Đúng repository và remote.
    - Đúng branch đích.
    - Lịch sử commit (`git log --oneline origin/<branch>..HEAD`).
    - Các thay đổi chưa được review.
    - Tình trạng đồng bộ với remote.
    - Kết quả lint, typecheck, test và build.
    - Thông tin bí mật hoặc dữ liệu nhạy cảm.
24. Không push code trực tiếp vào `main`.
25. Không push file chứa mật khẩu, API Key, Access Token, SSH Private Key hoặc Database Credential.
26. Không push `node_modules`, build output, cache, log và file tạm không cần thiết.
27. Không sử dụng force push, `reset --hard`, `clean` hoặc thao tác phá hủy dữ liệu Git khi chưa được phê duyệt rõ ràng.
28. Không tự ý push khi chưa được yêu cầu hoặc ủy quyền.
29. Nếu một bước kiểm thử bắt buộc thất bại, phải dừng push và báo cáo nguyên nhân.

## 6. Pull Request và Code Review

30. Mọi thay đổi vào branch được bảo vệ phải thông qua Pull Request.
31. Pull Request (theo [template](../../.github/pull_request_template.md)) phải mô tả đầy đủ:
    - Mục tiêu thay đổi.
    - Danh sách chức năng đã thực hiện.
    - Các module bị ảnh hưởng.
    - Kết quả kiểm thử.
    - Thay đổi Database hoặc API.
    - Rủi ro và phương án rollback nếu cần.
32. Bắt buộc Code Review trước khi merge.
33. Phải xử lý các lỗi nghiêm trọng và giải quyết review conversation trước khi merge.
34. Không tự approve Pull Request của chính mình để bỏ qua quy trình kiểm duyệt.
35. Không tự ý merge vào `main` hoặc `develop` khi chưa được phê duyệt hoặc chưa có quyền được ủy quyền.
36. Không bỏ qua Required Status Checks hoặc Branch Protection.

### GitHub Ruleset (đề xuất cho `main` và `develop`)

- Require Pull Request before merging.
- Require Approvals: ít nhất 1.
- Require Status Checks: workflow `verify`.
- Require Conversation Resolution.
- Block Force Push.
- Restrict Branch Deletion.
- Không có bypass ngoài danh sách được PM phê duyệt.

Không tự ý tạo hoặc thay đổi Ruleset trên GitHub nếu chưa được cấp quyền và phê duyệt.

## 7. Quy tắc CI/CD

37. Phân chia pipeline thành các giai đoạn: Install dependencies → Lint → Typecheck → Unit Test → Integration Test → Build → Deployment → Post-deployment verification.
38. Pipeline phải dừng khi một bước kiểm tra bắt buộc thất bại.
39. Chỉ deploy artifact hoặc phiên bản commit đã vượt qua các bước kiểm tra cần thiết.
40. Không tự sửa workflow chỉ để bỏ qua lỗi kiểm thử hoặc làm CI chuyển sang trạng thái thành công.
41. Phân biệt rõ môi trường Development, Staging và Production.
42. Không sử dụng thông tin môi trường Production cho các bài kiểm thử Development.
43. Sử dụng GitHub Secrets (hoặc cơ chế quản lý bí mật được phê duyệt) để lưu thông tin triển khai.
44. Không in giá trị Secrets ra log.
45. Chỉ cấp quyền cho workflow ở mức tối thiểu cần thiết (mặc định `permissions: contents: read`).

Workflow trong dự án:

| File | Vai trò | Trạng thái |
|---|---|---|
| `.github/workflows/verify.yml` | Chạy install, lint, typecheck, test, build cho `frontend`, `admin`, `backend` khi có PR vào `develop`/`main` | Đã tạo |
| `.github/workflows/deploy.yml` | Khung triển khai, chỉ chạy thủ công (`workflow_dispatch`) theo GitHub Environment | Chưa kích hoạt: chờ thông tin môi trường và phê duyệt |

## 8. Quy tắc Deployment Production

46. Chỉ deploy Production từ branch `main`, release hoặc commit đã được phê duyệt.
47. Không tự ý deploy Production khi chưa được ủy quyền, ngoại trừ pipeline tự động đã được Project Manager phê duyệt từ trước.
48. Trước khi deploy, kiểm tra:
    - Kết quả CI/CD.
    - Cấu hình môi trường.
    - Khả năng kết nối Database.
    - Migration cần thực hiện.
    - Phiên bản hiện tại đang hoạt động.
    - Phương án sao lưu và rollback.
49. Không thực hiện migration phá hủy dữ liệu khi chưa được phê duyệt.
50. Nếu deployment thất bại, phải kiểm tra nguyên nhân trước khi thử lại.
51. Sau khi deploy, bắt buộc kiểm tra Health Check (`GET /api/v1/health`), HTTP Response, API và chức năng quan trọng.
52. Không báo deploy thành công chỉ vì workflow hiển thị màu xanh. Phải xác minh dịch vụ thực tế đang hoạt động.
53. Nếu phát hiện lỗi nghiêm trọng sau deployment, thực hiện hoặc đề xuất rollback theo quyền hạn được cấp.
54. Ghi nhận phiên bản, commit SHA và thời điểm deployment (vào `docs/management/CHANGELOG.md` hoặc GitHub Release).

## 9. Quy tắc báo cáo của AI Agent

55. Sau mỗi nhiệm vụ liên quan đến Git hoặc Deployment, phải báo cáo:
    - Repository và branch hiện tại.
    - Danh sách thay đổi.
    - Kết quả lint, typecheck, test và build.
    - Kết quả Code Review.
    - Commit SHA nếu đã commit.
    - Pull Request URL nếu đã tạo.
    - Trạng thái CI/CD.
    - Trạng thái deployment.
    - Các lỗi và rủi ro còn tồn tại.
56. Tuyệt đối không báo đã commit, push, merge, test hoặc deploy thành công khi chưa có kết quả xác minh thực tế.
57. Khi phát hiện lỗi ngoài phạm vi nhiệm vụ, phải ghi nhận và xin phép trước khi mở rộng phạm vi sửa chữa.

## 10. Nguyên tắc ưu tiên cao nhất

**Bảo toàn mã nguồn, dữ liệu, lịch sử Git và môi trường Production luôn được ưu tiên hơn tốc độ hoàn thành nhiệm vụ.**

AI Agent không được tự ý thực hiện hành động có khả năng gây mất dữ liệu, thay đổi quyền truy cập, phá vỡ hệ thống hoặc ảnh hưởng đến Production khi chưa được phê duyệt.
