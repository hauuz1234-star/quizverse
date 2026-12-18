# QUIZVERSE — Netlify starter

Website tự học trắc nghiệm, chạy dạng static site và Netlify Function cho AI.

## Chức năng hiện có
- Dashboard, thư viện đề, tạo/sửa/xóa bộ đề.
- Làm trắc nghiệm, chấm điểm, giải thích, lưu lịch sử.
- Chia phiên học theo 10/20/30/50 câu hoặc tùy chỉnh.
- Trộn câu/đáp án, ẩn câu đã thuộc, theo dõi chuỗi đúng liên tiếp.
- Lưu câu sai vào sổ tay và lưu tiến độ trên trình duyệt.
- AI Tutor qua Netlify Function.
- Trích xuất PDF, DOCX, TXT và OCR ảnh ở trình duyệt; tạo câu hỏi bằng AI.
- Light/Dark mode, responsive.

## Chạy thử trên máy
Cần Node.js và Netlify CLI:
```bash
npm install -g netlify-cli
netlify dev
```
Mở URL được Netlify CLI cung cấp. Dùng `netlify dev` để kiểm tra Netlify Function; mở `index.html` trực tiếp sẽ không chạy endpoint AI.

## Deploy lên Netlify
1. Đưa toàn bộ thư mục này lên GitHub.
2. Netlify → Add new site → Import an existing project → chọn repository.
3. Build command để trống; Publish directory là `.`.
4. Deploy site.

## Bật AI Tutor và AI tạo đề
Trong Netlify: Site configuration → Environment variables, thêm:
- `AI_API_KEY` = API key của nhà cung cấp AI.
- `AI_BASE_URL` = `https://api.openai.com/v1` (hoặc endpoint tương thích OpenAI của nhà cung cấp).
- `AI_MODEL` = tên model mà tài khoản API của bạn được phép sử dụng, ví dụ `gpt-4o-mini`.

Sau đó trigger redeploy. Không đưa API key vào `app.js`, HTML hoặc GitHub.

## Giới hạn và lưu ý
- Đây là bản MVP frontend-first. Dữ liệu bộ đề, lịch sử, câu sai và tiến độ đang lưu trong localStorage của trình duyệt; chưa đồng bộ giữa nhiều thiết bị/tài khoản.
- AI endpoint dùng định dạng OpenAI Chat Completions tương thích. Nếu nhà cung cấp không hỗ trợ `response_format: json_object`, cần điều chỉnh function.
- PDF, DOCX, PPTX, TXT và OCR ảnh được trích xuất ở trình duyệt. Có thể chọn file từ laptop hoặc kéo-thả vào khung tải tài liệu.
- Với tài liệu scan, chất lượng OCR phụ thuộc độ rõ ảnh và ngôn ngữ OCR.
- Không tải tài liệu chứa thông tin nhạy cảm nếu bạn không muốn gửi nội dung trích xuất tới nhà cung cấp AI.
- Trước khi dùng quy mô lớn, cần bổ sung đăng nhập, database, lưu trữ file, giới hạn dung lượng upload, rate limiting và kiểm soát chi phí API.

## Các cập nhật giao diện
- Sửa luồng bắt đầu luyện tập, chọn đáp án, hiển thị phản hồi, chuyển câu và kết thúc phiên.
- Khung tài liệu được bố trí lại; hỗ trợ chọn file trực tiếp hoặc kéo-thả.
- Hỗ trợ trích xuất PPTX qua JSZip.
- Lần đầu mở website sẽ yêu cầu nhập tên; tên được lưu trong localStorage và có thể sửa bằng nút avatar trên thanh trên cùng.
- Đã bỏ tên QUIZVERSE khỏi phần nhận diện chính và thêm xử lý ẩn badge "Powered by Netlify" nếu badge được chèn dưới dạng phần tử DOM có thể truy cập.
