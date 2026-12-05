---
title: "CO2003 - Buổi 7: Hàng đợi (Queue)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Khái niệm

Hàng đợi (queue) hoạt động theo nguyên tắc **FIFO** (First In, First Out): phần tử vào trước được lấy ra trước, giống hàng người xếp chờ mua vé. Phần tử mới được thêm ở **cuối** (rear), phần tử được lấy ra ở **đầu** (front).

| Thao tác | Ý nghĩa | Độ phức tạp |
|---|---|---|
| `enqueue(x)` | Thêm x vào cuối | O(1) |
| `dequeue()` | Bỏ phần tử ở đầu | O(1) |
| `front()` | Xem phần tử ở đầu | O(1) |
| `isEmpty()` | Kiểm tra rỗng | O(1) |

# 2. Cài đặt

## 2.1 Bằng mảng thường và vấn đề lãng phí

Nếu dùng mảng với hai chỉ số `front` và `rear` chỉ tăng dần, sau nhiều lần dequeue thì phần đầu mảng bỏ trống nhưng không dùng lại được: hàng đợi báo đầy dù mảng còn chỗ.

## 2.2 Hàng đợi vòng (circular queue)

Giải pháp là cho chỉ số quay vòng bằng phép chia lấy dư:

```cpp
class CircularQueue {
    int *a; int cap; int head; int count;
public:
    CircularQueue(int c) : a(new int[c]), cap(c), head(0), count(0) {}
    ~CircularQueue() { delete[] a; }
    bool isEmpty() const { return count == 0; }
    bool isFull()  const { return count == cap; }
    void enqueue(int x) {
        if (isFull()) throw "full";
        a[(head + count) % cap] = x;
        count++;
    }
    void dequeue() {
        if (isEmpty()) throw "empty";
        head = (head + 1) % cap;
        count--;
    }
    int front() const { if (isEmpty()) throw "empty"; return a[head]; }
};
```

Giữ biến `count` giúp phân biệt hàng đợi rỗng và đầy. Một cách khác là chừa trống một ô: hàng đợi đầy khi `(rear + 1) % cap == front`.

## 2.3 Bằng danh sách liên kết

Giữ hai con trỏ `head` (đầu) và `tail` (cuối): enqueue chèn sau `tail`, dequeue xóa ở `head`, đều O(1), không giới hạn kích thước.

## 2.4 Thư viện chuẩn C++

`std::queue<T>` cung cấp `push`, `pop`, `front`, `back`, `empty`, `size`. `std::deque<T>` cho phép thêm và bớt ở cả hai đầu.

# 3. Biến thể

- **Deque** (double-ended queue): thêm và bớt ở cả hai đầu.
- **Hàng đợi ưu tiên** (priority queue): phần tử có độ ưu tiên cao nhất được lấy ra trước, không theo thứ tự vào. Cài đặt hiệu quả bằng heap (Buổi 13).

# 4. Ứng dụng

- Lập lịch tác vụ của hệ điều hành, hàng đợi in ấn.
- Bộ đệm (buffer) giữa bên gửi và bên nhận dữ liệu.
- Duyệt đồ thị theo chiều rộng (BFS) và duyệt cây theo mức (Buổi 14).
- Mô phỏng hàng chờ (khách hàng, gói tin mạng).

# 5. So sánh stack và queue

| | Stack | Queue |
|---|---|---|
| Nguyên tắc | LIFO | FIFO |
| Thêm | push ở đỉnh | enqueue ở cuối |
| Lấy | pop ở đỉnh | dequeue ở đầu |
| Ứng dụng tiêu biểu | dấu ngoặc, đệ quy, DFS | lập lịch, buffer, BFS |

# 6. Ghi nhớ

- Queue: FIFO, thêm ở cuối, lấy ở đầu, các thao tác O(1).
- Hàng đợi vòng dùng `% cap` để tái sử dụng chỗ trống của mảng.
- BFS dùng queue; DFS dùng stack hoặc đệ quy.
