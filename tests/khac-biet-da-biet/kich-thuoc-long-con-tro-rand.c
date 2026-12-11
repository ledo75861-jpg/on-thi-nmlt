#include <stdio.h>
#include <stdlib.h>
int main(){ int *p; printf("%zu %zu %zu\n", sizeof(long), sizeof(p), sizeof(long double)); srand(1); printf("%d\n", rand()%100); long x = 2147483647L; x = x + 1; printf("%ld\n", x); return 0; }
