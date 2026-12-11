#include <stdio.h>
void hoanVi(int *a, int *b) { int t = *a; *a = *b; *b = t; }
void hoanViSai(int a, int b) { int t = a; a = b; b = t; }
void tang(int a[], int n) { for (int i = 0; i < n; i++) a[i]++; }
int *timMax(int *a, int n) { int *p = a; for (int i = 1; i < n; i++) if (a[i] > *p) p = &a[i]; return p; }
int main() {
    int x = 3, y = 7; hoanViSai(x, y); printf("%d %d\n", x, y); hoanVi(&x, &y); printf("%d %d\n", x, y);
    int a[5] = {5, 1, 9, 3, 9}; int *p = a;
    printf("%d %d %d\n", *p, *(p + 2), p[3]);
    p++; printf("%d %ld\n", *p, (long)(p - a));
    tang(a, 5); for (int i = 0; i < 5; i++) printf("%d ", a[i]); printf("\n");
    int *m = timMax(a, 5); printf("%d %ld\n", *m, (long)(m - a));
    int **pp = &p; **pp = 100; printf("%d\n", a[1]);
    int b = 10; int *q = &b; *q += 5; printf("%d\n", b);
    printf("%d\n", *a + 1); printf("%d\n", *(a + 1));
    const char *s = "con tro"; while (*s) putchar(*s++); putchar('\n');
    int *r = NULL; printf("%d\n", r == NULL);
    int v[3] = {1, 2, 3}; int *e = v + 3; int dem = 0; for (int *k = v; k < e; k++) dem += *k; printf("%d\n", dem);
    return 0;
}
