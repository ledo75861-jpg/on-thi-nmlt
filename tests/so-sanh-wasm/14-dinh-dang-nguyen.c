#include <stdio.h>
int main() {
    int a[] = {0, 7, -7, 255, 12345, -2147483647 - 1};
    for (int i = 0; i < 6; i++) printf("[%d] [%5d] [%-5d|] [%05d] [%+d] [%x] [%X] [%o] [%u] [%i]\n", a[i], a[i], a[i], a[i], a[i], a[i], a[i], a[i], (unsigned)a[i], a[i]);
    printf("%c%c%c %% %5c|\n", 72, 'i', 33, 'z');
    printf("%ld %lu %lld %llu\n", 123456L, 4000000000UL, -9000000000LL, 18000000000000000000ULL);
    printf("%10s|%-10s|%.3s|\n", "abc", "de", "xyzuvw");
    printf("%5.1f|%-8.3f|%08.2f|\n", 3.14159, -2.5, 9.999);
    char c = 'a'; c += 1; printf("%c %d %c\n", c, c, c + 1);
    printf("%d\n", printf("xin chao\n"));
    puts("puts tu xuong dong");
    printf("%.2f %.2f %.1f %.1f\n", 1.0 / 3, 2.0 / 3, 0.05, 0.15);
    printf("%d %.3f\n", 10 / 4 * 4, 10 / 4.0 * 4);
    return 0;
}
