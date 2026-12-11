#include <stdio.h>
int main() {
    FILE *f = fopen("input.txt", "r");
    if (f == NULL) { printf("khong mo duoc\n"); return 1; }
    FILE *g = fopen("output.txt", "w");
    int x, dem = 0;
    while (fscanf(f, "%d", &x) == 1) { if (x % 2 == 0) { fprintf(g, "%d ", x); dem++; } }
    fclose(f); fclose(g);
    printf("%d so chan\n", dem);
    FILE *h = fopen("khong-co.txt", "r"); printf("%d\n", h == NULL);
    FILE *a = fopen("output.txt", "a"); fprintf(a, "\nthem %.2f\n", 1.5); fclose(a);
    FILE *r = fopen("output.txt", "r"); char line[100]; while (fgets(line, 100, r)) printf("> %s", line); fclose(r);
    return 0;
}
