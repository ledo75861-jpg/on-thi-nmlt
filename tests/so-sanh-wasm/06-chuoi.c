#include <stdio.h>
#include <string.h>
#include <ctype.h>
int main() {
    char s[100] = "Hello";
    char t[] = " World";
    strcat(s, t);
    printf("%s %zu %zu\n", s, strlen(s), sizeof(t));
    char u[100]; strcpy(u, s); u[5] = '\0'; printf("[%s]\n", u);
    printf("%d %d %d\n", strcmp("abc", "abd") < 0, strcmp("b", "a") > 0, strcmp("x", "x"));
    printf("%d\n", strncmp("abcdef", "abcxyz", 3));
    char *p = strchr(s, 'W'); printf("%s %ld\n", p, (long)(p - s));
    printf("%s\n", strstr(s, "lo W"));
    for (int i = 0; s[i]; i++) putchar(toupper(s[i])); putchar('\n');
    int dem = 0; for (int i = 0; s[i] != '\0'; i++) if (isalpha(s[i])) dem++; printf("%d\n", dem);
    char line[100];
    fgets(line, sizeof line, stdin); printf("[%s]", line);
    line[strcspn(line, "\n")] = 0; printf("[%s] %zu\n", line, strlen(line));
    char w1[20], w2[20]; scanf("%s %s", w1, w2); printf("%s|%s\n", w1, w2);
    int c; int n = 0; while ((c = getchar()) != EOF) if (c == '\n') n++; printf("%d\n", n);
    char buf[50]; sprintf(buf, "%d-%.2f-%s", 42, 3.14159, "ok"); printf("%s %zu\n", buf, strlen(buf));
    int a; float f; sscanf("17 2.5", "%d %f", &a, &f); printf("%d %.1f\n", a, f);
    char rong[10] = ""; printf("[%s] %zu\n", rong, strlen(rong));
    printf("%c%c\n", "abc"[1], *("xyz" + 2));
    char ss[] = "a,b,,c"; char *tok = strtok(ss, ","); while (tok) { printf("<%s>", tok); tok = strtok(NULL, ","); } printf("\n");
    return 0;
}
