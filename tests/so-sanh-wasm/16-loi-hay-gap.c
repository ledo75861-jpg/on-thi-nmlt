// Lỗi hay gặp của người mới mà gcc chỉ cảnh báo: trang phải biên dịch và chạy giống gcc,
// không được báo lỗi biên dịch.
#include <stdio.h>
int duong(int x) { if (x > 0) return 1; }   /* thiếu return ở nhánh còn lại */
int main() {
    int x = 7;
    if (1 < x < 5) printf("1 < x < 5 dung voi x = %d\n", x);  /* so sánh dây chuyền */
    printf("%d %d\n", 1 < x < 5, 10 > x > 5);
    if (x = 3) printf("gan trong dieu kien: x = %d\n", x);   /* gán thay vì so sánh */
    if (x & 1 == 1) printf("& thap hon ==\n");               /* thứ tự ưu tiên */
    if (x == 3);                                              /* chấm phẩy sau if */
        printf("luon in\n");
    printf("%d\n", duong(5));
    return 0;
}
