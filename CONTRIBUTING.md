# Đóng góp nội dung

1. Chép chương mẫu: `cp -r content/_mau content/c05`, rồi điền theo `docs/data-format.md`.
2. Mỗi chương một nhánh và một pull request. **Chỉ thêm, sửa file trong `content/cXX/` của chương mình.**
3. Trước khi mở pull request, chạy:
   ```
   npm run kiem-tra -- --chuong c05
   ```
   Script chạy gcc, clang và trình chạy của trang cho mọi câu có code, mọi biến thể, mọi testcase.
   Phải ra `0 lỗi`. Ghi dòng tổng kết của script (số câu, biến thể, testcase đã chạy) vào mô tả pull request.
4. CI chạy lại toàn bộ kiểm tra; không qua thì không gộp được.

## Danh sách tự kiểm trong pull request

- [ ] Tên chương, mục theo đề cương; thuật ngữ theo slide.
- [ ] Mọi đáp án có code lấy từ gcc (script đã kiểm); biến thể giữ bẫy của câu gốc.
- [ ] Không có câu phụ thuộc trình biên dịch (xem bảng ở `docs/data-format.md`, mục 7).
- [ ] Không có phương án kiểu "Cả A và B".
- [ ] Câu lấy từ đề cũ, quiz có `nguon.chi_tiet`.
- [ ] Bài code: lời giải qua hết testcase; testcase ẩn có trường hợp biên.
- [ ] Số câu luyện tập và câu để riêng đúng bảng ở `docs/data-format.md`, mục 9.
- [ ] Mã (id) đã có trên nhánh main không bị đổi.
