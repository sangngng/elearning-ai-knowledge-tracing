---
title: "CO2003 - Buổi 12: Cây AVL"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Vì sao cần cây cân bằng

BST có thể suy biến thành danh sách khi dữ liệu được chèn theo thứ tự, làm các thao tác thành O(n). Cây AVL (đặt theo tên Adelson-Velsky và Landis, 1962) là BST tự cân bằng: sau mỗi lần chèn hoặc xóa, cây được chỉnh lại để chiều cao luôn là O(log n).

# 2. Điều kiện cân bằng

Với mỗi nút, định nghĩa **hệ số cân bằng**:

> balance = chiều cao cây con trái - chiều cao cây con phải

Cây AVL yêu cầu mọi nút có balance thuộc {-1, 0, 1}. Nút có |balance| = 2 là nút **mất cân bằng** và phải được xoay.

Mỗi nút lưu thêm chiều cao của nó để tính balance trong O(1):

```cpp
struct AVLNode {
    int key, height;          // height của lá là 0, của cây rỗng là -1
    AVLNode *left, *right;
};
int h(AVLNode *t) { return t ? t->height : -1; }
void update(AVLNode *t) { t->height = 1 + max(h(t->left), h(t->right)); }
```

# 3. Các phép xoay

## 3.1 Xoay phải (cho trường hợp Trái - Trái)

Nút x mất cân bằng lệch trái, và con trái y cũng lệch trái (hoặc cân bằng):

```cpp
AVLNode* rotateRight(AVLNode *x) {
    AVLNode *y = x->left;
    x->left = y->right;
    y->right = x;
    update(x); update(y);
    return y;                 // y thành gốc mới của cây con
}
```

## 3.2 Xoay trái (cho trường hợp Phải - Phải)

Đối xứng với xoay phải.

## 3.3 Xoay kép

| Trường hợp | Nhận biết | Xử lý |
|---|---|---|
| Trái - Trái (LL) | balance(x) = 2, balance(x.left) >= 0 | Xoay phải tại x |
| Phải - Phải (RR) | balance(x) = -2, balance(x.right) <= 0 | Xoay trái tại x |
| Trái - Phải (LR) | balance(x) = 2, balance(x.left) < 0 | Xoay trái tại x.left, rồi xoay phải tại x |
| Phải - Trái (RL) | balance(x) = -2, balance(x.right) > 0 | Xoay phải tại x.right, rồi xoay trái tại x |

Phép xoay giữ nguyên tính chất BST (thứ tự inorder không đổi) và chỉ thay đổi vài con trỏ, nên tốn O(1).

# 4. Chèn

1. Chèn như BST thường.
2. Trên đường đi ngược từ nút mới về gốc, cập nhật chiều cao và kiểm tra balance.
3. Gặp nút mất cân bằng đầu tiên thì xoay theo bảng trên. Với phép chèn, **một lần xoay (đơn hoặc kép) là đủ** để cả cây cân bằng lại.

Ví dụ: chèn 10, 20, 30 vào cây rỗng. Sau khi chèn 30, nút 10 có balance = -2 và trường hợp là Phải - Phải; xoay trái tại 10 cho cây có gốc 20, con trái 10, con phải 30.

# 5. Xóa

Xóa như BST, rồi đi ngược về gốc để cập nhật chiều cao và xoay. Khác với chèn, xóa có thể cần xoay ở **nhiều** nút trên đường về gốc, tối đa O(log n) lần.

# 6. Độ phức tạp

Cây AVL n nút có chiều cao nhỏ hơn khoảng 1,44 log2(n), nên tìm kiếm, chèn và xóa đều O(log n) trong mọi trường hợp. Đổi lại, mỗi nút tốn thêm chỗ lưu chiều cao và việc cài đặt phức tạp hơn BST.

# 7. Ghi nhớ

- balance = h(trái) - h(phải), phải thuộc {-1, 0, 1}.
- Bốn trường hợp: LL và RR xoay đơn; LR và RL xoay kép.
- Chèn cần tối đa một lần xoay; xóa có thể cần nhiều lần.
- Mọi thao tác O(log n).
