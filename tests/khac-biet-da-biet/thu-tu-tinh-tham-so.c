#include <stdio.h>
int dem = 0;
int f(void) { dem++; return dem; }
int main() { printf("%d %d\n", f(), dem); return 0; } /* gcc: 1 0, clang: 1 1 (thứ tự không xác định) */
