---
title: "CO2003 - Buổi 15: Bảng băm và ôn tập (Hash Tables & Review)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Ý tưởng của bảng băm

Bảng băm lưu các cặp (khóa, giá trị) trong một mảng gồm m ô (bucket). Một **hàm băm** h biến khóa thành chỉ số ô: phần tử có khóa k được đặt ở ô h(k). Nếu hàm băm phân bố đều, tìm kiếm, chèn và xóa trung bình chỉ tốn **O(1)**.

# 2. Hàm băm

Hàm băm tốt cần: tính nhanh, cùng khóa luôn cho cùng chỉ số, và phân bố các khóa đều trên m ô.

- **Phép chia:** h(k) = k mod m. Nên chọn m là số nguyên tố, không gần lũy thừa của 2.
- **Chuỗi ký tự:** tính đa thức, ví dụ h(s) = (s[0]*p^(L-1) + ... + s[L-1]) mod m với p nhỏ như 31.

```cpp
size_t hashString(const string &s, size_t m) {
    size_t h = 0;
    for (char c : s) h = (h * 31 + (unsigned char)c) % m;
    return h;
}
```

# 3. Đụng độ (collision)

Đụng độ xảy ra khi hai khóa khác nhau có cùng giá trị băm. Vì số khóa có thể lớn hơn m, đụng độ là không tránh được và phải được xử lý.

## 3.1 Nối kết (separate chaining)

Mỗi ô giữ một danh sách liên kết các phần tử có cùng giá trị băm. Gọi **hệ số tải** α = n / m (số phần tử chia số ô). Tìm kiếm trung bình tốn O(1 + α).

## 3.2 Địa chỉ mở (open addressing)

Mọi phần tử nằm ngay trong mảng. Khi ô h(k) đã bị chiếm, ta thăm dò ô khác theo một quy tắc:

| Cách thăm dò | Ô thử thứ i |
|---|---|
| Tuyến tính (linear probing) | (h(k) + i) mod m |
| Bậc hai (quadratic probing) | (h(k) + i^2) mod m |
| Băm kép (double hashing) | (h(k) + i * h2(k)) mod m |

Thăm dò tuyến tính đơn giản nhưng tạo các cụm ô liền nhau bị chiếm (primary clustering), làm thăm dò chậm dần. Với địa chỉ mở, xóa phần tử phải đánh dấu ô là "đã xóa" thay vì làm rỗng, để không làm đứt chuỗi thăm dò. Hệ số tải phải nhỏ hơn 1, thường giữ dưới khoảng 0,7.

## 3.3 Băm lại (rehashing)

Khi hệ số tải vượt ngưỡng, tạo mảng lớn hơn (thường gấp đôi) và chèn lại mọi phần tử. Một lần băm lại tốn O(n), nhưng chi phí trung bình mỗi lần chèn vẫn là O(1).

# 4. So sánh và lưu ý

| | Bảng băm | BST cân bằng |
|---|---|---|
| Tìm, chèn, xóa | O(1) trung bình, O(n) xấu nhất | O(log n) mọi trường hợp |
| Duyệt theo thứ tự khóa | Không hỗ trợ | Có (inorder) |
| Tìm theo khoảng | Không hỗ trợ | Có |

Trong C++: `std::unordered_map` và `std::unordered_set` là bảng băm; `std::map` và `std::set` là cây cân bằng.

# 5. Ôn tập toàn môn

| Cấu trúc | Truy cập / tìm | Chèn | Xóa | Ghi chú |
|---|---|---|---|---|
| Mảng | O(1) theo chỉ số, O(n) tìm | O(n) | O(n) | Liên tục trong bộ nhớ |
| Danh sách liên kết | O(n) | O(1) nếu biết vị trí | O(1) nếu biết vị trí | Buổi 4, 5 |
| Stack, Queue | Chỉ ở đỉnh / đầu | O(1) | O(1) | Buổi 6, 7 |
| BST | O(h) | O(h) | O(h) | Suy biến O(n); Buổi 11 |
| AVL | O(log n) | O(log n) | O(log n) | Buổi 12 |
| Heap | O(1) xem lớn nhất | O(log n) | O(log n) lấy gốc | Buổi 13 |
| Bảng băm | O(1) trung bình | O(1) trung bình | O(1) trung bình | Buổi 15 |

Các kỹ thuật thiết kế giải thuật đã học: duyệt tuần tự, chia để trị (merge sort, quick sort, tìm kiếm nhị phân), đệ quy (Buổi 8), duyệt đồ thị (Buổi 14). Phân tích độ phức tạp bằng ký hiệu Big-O (Buổi 3) là công cụ chung để so sánh các lựa chọn.

# 6. Ghi nhớ

- Bảng băm: O(1) trung bình nhờ hàm băm tốt và hệ số tải thấp.
- Hai cách xử lý đụng độ: nối kết và địa chỉ mở.
- Cần thứ tự khóa thì dùng cây cân bằng, không dùng bảng băm.
