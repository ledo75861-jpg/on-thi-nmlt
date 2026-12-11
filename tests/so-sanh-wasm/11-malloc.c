#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int *taoMang(int n) { int *a = (int *)malloc(n * sizeof(int)); for (int i = 0; i < n; i++) a[i] = i * i; return a; }
int main() {
    int n; scanf("%d", &n);
    int *a = taoMang(n); long s = 0; for (int i = 0; i < n; i++) s += a[i]; printf("%ld\n", s);
    a = (int *)realloc(a, 2 * n * sizeof(int)); for (int i = n; i < 2 * n; i++) a[i] = -i; printf("%d %d\n", a[n - 1], a[2 * n - 1]);
    free(a);
    int *c = (int *)calloc(5, sizeof(int)); printf("%d %d\n", c[0], c[4]); free(c);
    char *s2 = (char *)malloc(20); strcpy(s2, "dong"); strcat(s2, " cap"); printf("%s\n", s2); free(s2);
    int **m = (int **)malloc(3 * sizeof(int *));
    for (int i = 0; i < 3; i++) { m[i] = (int *)malloc(4 * sizeof(int)); for (int j = 0; j < 4; j++) m[i][j] = i * 10 + j; }
    printf("%d %d\n", m[2][3], m[1][0]);
    for (int i = 0; i < 3; i++) free(m[i]); free(m);
    for (int k = 0; k < 1000; k++) { int *t = malloc(1000 * sizeof(int)); t[999] = k; free(t); }
    printf("ok\n");
    return 0;
}
