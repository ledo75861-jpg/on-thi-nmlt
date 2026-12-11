#include <stdio.h>
#include <math.h>
int main() {
    double v[] = {0, 1, 2, 2.25, 10, 0.5, 1e6, 3.999};
    for (int i = 0; i < 8; i++)
        printf("%.6f %.6f %.6f %.6f %.6f %.6f\n", sqrt(v[i]), pow(v[i], 3), pow(2, v[i]), fabs(-v[i]), floor(v[i] + 0.5), ceil(v[i] - 0.5));
    printf("%.4f %.4f %.4f\n", pow(2, 0.5), pow(-8, 1.0/3), pow(10, -2));
    printf("%.10f %.10f\n", sqrt(2), pow(1.1, 10));
    printf("%.6f %.6f %.6f\n", sin(1.0), cos(1.0), exp(1.0));
    printf("%.6f %.6f\n", log(10.0), log10(1000.0));
    printf("%d %d\n", (int)sqrt(49), (int)pow(10, 2));
    printf("%.0f %.0f %.0f %.0f\n", round(2.5), round(-2.5), round(0.49999), floor(-1.5));
    printf("%.3f %.3f\n", fmod(7.5, 2), fabs(-0.0));
    printf("%d\n", (int)fabs(-5));
    return 0;
}
