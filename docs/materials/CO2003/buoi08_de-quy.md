---
title: "CO2003 - Buổi 8: Đệ quy (Recursion)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Khái niệm

Hàm đệ quy là hàm gọi lại chính nó để giải một bài toán con nhỏ hơn cùng dạng. Một hàm đệ quy đúng phải có hai phần:

- **Trường hợp cơ sở** (base case): bài toán đủ nhỏ để trả lời trực tiếp, không gọi đệ quy nữa.
- **Bước đệ quy** (recursive step): đưa bài toán về bài toán nhỏ hơn và tiến dần về trường hợp cơ sở.

Thiếu trường hợp cơ sở, hoặc bước đệ quy không làm bài toán nhỏ đi, thì hàm gọi mãi cho đến khi tràn ngăn xếp lời gọi (stack overflow).

```cpp
long long factorial(int n) {
    if (n <= 1) return 1;          // trường hợp cơ sở
    return n * factorial(n - 1);   // bước đệ quy
}
```

# 2. Đệ quy và ngăn xếp lời gọi

Mỗi lần gọi hàm, chương trình đẩy một khung (frame) chứa tham số và biến cục bộ lên ngăn xếp lời gọi; khi hàm trả về thì khung được lấy ra. Vì vậy `factorial(n)` dùng bộ nhớ O(n) cho ngăn xếp, dù chỉ có một biến.

# 3. Phân tích chi phí

Chi phí của hàm đệ quy được viết thành **hệ thức truy hồi** rồi giải:

| Hàm | Hệ thức | Kết quả |
|---|---|---|
| Giai thừa | T(n) = T(n-1) + O(1) | O(n) |
| Tìm kiếm nhị phân | T(n) = T(n/2) + O(1) | O(log n) |
| Merge sort | T(n) = 2T(n/2) + O(n) | O(n log n) |
| Fibonacci ngây thơ | T(n) = T(n-1) + T(n-2) + O(1) | O(2^n) |

Fibonacci viết đệ quy trực tiếp tính lại cùng một giá trị rất nhiều lần:

```cpp
long long fib(int n) {
    if (n < 2) return n;
    return fib(n - 1) + fib(n - 2);   // hàm mũ
}
```

Ghi nhớ kết quả đã tính (memoization) hoặc tính từ dưới lên bằng vòng lặp đưa chi phí về O(n).

# 4. Các dạng đệ quy

- **Đệ quy tuyến tính:** mỗi lần gọi đúng một lần đệ quy (giai thừa, duyệt danh sách).
- **Đệ quy nhị phân / cây:** mỗi lần gọi hai lần trở lên (Fibonacci, duyệt cây nhị phân).
- **Đệ quy đuôi:** lời gọi đệ quy là lệnh cuối cùng; có thể đổi thành vòng lặp.
- **Đệ quy tương hỗ:** hàm A gọi B và B gọi lại A.

# 5. Ví dụ: Tháp Hà Nội

Chuyển n đĩa từ cọc A sang cọc C, dùng B làm trung gian, không đặt đĩa lớn lên đĩa nhỏ:

```cpp
void hanoi(int n, char from, char to, char via) {
    if (n == 0) return;
    hanoi(n - 1, from, via, to);
    printf("Chuyen dia %d tu %c sang %c\n", n, from, to);
    hanoi(n - 1, via, to, from);
}
```

Số lần chuyển là 2^n - 1, nên độ phức tạp O(2^n).

# 6. Khi nào dùng đệ quy

Đệ quy phù hợp khi dữ liệu hoặc bài toán có cấu trúc đệ quy: cây, chia để trị (merge sort, quick sort), quay lui. Khi độ sâu đệ quy có thể rất lớn (ví dụ duyệt danh sách liên kết một triệu nút), nên dùng vòng lặp để tránh tràn ngăn xếp.

# 7. Ghi nhớ

- Luôn xác định trường hợp cơ sở trước, rồi bảo đảm mỗi bước tiến về nó.
- Chi phí đệ quy phân tích bằng hệ thức truy hồi.
- Đệ quy tốn bộ nhớ ngăn xếp tỉ lệ với độ sâu đệ quy.
