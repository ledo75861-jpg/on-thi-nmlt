#include <stdio.h>
int main() {
    int i = 0, j = 1, s = 0;
    for (i = 0; i < 4; ++i) { s = s + j; j = j * 3; } printf("%d %d %d\n", i, j, s);
    int k; for (k = 0; k < 5; k++); printf("%d\n", k);
    int x = 2; switch (x) { case 1: printf("1"); case 2: printf("2"); case 3: printf("3"); break; default: printf("d"); } printf("\n");
    int a = 0; if (a = 3) printf("vao %d\n", a);
    int n = 10; while (n --> 0) if (n % 3 == 0) continue; else if (n == 2) break; printf("%d\n", n);
    int d = 0; do { d++; } while (d < 0); printf("%d\n", d);
    int c = 0; for (int p = 1; p <= 5; p++) for (int q = p; q <= 5; q++) c++; printf("%d\n", c);
    int m = 5, r = m > 3 ? m < 10 ? 1 : 2 : 3; printf("%d\n", r);
    int b1 = 4, b2 = 5; int z = b1++ + ++b2; printf("%d %d %d\n", b1, b2, z);
    if (0.1 + 0.2 > 0.3) printf("lon hon\n"); else printf("khong\n");
    int tong = 0; for (int t = 1; t <= 50; t++) if (t % 2 == 0 && t % 4 != 0) tong += t; printf("%d\n", tong);
    int h = 7; if (h > 5) if (h > 10) printf("A\n"); else printf("B\n");
    return 0;
}
