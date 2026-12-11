#include <stdio.h>
#include <limits.h>
int main() {
    unsigned int u = 0; u = u - 1; printf("%u\n", u);
    unsigned char uc = 250; uc = uc + 10; printf("%d\n", uc);
    char c = 'A' + 2; printf("%c %d\n", c, c);
    short s = 32767; s = s + 1; printf("%d\n", s);
    int big = 2147483647; long long ll = (long long)big + 1; printf("%lld\n", ll);
    printf("%d %d\n", INT_MAX, INT_MIN);
    printf("%u\n", (unsigned)INT_MAX + 1u);
    int x = 50000; long long sq = (long long)x * x; printf("%lld\n", sq);
    printf("%zu %zu %zu %zu %zu\n", sizeof(char), sizeof(short), sizeof(int), sizeof(float), sizeof(double));
    printf("%zu %zu\n", sizeof(long long), sizeof(int[10]));
    printf("%d\n", 'a' - 'A');
    printf("%d %d %d\n", 7 & 3, 7 | 8, 5 ^ 3);
    printf("%d %d\n", 1 << 10, -16 >> 2);
    int y = 4; printf("%d\n", y > 2 ^ 3);
    printf("%d %d %d\n", !5, !0, 3 && 0 || 2);
    float f = 0.1f; printf("%d\n", f == 0.1);
    printf("%d\n", (int)(0.1 + 0.2 == 0.3));
    return 0;
}
