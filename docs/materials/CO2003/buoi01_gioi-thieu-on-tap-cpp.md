---
title: "CO2003 - Buổi 1: Giới thiệu môn học và ôn tập C++"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Môn học này học gì

Môn Cấu trúc Dữ liệu và Giải thuật (CO2003, 4 tín chỉ) trả lời hai câu hỏi: dữ liệu nên được tổ chức trong bộ nhớ như thế nào (cấu trúc dữ liệu), và xử lý dữ liệu đó theo các bước nào để giải bài toán (giải thuật). Cùng một bài toán, chọn cấu trúc dữ liệu khác nhau có thể làm chương trình nhanh hơn hàng nghìn lần.

Nội dung 15 buổi:

| Buổi | Chủ đề |
|---|---|
| 1-2 | Ôn tập C++, mảng, con trỏ, cấp phát động |
| 3 | Phân tích độ phức tạp giải thuật |
| 4-5 | Danh sách liên kết đơn, kép, vòng |
| 6-7 | Ngăn xếp (stack) và hàng đợi (queue) |
| 8 | Đệ quy |
| 9 | Các giải thuật sắp xếp |
| 10-12 | Cây, cây nhị phân, cây nhị phân tìm kiếm, cây AVL |
| 13 | Heap và hàng đợi ưu tiên |
| 14 | Đồ thị, BFS và DFS |
| 15 | Bảng băm và ôn tập |

Đánh giá gồm bài kiểm tra ngắn (quiz) theo từng buổi, bài tập lớn lập trình, thi giữa kỳ và thi cuối kỳ. Sinh viên điểm danh mỗi buổi bằng mã PIN trên hệ thống học tập.

# 2. Ôn tập C++ cơ bản

## 2.1 Biến, kiểu dữ liệu và hàm

C++ là ngôn ngữ có kiểu tĩnh: mỗi biến có một kiểu xác định khi biên dịch, ví dụ `int`, `double`, `char`, `bool`. Hàm nhận tham số và trả về giá trị:

```cpp
int sum(int a, int b) {
    return a + b;
}
```

## 2.2 Truyền tham trị và tham chiếu

Truyền tham trị (by value) sao chép giá trị vào hàm, nên thay đổi trong hàm không ảnh hưởng biến gốc. Truyền tham chiếu (by reference, dùng dấu `&`) cho phép hàm sửa trực tiếp biến gốc và tránh chi phí sao chép đối tượng lớn.

```cpp
void swap(int &x, int &y) {
    int t = x; x = y; y = t;
}
```

Khi chỉ cần đọc một đối tượng lớn mà không sửa, dùng tham chiếu hằng `const T&`.

## 2.3 Struct và class

`struct` và `class` gom nhiều trường dữ liệu thành một kiểu mới. Khác biệt mặc định: thành viên của `struct` là `public`, của `class` là `private`. Trong môn này, các nút (node) của danh sách và cây thường được khai báo bằng `struct`.

```cpp
struct Student {
    int id;
    double gpa;
};
```

# 3. Con trỏ

Con trỏ là biến lưu **địa chỉ** của một biến khác trong bộ nhớ.

```cpp
int x = 10;
int *p = &x;   // p chứa địa chỉ của x
*p = 20;       // giải tham chiếu: x trở thành 20
```

- Toán tử `&` lấy địa chỉ của biến.
- Toán tử `*` (giải tham chiếu, dereference) truy cập giá trị tại địa chỉ đó.
- Con trỏ không trỏ đến đâu nên được gán `nullptr`. Giải tham chiếu `nullptr` gây lỗi khi chạy.

Con trỏ là nền tảng của mọi cấu trúc dữ liệu liên kết trong môn học: danh sách liên kết, cây, đồ thị biểu diễn bằng danh sách kề.

# 4. Ghi nhớ

- Cấu trúc dữ liệu là cách tổ chức dữ liệu; giải thuật là các bước xử lý.
- Dùng tham chiếu để tránh sao chép và để hàm sửa được biến gốc.
- Con trỏ lưu địa chỉ; luôn khởi tạo con trỏ, dùng `nullptr` khi chưa trỏ đến đâu.
