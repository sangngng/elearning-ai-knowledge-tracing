---
title: "CO2003 - Buổi 11: Cây nhị phân tìm kiếm (Binary Search Tree)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Định nghĩa

Cây nhị phân tìm kiếm (BST) là cây nhị phân mà tại mọi nút:

- mọi khóa trong cây con **trái** nhỏ hơn khóa của nút,
- mọi khóa trong cây con **phải** lớn hơn khóa của nút.

Hệ quả quan trọng: **duyệt trung thứ tự (inorder) một BST cho dãy khóa tăng dần.**

# 2. Tìm kiếm

Bắt đầu từ gốc: nếu khóa cần tìm nhỏ hơn khóa của nút thì sang trái, lớn hơn thì sang phải, bằng thì tìm thấy.

```cpp
TreeNode* search(TreeNode *t, int key) {
    while (t && t->data != key)
        t = (key < t->data) ? t->left : t->right;
    return t;
}
```

Phần tử nhỏ nhất nằm ở nút trái cùng, lớn nhất ở nút phải cùng.

# 3. Chèn

Tìm như trên cho đến khi gặp vị trí rỗng, rồi tạo nút mới tại đó. Nút mới luôn là lá.

```cpp
TreeNode* insert(TreeNode *t, int key) {
    if (!t) return new TreeNode(key);
    if (key < t->data) t->left = insert(t->left, key);
    else if (key > t->data) t->right = insert(t->right, key);
    return t;   // khóa đã có thì không chèn
}
```

# 4. Xóa

Có ba trường hợp với nút cần xóa:

1. **Là lá:** xóa trực tiếp.
2. **Có một con:** nối con đó lên thay vị trí của nút.
3. **Có hai con:** thay khóa của nút bằng khóa **kế tiếp trung thứ tự** (nhỏ nhất của cây con phải), hoặc khóa đứng trước (lớn nhất của cây con trái), rồi xóa nút kế tiếp đó; nút này có tối đa một con nên quay về trường hợp 1 hoặc 2.

```cpp
TreeNode* removeKey(TreeNode *t, int key) {
    if (!t) return nullptr;
    if (key < t->data) t->left = removeKey(t->left, key);
    else if (key > t->data) t->right = removeKey(t->right, key);
    else {
        if (!t->left || !t->right) {
            TreeNode *child = t->left ? t->left : t->right;
            delete t;
            return child;
        }
        TreeNode *s = t->right;
        while (s->left) s = s->left;
        t->data = s->data;
        t->right = removeKey(t->right, s->data);
    }
    return t;
}
```

# 5. Độ phức tạp và trường hợp suy biến

Tìm kiếm, chèn và xóa đều đi theo một đường từ gốc xuống, nên có chi phí O(h), với h là chiều cao cây.

- Cây cân bằng: h cỡ log n, các thao tác O(log n).
- **Cây suy biến:** chèn các khóa theo thứ tự tăng dần (1, 2, 3, ..., n) làm mỗi nút chỉ có con phải; cây thành một danh sách liên kết, h = n - 1 và các thao tác thành O(n).

Để luôn bảo đảm O(log n), cần cây tự cân bằng như AVL (Buổi 12) hoặc cây đỏ đen.

# 6. So sánh với các cấu trúc khác

| | Mảng đã sắp xếp | Danh sách liên kết | BST cân bằng |
|---|---|---|---|
| Tìm kiếm | O(log n) | O(n) | O(log n) |
| Chèn | O(n) | O(1) nếu biết vị trí | O(log n) |
| Xóa | O(n) | O(1) nếu biết vị trí | O(log n) |
| Duyệt theo thứ tự | O(n) | O(n) nếu đã sắp xếp | O(n) |

# 7. Ghi nhớ

- Trái nhỏ hơn, phải lớn hơn; inorder cho dãy tăng dần.
- Xóa nút hai con: thay bằng nút kế tiếp trung thứ tự.
- Chi phí O(h); cây suy biến khi chèn dữ liệu đã sắp xếp.
