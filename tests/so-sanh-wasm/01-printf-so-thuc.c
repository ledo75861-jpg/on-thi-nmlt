#include <stdio.h>
int main() {
    double d[] = {0, 1, -1, 3.5, 2.0/3, 1e-7, 123456789.125, 0.1+0.2, -0.000001, 1e20, 2.5, 3.5, 0.125, 1.005, 100, 1e15};
    float f = 3.14159f, g = 1.1f;
    for (int i = 0; i < 16; i++) {
        printf("[%f] [%.2f] [%.0f] [%e] [%.3e] [%g] [%.3g] [%10.3f] [%-10.2f|] [%+.1f]\n",
               d[i], d[i], d[i], d[i], d[i], d[i], d[i], d[i], d[i], d[i]);
    }
    printf("%f %.10f %f %.2f\n", f, f, g, g * 3);
    printf("%lf %5.1lf\n", 2.25, 9.95);
    printf("%d %d\n", (int)3.99, (int)-3.99);
    printf("%.2f %.2f %.2f %.2f\n", 0.125, 0.375, 2.675, 1.115);
    float tb = (7 + 8 + 9) / 3;
    float tb2 = (7 + 8 + 10) / 3.0;
    printf("%f %f %.2f\n", tb, tb2, tb2);
    return 0;
}
