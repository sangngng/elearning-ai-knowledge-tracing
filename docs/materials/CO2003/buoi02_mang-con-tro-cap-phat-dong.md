---
title: "CO2003 - Buổi 2: Mảng, con trỏ và cấp phát động"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Mảng

Mảng (array) là dãy các phần tử cùng kiểu, nằm **liên tiếp** trong bộ nhớ. Phần tử thứ `i` có địa chỉ bằng địa chỉ đầu mảng cộng `i` lần kích thước một phần tử, vì vậy truy cập `a[i]` mất thời gian hằng số O(1).

```cpp
int a[5] = {3, 1, 4, 1, 5};
cout << a[2];   // 4
```

Chỉ số mảng trong C++ bắt đầu từ 0. Truy cập ngoài phạm vi (ví dụ `a[5]`) không bị trình biên dịch báo lỗi nhưng là hành vi không xác định.

Ưu điểm của mảng: truy cập ngẫu nhiên O(1), tận dụng tốt bộ nhớ đệm. Nhược điểm: kích thước cố định; chèn hoặc xóa ở giữa phải dời các phần tử phía sau, tốn O(n).

# 2. Quan hệ giữa mảng và con trỏ

Tên mảng có thể được dùng như con trỏ trỏ đến phần tử đầu tiên. `a[i]` tương đương `*(a + i)`. Phép cộng con trỏ `p + i` tự nhân `i` với kích thước kiểu dữ liệu.

```cpp
int *p = a;
cout << *(p + 2);   // 4, giống a[2]
```

Khi truyền mảng vào hàm, thực chất hàm nhận một con trỏ, nên phải truyền thêm kích thước:

```cpp
int total(const int *a, int n) {
    int s = 0;
    for (int i = 0; i < n; i++) s += a[i];
    return s;
}
```

# 3. Cấp phát bộ nhớ động

Biến cục bộ nằm trên **stack** và tự hủy khi hàm kết thúc. Khi cần kích thước chỉ biết lúc chạy, hoặc cần dữ liệu tồn tại lâu hơn hàm tạo ra nó, ta cấp phát trên **heap** bằng `new` và giải phóng bằng `delete`.

```cpp
int n;
cin >> n;
int *arr = new int[n];   // cấp phát mảng động
// ... dùng arr ...
delete[] arr;            // giải phóng mảng
arr = nullptr;
```

Quy tắc:

- `new` đi với `delete`, `new[]` đi với `delete[]`.
- Quên `delete` gây **rò rỉ bộ nhớ** (memory leak).
- Dùng con trỏ sau khi đã `delete` (dangling pointer) là lỗi nghiêm trọng; gán `nullptr` sau khi giải phóng để tránh.

# 4. Mảng động tự tăng kích thước

Khi mảng đầy, ta cấp phát mảng mới lớn gấp đôi, sao chép dữ liệu cũ sang và giải phóng mảng cũ. Một lần sao chép tốn O(n), nhưng vì kích thước tăng gấp đôi nên chi phí **trung bình** cho mỗi lần thêm vẫn là O(1) (phân tích khấu hao, amortized). `std::vector` trong C++ hoạt động theo cách này.

```cpp
void push(int *&a, int &size, int &cap, int x) {
    if (size == cap) {
        int *b = new int[cap * 2];
        for (int i = 0; i < size; i++) b[i] = a[i];
        delete[] a;
        a = b;
        cap *= 2;
    }
    a[size++] = x;
}
```

# 5. Ghi nhớ

- Mảng: liên tiếp trong bộ nhớ, truy cập O(1), chèn/xóa giữa O(n).
- `a[i]` chính là `*(a + i)`.
- Mỗi `new` phải có một `delete` tương ứng; tránh rò rỉ và con trỏ treo.
- Mảng động tăng gấp đôi cho chi phí thêm phần tử khấu hao O(1).
