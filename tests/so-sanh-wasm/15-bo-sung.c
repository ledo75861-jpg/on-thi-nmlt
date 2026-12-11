#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int cmp(const void *a, const void *b) { return *(const int *)a - *(const int *)b; }
int dem = 0;
int f(void) { static int s = 0; s++; dem++; return s; }
int main() {
    int a[] = {5, -2, 9, 0, 3};
    qsort(a, 5, sizeof(int), cmp);
    for (int i = 0; i < 5; i++) printf("%d ", a[i]); printf("\n");
    f(); f(); int r3 = f(); printf("%d %d\n", r3, dem);
    printf("%d %d %ld\n", atoi("123abc"), atoi("-45"), strtol("ff", NULL, 16));
    printf("%.3f\n", atof("3.14159"));
    int x = 10; { int x = 20; printf("%d ", x); } printf("%d\n", x);
    char s[] = "abc"; s[1] = 'X'; printf("%s %zu\n", s, strlen(s));
    int m[2][3] = {1, 2, 3, 4, 5, 6}; printf("%d %d\n", m[1][0], *(*(m + 1) + 2));
    unsigned int u = 3; int i = -1; printf("%d\n", i < u);
    printf("%d\n", (int)'0' + 5);
    return 0;
}
