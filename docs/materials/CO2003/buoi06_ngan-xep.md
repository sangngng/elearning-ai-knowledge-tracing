---
title: "CO2003 - Buổi 6: Ngăn xếp (Stack)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Khái niệm

Ngăn xếp (stack) là cấu trúc dữ liệu hoạt động theo nguyên tắc **LIFO** (Last In, First Out): phần tử vào sau cùng được lấy ra trước tiên, giống chồng đĩa. Mọi thao tác chỉ diễn ra ở **đỉnh** (top).

Các thao tác chính, đều O(1):

| Thao tác | Ý nghĩa |
|---|---|
| `push(x)` | Đặt x lên đỉnh |
| `pop()` | Bỏ phần tử ở đỉnh |
| `top()` | Xem phần tử ở đỉnh mà không bỏ |
| `isEmpty()` | Kiểm tra rỗng |

Gọi `pop()` hoặc `top()` trên ngăn xếp rỗng là lỗi (stack underflow); push vào ngăn xếp cài bằng mảng đã đầy là tràn (stack overflow).

# 2. Cài đặt

## 2.1 Bằng mảng

```cpp
class ArrayStack {
    int *a; int cap; int sz;
public:
    ArrayStack(int c) : a(new int[c]), cap(c), sz(0) {}
    ~ArrayStack() { delete[] a; }
    void push(int x) { if (sz == cap) throw "overflow"; a[sz++] = x; }
    void pop()       { if (sz == 0) throw "underflow"; sz--; }
    int  top() const { if (sz == 0) throw "underflow"; return a[sz - 1]; }
    bool isEmpty() const { return sz == 0; }
};
```

## 2.2 Bằng danh sách liên kết

Đỉnh ngăn xếp là `head` của danh sách liên kết đơn: push là chèn đầu, pop là xóa đầu, đều O(1) và không bị giới hạn kích thước.

# 3. Ứng dụng

## 3.1 Kiểm tra dấu ngoặc cân bằng

Duyệt chuỗi: gặp ngoặc mở thì push; gặp ngoặc đóng thì đỉnh phải là ngoặc mở cùng loại, nếu đúng thì pop, nếu không thì chuỗi sai. Cuối chuỗi, ngăn xếp phải rỗng. Ví dụ `{[()]}` hợp lệ, `([)]` không hợp lệ.

```cpp
bool balanced(const string &s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else if (c == ')' || c == ']' || c == '}') {
            if (st.empty()) return false;
            char o = st.top(); st.pop();
            if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{'))
                return false;
        }
    }
    return st.empty();
}
```

## 3.2 Tính biểu thức hậu tố (postfix)

Trong ký pháp hậu tố, toán tử đứng sau các toán hạng, ví dụ `3 4 + 2 *` nghĩa là `(3 + 4) * 2 = 14`. Cách tính: gặp số thì push; gặp toán tử thì pop hai số (số pop trước là toán hạng **phải**), tính rồi push kết quả. Cuối cùng ngăn xếp còn đúng một giá trị là kết quả.

## 3.3 Đổi trung tố sang hậu tố

Giải thuật shunting-yard dùng một ngăn xếp chứa toán tử: toán hạng đưa thẳng ra kết quả; toán tử được đẩy vào ngăn xếp sau khi lấy ra các toán tử có độ ưu tiên cao hơn hoặc bằng; dấu `)` lấy ra hết đến `(`. Ví dụ `a + b * c` thành `a b c * +`.

## 3.4 Các ứng dụng khác

- Ngăn xếp lời gọi hàm (call stack), đặc biệt trong đệ quy.
- Chức năng Undo của trình soạn thảo.
- Duyệt đồ thị theo chiều sâu (DFS) không đệ quy.

# 4. Ghi nhớ

- Stack: LIFO, thao tác ở đỉnh, push/pop/top đều O(1).
- Cài bằng mảng có thể tràn; cài bằng danh sách liên kết thì không.
- Ứng dụng điển hình: dấu ngoặc cân bằng, biểu thức hậu tố, call stack, undo.
