#include <stdio.h>
int main() {
    int a[] = {7, -7, 7, -7, 0, 1, -1, 17, -17};
    int b[] = {2, 2, -2, -2, 3, 5, 5, -5, 5};
    for (int i = 0; i < 9; i++) printf("%d/%d=%d %d%%%d=%d\n", a[i], b[i], a[i] / b[i], a[i], b[i], a[i] % b[i]);
    printf("%d %f %f %d\n", 5 / 2, 5 / 2.0, (float)5 / 2, (int)(5 / 2.0));
    printf("%d %d\n", 10 % 3 * 2, -10 / 3 * 3 + -10 % 3);
    double t = 1 / 3; printf("%f\n", t);
    return 0;
}
