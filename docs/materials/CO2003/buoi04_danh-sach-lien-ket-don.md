---
title: "CO2003 - Buổi 4: Danh sách liên kết đơn"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Khái niệm

Danh sách liên kết đơn (singly linked list) gồm các **nút** (node) nằm rải rác trong bộ nhớ. Mỗi nút chứa dữ liệu và một con trỏ `next` trỏ đến nút kế tiếp; nút cuối có `next = nullptr`. Danh sách được truy cập qua con trỏ `head` trỏ đến nút đầu.

```cpp
struct Node {
    int data;
    Node *next;
    Node(int d) : data(d), next(nullptr) {}
};
```

# 2. So sánh với mảng

| Thao tác | Mảng | Danh sách liên kết đơn |
|---|---|---|
| Truy cập phần tử thứ i | O(1) | O(n) |
| Chèn/xóa ở đầu | O(n) | O(1) |
| Chèn/xóa sau một nút đã biết | O(n) | O(1) |
| Kích thước | Cố định (hoặc phải cấp phát lại) | Tăng giảm linh hoạt |
| Bộ nhớ phụ | Không | Một con trỏ mỗi nút |

# 3. Các thao tác

## 3.1 Chèn vào đầu - O(1)

```cpp
void pushFront(Node *&head, int x) {
    Node *p = new Node(x);
    p->next = head;
    head = p;
}
```

## 3.2 Chèn vào cuối

Phải duyệt đến nút cuối nên O(n). Nếu lưu thêm con trỏ `tail` thì chỉ còn O(1).

```cpp
void pushBack(Node *&head, int x) {
    Node *p = new Node(x);
    if (!head) { head = p; return; }
    Node *cur = head;
    while (cur->next) cur = cur->next;
    cur->next = p;
}
```

## 3.3 Tìm kiếm - O(n)

```cpp
Node* find(Node *head, int x) {
    for (Node *cur = head; cur; cur = cur->next)
        if (cur->data == x) return cur;
    return nullptr;
}
```

## 3.4 Xóa nút có giá trị x

Cần giữ con trỏ đến nút **đứng trước** nút cần xóa để nối lại liên kết. Trường hợp nút cần xóa là `head` phải xử lý riêng.

```cpp
void removeValue(Node *&head, int x) {
    if (!head) return;
    if (head->data == x) {
        Node *t = head; head = head->next; delete t; return;
    }
    Node *prev = head;
    while (prev->next && prev->next->data != x) prev = prev->next;
    if (prev->next) {
        Node *t = prev->next;
        prev->next = t->next;
        delete t;
    }
}
```

## 3.5 Đảo ngược danh sách - O(n)

```cpp
void reverse(Node *&head) {
    Node *prev = nullptr, *cur = head;
    while (cur) {
        Node *nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    head = prev;
}
```

# 4. Lỗi thường gặp

- Quên cập nhật `head` khi chèn/xóa ở đầu (nên truyền `Node *&head`).
- Truy cập `cur->next` khi `cur` là `nullptr`.
- Quên `delete` nút đã gỡ khỏi danh sách, gây rò rỉ bộ nhớ.
- Mất liên kết do gán `next` sai thứ tự (phải lưu `next` trước khi ghi đè).

# 5. Ghi nhớ

- Danh sách liên kết đơn: chèn/xóa đầu O(1), truy cập theo chỉ số O(n).
- Xóa một nút cần nút đứng trước nó.
- Một con trỏ `tail` giúp chèn cuối O(1).
