# Định dạng dữ liệu nội dung

Tài liệu này là "hợp đồng" giữa bộ máy trang và các thread soạn nội dung. Mọi thứ ở đây đều được
`npm run kiem-tra` kiểm tự động; pull request không qua script thì không được gộp.

## 1. Mỗi chương một thư mục

```
content/
  _mau/                 chương mẫu rỗng: chép thư mục này để bắt đầu (build bỏ qua thư mục có dấu _)
  c05/
    chuong.yaml         tên chương, các mục theo đề cương
    the.yaml            thẻ học, theo đúng thứ tự người học đi qua
    cau-hoi.yaml        câu trắc nghiệm và câu điền kết quả (cả câu luyện tập lẫn câu để riêng cho thi thử)
    bai-code/
      c05-tong-chia-het.yaml   mỗi bài code một file, tên file = mã bài
    hinh/               hình dùng trong thẻ (svg, png)
```

- Thread nội dung **chỉ thêm và sửa file trong thư mục chương của mình**. Không sửa `src/`, `tools/`,
  `config/`, `docs/` hay thư mục chương khác. Nhờ vậy các pull request chạy song song không đụng nhau.
- Danh sách chương trên trang do bước build tự tạo từ các thư mục `content/c0X/`. Không có file mục lục chung.
- Tên thư mục là mã chương: `c01` … `c09`.

## 2. Mã (id)

- Mọi thẻ, câu hỏi, bài code có một mã riêng, **cố định**: tiến độ của người học được lưu theo mã này.
  Đã gộp vào nhánh chính thì không đổi mã nữa (sửa nội dung thì được).
- Dạng: `c05-` + chữ thường không dấu, số, gạch nối. Ví dụ `c05-for-dau-cham-phay`. Không đánh số
  thứ tự kiểu `c05-cau-1`, vì thêm bớt câu sẽ làm số lệch nghĩa.
- Mã không được trùng trong toàn bộ trang.

## 3. `chuong.yaml`

```yaml
ma: c05
so: 5
ten: Các cấu trúc lặp              # theo đề cương
trong_pham_vi_thi: true           # chương thuộc phạm vi thi cuối kỳ (L.O.3.1, 3.2)
gioi_thieu: Một câu giới thiệu chương (không bắt buộc).
muc:                              # các mục theo đề cương; mọi thẻ/câu/bài phải thuộc một mục ở đây
  "5.1": Cấu trúc while
  "5.2": Cấu trúc for
  "5.3": Cấu trúc do-while
  "5.4": Sự lồng nhau của các cấu trúc
```

Tên mục của 9 chương theo đề cương DCMH.CO1003.3.1 có ở cuối tài liệu (mục 9).

## 4. Thẻ học (`the.yaml`)

Danh sách thẻ, **theo thứ tự học**. Người học thấy từng thẻ một và bấm "Đã hiểu, tiếp".
Thứ tự nên là: khái niệm, cú pháp → code mẫu giải thích từng dòng → bẫy hay gặp → mở rộng.

```yaml
- id: c05-for-cu-phap
  muc: "5.2"
  tieu_de: Cấu trúc for
  loai: khai-niem          # khai-niem | code-mau | bay | mo-rong | tom-tat
  khoi:                    # các khối nội dung, hiện theo thứ tự
    - md: |
        Muốn in 1, 2, 3 mà không viết ba lệnh printf thì làm thế nào?   (mở đầu bằng câu hỏi đời thường)
        **Vòng for** là ... (Markdown; không viết code trong khối md)
        Hình 5.1 cho thấy thứ tự chạy của for.
    - hinh: hinh/for.svg
      chu_thich: Hình 5.1. Thứ tự chạy của vòng for
    - code: |
        #include <stdio.h>
        int main() {
            for (int i = 1; i <= 3; i++)
                printf("%d ", i);
            return 0;
        }
      output: "1 2 3 "     # BẮT BUỘC nếu code có main; script so với gcc
      stdin: "..."         # nếu chương trình đọc dữ liệu
      chay_thu: true       # cho người học sửa code trong thẻ rồi chạy (trình chạy của trang)
      dong:                # giải thích từng dòng; người học bấm ← → để đi qua
        - dong: 3
          y: Biến i bắt đầu bằng 1 ...
        - dong: "4-5"
          y: ...
```

Thẻ bẫy: **mỗi thẻ một bẫy**, code là chương trình đầy đủ có dòng printf in ra kết quả.

```yaml
- id: c05-bay-cham-phay-sau-for
  muc: "5.2"
  tieu_de: Dấu chấm phẩy ngay sau `for`
  loai: bay
  khoi:
    - bay: Dấu chấm phẩy ngay sau ngoặc của for
      code: |
        #include <stdio.h>
        int main() {
            int i;
            for (i = 0; i < 5; i++);
            printf("%d", i);
            return 0;
        }
      output: "5"
      chay_thu: true
      giai_thich: |
        Dấu `;` là một lệnh rỗng ...
      nguon: Quiz 4, câu 3   # bẫy lấy từ đề cũ/quiz thì ghi nguồn
```

Quy tắc (script kiểm những gì kiểm được; phần còn lại người soạn tự kiểm):
- **Mỗi thẻ một ý, dài khoảng một màn hình laptop.** Script ước độ dài thẻ (chữ 70 ký tự một dòng,
  code một dòng một dòng, hình khoảng 12 dòng): trên 32 dòng thì cảnh báo, trên 45 dòng thì báo lỗi.
  Ý lớn thì tách thành nhiều thẻ liên tiếp. Ví dụ thẻ mở đầu chương 5 tách thành 3 thẻ: vòng lặp là gì
  và các phần của nó / while và do-while kèm Hình 5.1 / hai chương trình so sánh.
- **Mỗi thẻ bẫy chỉ một bẫy** (script báo lỗi nếu một thẻ có từ 2 khối `bay`).
- **Code trong thẻ phải hiện đủ phần đã chạy, kể cả dòng printf**, để người đọc thấy số nào là của biến
  nào. Code có `output` phải là chương trình đầy đủ có `main`; thẻ không dùng `kiem_tra.chuong_trinh`
  (khuôn này chỉ dành cho câu hỏi, nơi đề thi thật cũng cho một đoạn lệnh).
- Khối `hinh` phải đặt **ngay sau** khối `md` nhắc đúng "Hình <số>" đó; `chu_thich` bắt đầu bằng "Hình <số>".
  Chú thích chỉ nằm ở `chu_thich`, **không vẽ lại chú thích bên trong file hình**.
- **Nhãn trong hình dùng đúng tên như trong chữ** (và đúng thuật ngữ slide), và hình vẽ đủ mọi phần
  mà chữ nhắc tới. Chữ nói "ba phần Khởi động, Thân, Điều khiển" thì hình phải có ba khối mang đúng ba tên đó.
- **Hình SVG phải đọc rõ ở cả nền sáng và nền tối.** Build tạo sẵn bản tối cho mỗi hình, trang hiện bản
  khớp nút đổi giao diện (tools/lib/hinh.mjs). Viết hình theo một trong ba kiểu: nét và chữ dùng
  `currentColor`; hoặc có khối `@media (prefers-color-scheme: dark) {...}` trong `<style>`; hoặc màu viết cứng
  nằm trong bảng `BANG_TOI`. Màu cứng ngoài bảng, dấu `&` hay `<` chưa viết thành `&amp;` `&lt;` thì script báo lỗi.
  Chữ trong hình không được tràn ra ngoài khung `viewBox` (sẽ bị cắt).
- **Thẻ khái niệm mở đầu bằng một câu hỏi đời thường** mà khái niệm đó trả lời, rồi mới tới định nghĩa.
  Ví dụ: "Muốn máy làm một việc 100 lần mà không phải viết 100 dòng thì làm thế nào?"
- `output` là kết quả của gcc 64-bit. Script chạy gcc, clang và trình chạy của trang; khác nhau là lỗi.
- `chay_thu: true` cho người học sửa code ngay trong thẻ (ví dụ thay số) rồi chạy. Nên bật cho code mẫu
  mà đổi số sẽ thấy điều thú vị.
- Tiêu đề thẻ, tiêu đề bẫy được viết bằng Markdown một dòng: code trong tiêu đề đặt trong dấu `` ` ``.

## 5. Câu hỏi (`cau-hoi.yaml`)

```yaml
- id: c05-tong-for-nhan-3
  loai: trac-nghiem        # trac-nghiem | dien
  nhom: luyen-tap          # luyen-tap (mặc định) | thi-thu (để riêng cho đề thi thử, không hiện khi luyện)
  the: c05-for-code-mau    # thẻ kiến thức; làm sai thì hiện nút "Xem lại thẻ" mở thẻ này
  muc: "5.2"
  do_kho: 2                # 1 | 2 | 3 (không bắt buộc)
  nguon:
    loai: de-cu            # de-cu | quiz | moi
    chi_tiet: Đề HK171, câu 1, mã đề 1711   # bắt buộc với de-cu và quiz
  de: Sau đoạn lệnh, chương trình in ra gì?
  code: |
    #include <stdio.h>
    int main() {
        int i, j = 1, s = 0;
        for (i = 0; i < {{n}}; ++i) {
            s = s + j;
            j = j * {{k}};
        }
        printf("%d", s);
        return 0;
    }
  dap_an: "{{s}}"          # trắc nghiệm: nội dung phương án đúng; điền: đáp án
  sai:                     # trắc nghiệm: đúng 3 phương án sai, mỗi cái có lý do sai
    - chon: "{{s_thieu}}"
      vi_sao: Đếm thiếu một vòng ...
    - chon: "{{j_cuoi}}"
      vi_sao: Đây là giá trị của j ...
    - chon: "{{s_thua}}"
      vi_sao: Đếm thừa một vòng ...
  giai_thich: |
    s cộng lần lượt 1, {{k}}, ... nên s = {{s}}.
  bien_the:                # các bộ số tạo sẵn lúc soạn, mỗi bộ đều được chạy gcc
    - { n: 4, k: 3, s: 40, s_thieu: 13, j_cuoi: 81, s_thua: 121 }
    - { n: 3, k: 4, s: 21, s_thieu: 5, j_cuoi: 64, s_thua: 85 }
    - { n: 5, k: 2, s: 31, s_thieu: 15, j_cuoi: 32, s_thua: 63 }
```

Câu điền kết quả giống hệt, chỉ khác `loai: dien`, không có `sai`, có thể thêm `dap_an_khac: [...]`
nếu có nhiều cách viết đúng. Trang so câu điền **theo giá trị** (3.5 = 3.50, bỏ khoảng trắng thừa).

### Kiểm đáp án bằng gcc

- Câu có `code` mặc định được kiểm kiểu `output`: chạy code, stdout phải bằng `dap_an` (câu điền: so theo giá trị).
- Code chỉ là một đoạn: thêm `kiem_tra.chuong_trinh` chứa `{{CODE}}`.
- Đáp án không phải output (ví dụ "vòng lặp chạy bao nhiêu lần", "hàm này tính gì"): dùng
  ```yaml
  kiem_tra:
    kieu: chuong-trinh
    chuong_trinh: |        # chương trình in ra một dòng chứng minh đáp án; có thể chứa {{CODE}}
      ...
    ket_qua: "OK"          # stdout mong đợi của chương trình trên
  ```
- Câu hỏi về lỗi biên dịch: `kiem_tra: { kieu: loi-bien-dich }` (gcc và clang phải cùng báo lỗi).
- Câu có code cần **ít nhất 3 biến thể**. Câu thật sự không đổi số được thì ghi lý do vào `khong_doi_so`.
- Lời giải và phương án sai dùng `{{biến}}` để luôn khớp số của biến thể. Mọi biến dùng trong câu phải có ở mọi biến thể.
- Biến thể phải **giữ nguyên cái bẫy** của câu gốc (script không tự kiểm được điều này, người soạn tự kiểm).

### Phương án trắc nghiệm

- Đúng 4 phương án (1 đúng + 3 sai). Trang xáo thứ tự, nên **không dùng** "Cả A và B", "Tất cả các
  đáp án trên", "A và C"… (script báo lỗi).
- Độ dài các phương án nên gần bằng nhau; script cảnh báo khi chênh nhiều hoặc khi đáp án đúng dài nhất.
- Mỗi phương án sai có `vi_sao` nói rõ sai ở đâu, viết thành một câu dễ hiểu.

## 6. Bài code (`bai-code/<mã>.yaml`)

```yaml
id: c05-tong-chia-het
loai: ham                  # ham: người làm viết hàm | chuong-trinh: viết cả chương trình
nhom: luyen-tap            # hoặc thi-thu (câu tự luận để riêng cho đề thi thử)
tieu_de: Tổng các số chia hết cho k
muc: "5.2"
the: c05-for-code-mau
do_kho: 1                  # đề thi thử: câu khó nhất lấy 1,5 điểm
nguon: { loai: moi }
de: |
  Viết hàm `int tongChiaHet(int n, int k)` ...
chuong_trinh: |            # chỉ với loai: ham. {{BAI_LAM}} là chỗ cắm code người làm
  #include <stdio.h>
  {{BAI_LAM}}
  int main() {
      int n, k;
      scanf("%d %d", &n, &k);
      printf("%d\n", tongChiaHet(n, k));
      return 0;
  }
khung: |                   # code có sẵn trong ô soạn (phải biên dịch được)
  int tongChiaHet(int n, int k) {
      int tong = 0;
      // Viết code ở đây
      return tong;
  }
goi_y:                     # gợi ý từng bước; mở hết gợi ý mới cho xem lời giải
  - ...
  - ...
loi_giai: |                # lời giải mẫu, phải qua mọi testcase
  ...
giai_thich: |
  ...
gioi_han_ms: 2000          # không bắt buộc
test:
  - { vao: "10 3", ra: "18" }                               # testcase hiện (ít nhất 2)
  - { vao: "20 5", ra: "50" }
  - { vao: "0 3", ra: "0", an: true, bien: "n = 0" }        # testcase ẩn (ít nhất 3)
  - { vao: "1 1", ra: "1", an: true, bien: "n = 1" }
  - { vao: "-5 2", ra: "0", an: true, bien: "số âm" }
```

- Testcase ẩn phải có trường hợp biên và ghi trong `bien`: n = 0, n = 1, số âm, chuỗi rỗng… tùy bài.
- Bài đọc/ghi file: `tep_vao: { input.txt: "5 8 7" }` và `tep_ra: { output.txt: "8" }` trong từng testcase.
- Trang so output dễ dãi: bỏ dấu cách cuối dòng và dòng trống ở cuối.
- `ra` phải đúng bằng output của `loi_giai` khi chạy gcc **và** khi chạy trên trang.

## 7. Những gì làm kết quả khác nhau giữa các máy

Trình chạy của trang là clang biên dịch ra WebAssembly (máy 32-bit). Đã so với gcc: printf/scanf số
thực, math.h, chia và chia dư số âm, chuỗi, mảng 2 chiều, con trỏ, struct, đệ quy, malloc, file đều
giống hệt (`npm run so-sanh-wasm`). Chỗ khác:

| Trường hợp | Quy tắc |
|---|---|
| `sizeof(long)`, `sizeof(con trỏ)` (trang: 4, gcc 64-bit: 8) | Câu trắc nghiệm/điền vẫn dùng được, đáp án theo bảng kích thước trong slide, không có thì theo gcc 64-bit, và **ghi "máy 64-bit" trong đề**. Không dùng trong bài chấm bằng testcase. |
| `long` chỉ 4 byte trên trang | Bài cần số lớn thì đề ghi rõ dùng `long long`; testcase không dựa vào long 8 byte. Trang báo lỗi tràn số thay vì in số sai. |
| `rand()` | Loại câu có kết quả phụ thuộc dãy số cụ thể. Câu về khoảng giá trị, cách dùng rand thì giữ. |
| Thứ tự tính tham số `printf("%d %d", f(), x)` | Loại hết (chuẩn C không quy định). |
| Hành vi không xác định: `a = ++a + a--`, biến chưa gán, tràn số có dấu, chia 0, vượt mảng | Loại. Script biên dịch với sanitizer và `-Werror=sequence-point` nên tự bắt. |

## 8. Cách viết (lặp lại từ hướng dẫn của project)

- Tên chương và phạm vi theo đề cương; thuật ngữ theo slide của môn. Môn dùng C: ví dụ `cout` trong slide viết lại bằng `printf`.
- Giải thích một từ hay ký hiệu trước khi dùng nó.
- Nói lý do bằng một câu dễ hiểu; không đưa bảng giá trị rồi để người đọc tự rút ra quy luật.
- Bước nào không hiển nhiên thì giải thích từng bước một.
- Dùng lại kết quả của thẻ trước thì nhắc lại kết quả đó ngay tại chỗ, không chỉ ghi "xem thẻ trước".
- Hình đặt ngay sau đoạn chữ nói về nó, dùng đúng tên và số như trong đoạn chữ.
- Công thức phức tạp không viết dồn trên một dòng.
- Thẻ khái niệm mở đầu bằng một câu hỏi đời thường mà khái niệm trả lời, rồi mới định nghĩa.
- Mỗi thẻ một ý, khoảng một màn hình laptop; mỗi bẫy một thẻ; code trong thẻ hiện đủ, kể cả printf.
- Nhãn trong hình đúng tên như trong chữ, vẽ đủ các phần chữ nhắc tới.

Mẹo YAML: chuỗi có dấu `:`, `#`, `{`, `,` (trong dạng `{ a: b }`) hoặc bắt đầu bằng `*`, `"`, `'`, `%`, `@`
thì đặt trong dấu nháy kép; văn bản nhiều dòng và code dùng `|`.

## 9. Số lượng mỗi chương (người dùng chốt ngày 11/12/2026)

Phần "để riêng" (`nhom: thi-thu`) đủ cho 4 đề thi thử không trùng nhau: 64 trắc nghiệm, 20 điền, 12 tự luận.
Cách chia trắc nghiệm mỗi đề theo đề cương hiện hành (`config/site.yaml`): c02 1, c03 1, c04 4, c05 5, c06 4, c07 1.
Điền và tự luận để riêng chia theo tỷ lệ chương chính của các câu trong đề HK171 và HK182.

| Thread | Luyện tập: trắc nghiệm + điền + bài code | Để riêng: trắc nghiệm + điền + tự luận |
|---|---|---|
| Ch1 + Ch9 | Ch1: 20 + 0 + 0; Ch9: 15 + 0 + 5 | Ch9: 0 + 0 + 2 |
| Ch2 + Ch3 | 40 + 15 + 6 | c02: 4 + 4 + 0; c03: 4 + 5 + 0 |
| Ch4 | 32 + 29 + 8 | 16 + 2 + 0 |
| Ch5 | 32 + 30 + 10 | 20 + 5 + 5 |
| Ch6 | 32 + 30 + 10 | 16 + 4 + 5 |
| Ch7 | 20 + 15 + 15 | 4 + 0 + 0 |
| Ch8 | 10 + 5 + 10 (câu cơ bản) | 0 |

- Chương 4–6: phần tăng thêm là câu điền dạng dò code; mỗi câu kiểm một ý hoặc một bẫy khác với các câu đã có (đổi số đã có biến thể lo).
- Câu tự luận để riêng của chương 5–6 nên dùng mảng như đề thật.
- Nguồn câu: đề cũ (`de-thi/ngan-hang-de-cu.json`), quiz (`de-thi/quiz-nmlt.json`) và câu mới soạn theo đề cương.

### Mục theo đề cương

| Chương | Mục |
|---|---|
| 1. Giới thiệu về máy tính và lập trình | 1.1 Tổ chức máy tính · 1.2 Ngôn ngữ lập trình · 1.3 Các công việc trong lập trình · 1.4 Giải thuật và dữ liệu |
| 2. Cấu trúc và thành phần của chương trình C | 2.1 Chương trình C đơn giản · 2.2 Phong cách lập trình · 2.3 Dữ liệu và kết xuất · 2.4 Dữ liệu và đọc dữ liệu · 2.5 Xử lý dữ liệu đơn giản |
| 3. Tổ chức dữ liệu trong chương trình | 3.1 Dữ liệu và kiểu dữ liệu · 3.2 Biến và khai báo biến · 3.3 Lưu trữ biến, stack · 3.4 Định nghĩa hằng · 3.5 Phép toán và biểu thức · 3.6 Kiểu cấu trúc (enum, struct) |
| 4. Cấu trúc rẽ nhánh | 4.1 if và if-else · 4.2 if lồng nhau · 4.3 switch |
| 5. Các cấu trúc lặp | 5.1 while · 5.2 for · 5.3 do-while · 5.4 Sự lồng nhau của các cấu trúc |
| 6. Tổ chức chương trình | 6.1 Dùng các hàm thư viện · 6.2 Một hàm đơn giản · 6.3 Các thành phần của hàm · 6.4 Truyền tham số bằng trị · 6.5 Đệ quy · 6.6 Tổ chức chương trình |
| 7. Sử dụng mảng | 7.1 Khai báo mảng một chiều · 7.2 Tổ chức bộ nhớ · 7.3 Truy xuất các phần tử · 7.4 Mảng ký tự (chuỗi) · 7.5 Mảng nhiều chiều · 7.6 Truyền mảng như tham số |
| 8. Sử dụng con trỏ | 8.1 Khai báo và gán trị cho con trỏ · 8.2 Lưu trữ biến, heap · 8.3 Cấp phát và thu hồi bộ nhớ · 8.4 Các phép toán với con trỏ · 8.5 Truyền con trỏ vào hàm · 8.6 Con trỏ và cấu trúc · 8.7 Con trỏ và mảng · 8.8 Con trỏ hàm (tự đọc) |
| 9. Sử dụng tập tin | 9.1 Khai báo tập tin · 9.2 Mở và đóng tập tin · 9.3 Lưu trữ và trích xuất dữ liệu · 9.4 Sử dụng macro |
