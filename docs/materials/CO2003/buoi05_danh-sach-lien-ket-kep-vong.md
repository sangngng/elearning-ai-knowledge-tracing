---
title: "CO2003 - Buổi 5: Danh sách liên kết kép và danh sách vòng"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Danh sách liên kết kép

Mỗi nút của danh sách liên kết kép (doubly linked list) có **hai** con trỏ: `next` trỏ đến nút sau và `prev` trỏ đến nút trước. Danh sách thường giữ cả `head` và `tail`.

```cpp
struct DNode {
    int data;
    DNode *prev, *next;
    DNode(int d) : data(d), prev(nullptr), next(nullptr) {}
};
```

Ưu điểm so với danh sách đơn:

- Duyệt được theo hai chiều.
- Xóa một nút khi đã có con trỏ đến chính nó trong O(1), không cần tìm nút đứng trước.
- Chèn và xóa ở cả hai đầu đều O(1) khi có `head` và `tail`.

Nhược điểm: tốn thêm một con trỏ mỗi nút và phải cập nhật nhiều liên kết hơn, dễ sai.

## 1.1 Chèn nút mới sau nút p

```cpp
void insertAfter(DNode *p, int x, DNode *&tail) {
    DNode *q = new DNode(x);
    q->prev = p;
    q->next = p->next;
    if (p->next) p->next->prev = q; else tail = q;
    p->next = q;
}
```

## 1.2 Xóa nút p

```cpp
void erase(DNode *p, DNode *&head, DNode *&tail) {
    if (p->prev) p->prev->next = p->next; else head = p->next;
    if (p->next) p->next->prev = p->prev; else tail = p->prev;
    delete p;
}
```

Khi chèn hoặc xóa phải sửa đủ **bốn** liên kết (hai chiều ở hai phía); trường hợp nút ở đầu hoặc cuối thì cập nhật `head` hoặc `tail`.

# 2. Nút lính canh (sentinel)

Có thể dùng một nút giả (dummy, sentinel) đứng trước nút đầu và sau nút cuối. Khi đó danh sách không bao giờ rỗng về mặt cấu trúc, các trường hợp đặc biệt ở đầu và cuối biến mất, code chèn/xóa ngắn và ít lỗi hơn.

# 3. Danh sách liên kết vòng

Trong danh sách vòng (circular linked list), nút cuối không trỏ đến `nullptr` mà trỏ ngược về nút đầu. Có thể là vòng đơn hoặc vòng kép.

- Từ bất kỳ nút nào cũng duyệt được toàn bộ danh sách.
- Chỉ cần giữ con trỏ `tail`: nút đầu chính là `tail->next`, nên chèn đầu và chèn cuối đều O(1).
- Điều kiện dừng khi duyệt không còn là `cur == nullptr` mà là quay lại nút bắt đầu.

```cpp
void printCircular(Node *tail) {
    if (!tail) return;
    Node *cur = tail->next;      // nút đầu
    do {
        cout << cur->data << " ";
        cur = cur->next;
    } while (cur != tail->next);
}
```

Ứng dụng: lập lịch xoay vòng (round-robin) cho các tiến trình, bài toán Josephus, danh sách phát nhạc lặp lại.

# 4. So sánh

| | Đơn | Kép | Vòng đơn |
|---|---|---|---|
| Con trỏ mỗi nút | 1 | 2 | 1 |
| Duyệt ngược | Không | Có | Không |
| Xóa nút đã biết | O(n) (tìm nút trước) | O(1) | O(n) |
| Chèn đầu/cuối | O(1) / O(1) nếu có tail | O(1) / O(1) | O(1) / O(1) với tail |

# 5. Ghi nhớ

- Danh sách kép: hai con trỏ, xóa nút đã biết O(1), tốn bộ nhớ hơn.
- Nút lính canh loại bỏ các trường hợp đặc biệt.
- Danh sách vòng: nút cuối trỏ về đầu; dừng duyệt khi quay lại điểm xuất phát.
