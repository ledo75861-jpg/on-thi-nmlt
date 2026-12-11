#include <stdio.h>
/* Giai thừa bằng long: gcc 64-bit dùng long 8 byte, trang (wasm32) dùng long 4 byte. */
long giaiThua(int n) { long kq = 1; for (int i = 2; i <= n; i++) kq *= i; return kq; }
int main() {
    int n;
    scanf("%d", &n);
    printf("%d! = %ld\n", n, giaiThua(n));
    return 0;
}
