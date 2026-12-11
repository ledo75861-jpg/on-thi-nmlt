# Ôn thi Nhập môn lập trình (CO1003)

Trang tĩnh để ôn thi cuối kỳ môn Nhập môn lập trình (ĐH Bách Khoa TP.HCM, ngôn ngữ C):
học theo thẻ, luyện trắc nghiệm và điền kết quả, viết code chạy ngay trên trình duyệt, thi thử 90 phút.

Trang: https://ledo75861-jpg.github.io/on-thi-nmlt/

## Chạy trên máy

Cần Node 20+, gcc và clang (Ubuntu 24.04: gcc 13, clang 18).

```
npm ci
npm run kiem-tra          # kiểm tra nội dung trong content/ (gcc + clang + trình chạy trang)
npm test                  # test bộ máy
npm run so-sanh-wasm      # so trình chạy C của trang với gcc
npm run dev               # build vào dist/ và mở http://127.0.0.1:8080
```

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `content/cXX/` | Nội dung từng chương (thẻ, câu hỏi, bài code). Xem `docs/data-format.md`. |
| `content/_mau/` | Chương mẫu rỗng để chép. |
| `config/site.yaml` | Cấu hình chung: số câu mỗi lượt, cấu trúc đề thi thử, link báo lỗi. |
| `src/core/` | Phần dùng chung cho trang và script: chạy WebAssembly (WASI), so output. |
| `src/app/` | Giao diện trang. |
| `src/worker/` | Web Worker biên dịch (clang WebAssembly) và chạy chương trình. |
| `tools/` | Script kiểm tra nội dung, build, so sánh với gcc. |
| `tests/` | Test bộ máy và dữ liệu thử (`tests/fixtures/`). |

Trình chạy C là clang 22 biên dịch ra WebAssembly (gói `@yowasp/clang`), tải khoảng 27 MB một lần
khi mở phần code đầu tiên, sau đó lưu trong bộ nhớ đệm của trình duyệt (service worker).
Khác biệt với gcc 64-bit và cách xử lý: `docs/data-format.md`, mục 7.

Đóng góp nội dung: `CONTRIBUTING.md`.
