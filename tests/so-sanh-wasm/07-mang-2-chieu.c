#include <stdio.h>
#define N 3
void inMaTran(int a[][N], int m) {
    for (int i = 0; i < m; i++) { for (int j = 0; j < N; j++) printf("%4d", a[i][j]); printf("\n"); }
}
int tongCheo(int a[N][N]) { int s = 0; for (int i = 0; i < N; i++) s += a[i][i] + a[i][N-1-i]; return s; }
int main() {
    int a[N][N] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    int b[2][N] = {{1}, {0, 2}};
    inMaTran(a, N); inMaTran(b, 2);
    printf("%d\n", tongCheo(a));
    int t[N][N];
    for (int i = 0; i < N; i++) for (int j = 0; j < N; j++) t[j][i] = a[i][j];
    inMaTran(t, N);
    printf("%zu %zu\n", sizeof(a), sizeof(a[0]));
    int m, n; scanf("%d %d", &m, &n); int c[10][10];
    for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) scanf("%d", &c[i][j]);
    int maxv = c[0][0]; for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) if (c[i][j] > maxv) maxv = c[i][j];
    printf("max=%d\n", maxv);
    char ten[3][10] = {"An", "Binh", "Chi"}; for (int i = 0; i < 3; i++) printf("%s ", ten[i]); printf("\n");
    return 0;
}
