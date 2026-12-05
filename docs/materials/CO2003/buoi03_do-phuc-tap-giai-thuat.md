---
title: "CO2003 - Buổi 3: Phân tích độ phức tạp giải thuật"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Vì sao phải phân tích độ phức tạp

Đo thời gian chạy bằng đồng hồ phụ thuộc máy, ngôn ngữ và dữ liệu thử. Ta cần một cách so sánh giải thuật độc lập với máy: đếm số **thao tác cơ bản** theo kích thước đầu vào `n`, rồi xem số đó tăng nhanh thế nào khi `n` lớn.

# 2. Ký hiệu Big-O

Ta nói `f(n) = O(g(n))` nếu tồn tại hằng số `c > 0` và `n0` sao cho `f(n) <= c * g(n)` với mọi `n >= n0`. Nói đơn giản: khi `n` đủ lớn, `f` tăng không nhanh hơn `g` (bỏ qua hằng số). Big-O là **cận trên**.

Quy tắc rút gọn:

- Bỏ hằng số nhân: `3n + 5` là O(n).
- Giữ số hạng tăng nhanh nhất: `n^2 + 100n` là O(n^2).

Hai ký hiệu liên quan: Big-Omega là cận dưới, Big-Theta là khi cận trên và cận dưới cùng bậc.

# 3. Các bậc thường gặp

| Bậc | Tên | Ví dụ |
|---|---|---|
| O(1) | Hằng số | Truy cập `a[i]` |
| O(log n) | Logarit | Tìm kiếm nhị phân |
| O(n) | Tuyến tính | Duyệt mảng một lần |
| O(n log n) | | Merge sort, heap sort |
| O(n^2) | Bình phương | Hai vòng lặp lồng nhau, selection sort |
| O(2^n) | Hàm mũ | Duyệt mọi tập con |

Với `n = 1.000.000`, O(n log n) cần khoảng 20 triệu thao tác, còn O(n^2) cần 10^12 thao tác.

# 4. Cách tính độ phức tạp của đoạn code

- Câu lệnh đơn: O(1).
- Vòng lặp chạy `n` lần, thân O(1): O(n).
- Hai vòng lồng nhau, mỗi vòng `n` lần: O(n^2).
- Các khối nối tiếp: lấy khối lớn nhất.
- Vòng lặp mà biến bị nhân/chia đôi mỗi bước: O(log n).

```cpp
for (int i = 1; i < n; i *= 2)   // chạy khoảng log2(n) lần
    cout << i;
```

```cpp
for (int i = 0; i < n; i++)
    for (int j = i; j < n; j++)  // tổng n + (n-1) + ... + 1 = n(n+1)/2
        cnt++;                   // => O(n^2)
```

# 5. Trường hợp tốt nhất, xấu nhất, trung bình

Với tìm kiếm tuần tự trong mảng `n` phần tử: tốt nhất O(1) (phần tử nằm đầu), xấu nhất O(n) (không có trong mảng), trung bình khoảng `n/2` phép so sánh, tức O(n). Khi nói độ phức tạp mà không ghi chú thêm, thường hiểu là trường hợp xấu nhất.

# 6. Tìm kiếm nhị phân

Trên mảng **đã sắp xếp**, mỗi bước so sánh với phần tử giữa và loại bỏ một nửa, nên số bước là O(log n).

```cpp
int binarySearch(const int *a, int n, int x) {
    int lo = 0, hi = n - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == x) return mid;
        if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
```

# 7. Ghi nhớ

- Big-O là cận trên, bỏ hằng số và số hạng bậc thấp.
- Vòng lồng nhau nhân độ phức tạp; khối nối tiếp lấy khối lớn nhất.
- Chia đôi mỗi bước cho O(log n).
