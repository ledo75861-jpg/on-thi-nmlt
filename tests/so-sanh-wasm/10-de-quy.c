#include <stdio.h>
int gt(int n) { return n <= 1 ? 1 : n * gt(n - 1); }
int fib(int n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }
int tongChuSo(int n) { if (n < 0) n = -n; return n < 10 ? n : n % 10 + tongChuSo(n / 10); }
int ucln(int a, int b) { return b == 0 ? a : ucln(b, a % b); }
void inNguoc(int n) { if (n == 0) return; printf("%d", n % 10); inNguoc(n / 10); }
void thapHN(int n, char a, char b, char c, int *dem) { if (n == 0) return; thapHN(n - 1, a, c, b, dem); (*dem)++; thapHN(n - 1, c, b, a, dem); }
int kiemtra(int n) { if (n == 0) return 0; if ((n % 3 == 0) || (n % 6 != 0)) return n + kiemtra(n - 1); return kiemtra(n - 1); }
long long luyThua(long long a, int n) { if (n == 0) return 1; long long h = luyThua(a, n / 2); return n % 2 ? h * h * a : h * h; }
int sau(int n) { if (n == 0) return 0; return 1 + sau(n - 1); }
int main() {
    printf("%d %d %d\n", gt(0), gt(5), gt(12));
    for (int i = 0; i <= 20; i += 5) printf("%d ", fib(i)); printf("\n");
    printf("%d %d %d\n", tongChuSo(12345), tongChuSo(-907), ucln(84, 36));
    inNguoc(12030); printf("\n");
    int d = 0; thapHN(10, 'A', 'B', 'C', &d); printf("%d\n", d);
    printf("%d %d\n", kiemtra(10), kiemtra(100));
    printf("%lld\n", luyThua(3, 30));
    printf("%d\n", sau(50000));
    static int dem; for (int i = 0; i < 3; i++) dem++; printf("%d\n", dem);
    return 0;
}
