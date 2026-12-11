#include <stdio.h>
#include <string.h>
typedef struct { char ten[20]; float diem; int tuoi; } SinhVien;
struct Point { double x, y, z; };
enum Mau { DO, XANH = 5, VANG };
void tangTuoi(SinhVien *sv) { sv->tuoi++; }
void tangTuoiSai(SinhVien sv) { sv.tuoi++; }
struct Point trongTam(struct Point a, struct Point b, struct Point c) {
    struct Point g = {(a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, 0}; return g;
}
int main() {
    SinhVien ds[3] = {{"An", 8.5f, 19}, {"Binh", 6.25f, 20}, {"Chi", 9.0f, 18}};
    tangTuoi(&ds[0]); tangTuoiSai(ds[1]);
    for (int i = 0; i < 3; i++) printf("%-6s %5.2f %d\n", ds[i].ten, ds[i].diem, ds[i].tuoi);
    SinhVien t = ds[2]; strcpy(t.ten, "Dung"); printf("%s %s\n", ds[2].ten, t.ten);
    struct Point g = trongTam((struct Point){0, 0, 1}, (struct Point){3, 0, 2}, (struct Point){0, 3, 5});
    printf("%.2f %.2f %.2f\n", g.x, g.y, g.z);
    printf("%d %d %d\n", DO, XANH, VANG);
    SinhVien *p = ds; printf("%s %.1f\n", (p + 1)->ten, (*p).diem);
    float tb = 0; for (int i = 0; i < 3; i++) tb += ds[i].diem; printf("%.3f\n", tb / 3);
    return 0;
}
