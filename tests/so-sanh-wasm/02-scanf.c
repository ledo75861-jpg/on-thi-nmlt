#include <stdio.h>
int main() {
    int a, b; float x; double y; char c; char s[50];
    int n1 = scanf("%d %d", &a, &b);
    int n2 = scanf("%f %lf", &x, &y);
    int n3 = scanf(" %c", &c);
    int n4 = scanf("%s", s);
    printf("%d %d %d %d\n", n1, n2, n3, n4);
    printf("%d %d %.3f %.3lf %c %s\n", a, b, x, y, c, s);
    int k, dem = 0, tong = 0;
    while (scanf("%d", &k) == 1) { dem++; tong += k; }
    printf("dem=%d tong=%d\n", dem, tong);
    printf("%d\n", scanf("%d", &k));
    return 0;
}
