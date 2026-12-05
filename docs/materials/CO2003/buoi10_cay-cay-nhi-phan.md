---
title: "CO2003 - Buổi 10: Cây và cây nhị phân (Trees & Binary Trees)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Thuật ngữ

Cây là tập hợp các nút nối với nhau bằng các cạnh, không có chu trình, có một nút đặc biệt gọi là **gốc** (root).

| Thuật ngữ | Ý nghĩa |
|---|---|
| Nút cha, nút con | Nút u là cha của v nếu có cạnh từ u xuống v |
| Lá (leaf) | Nút không có con |
| Nút trong | Nút có ít nhất một con |
| Bậc của nút | Số con của nút |
| Độ sâu (depth) | Số cạnh từ gốc đến nút; gốc có độ sâu 0 |
| Chiều cao (height) | Số cạnh trên đường dài nhất từ nút xuống một lá; chiều cao của cây là chiều cao của gốc |
| Cây con | Một nút cùng tất cả con cháu của nó |

Cây có n nút thì có đúng n - 1 cạnh.

# 2. Cây nhị phân

Cây nhị phân là cây mà mỗi nút có tối đa hai con, phân biệt **con trái** và **con phải**.

```cpp
struct TreeNode {
    int data;
    TreeNode *left, *right;
    TreeNode(int x) : data(x), left(nullptr), right(nullptr) {}
};
```

Một số loại đặc biệt:

- **Cây nhị phân đầy đủ** (full): mỗi nút có 0 hoặc 2 con.
- **Cây nhị phân hoàn chỉnh** (complete): mọi mức đều đầy, trừ mức cuối được lấp từ trái sang phải. Heap dùng loại cây này (Buổi 13).
- **Cây nhị phân hoàn hảo** (perfect): mọi nút trong có 2 con và mọi lá cùng độ sâu; chiều cao h thì có 2^(h+1) - 1 nút.

Cây nhị phân n nút có chiều cao ít nhất khoảng log2(n) và nhiều nhất n - 1 (cây suy biến thành danh sách).

# 3. Duyệt cây nhị phân

Ba cách duyệt theo chiều sâu, khác nhau ở thời điểm thăm nút gốc:

| Cách duyệt | Thứ tự |
|---|---|
| Tiền thứ tự (preorder) | Gốc, trái, phải |
| Trung thứ tự (inorder) | Trái, gốc, phải |
| Hậu thứ tự (postorder) | Trái, phải, gốc |

```cpp
void inorder(TreeNode *t) {
    if (!t) return;
    inorder(t->left);
    cout << t->data << ' ';
    inorder(t->right);
}
```

Ví dụ với cây có gốc 1, con trái 2 (có hai con 4 và 5), con phải 3:

- Preorder: 1 2 4 5 3
- Inorder: 4 2 5 1 3
- Postorder: 4 5 2 3 1

Duyệt **theo mức** (level order) thăm các nút từ trên xuống, từ trái sang phải, dùng một hàng đợi: 1 2 3 4 5.

Mọi cách duyệt đều thăm mỗi nút một lần, nên có độ phức tạp O(n).

# 4. Một số bài toán trên cây bằng đệ quy

```cpp
int countNodes(TreeNode *t) { return t ? 1 + countNodes(t->left) + countNodes(t->right) : 0; }
int height(TreeNode *t) {     // cây rỗng có chiều cao -1
    if (!t) return -1;
    return 1 + max(height(t->left), height(t->right));
}
```

# 5. Ứng dụng

- Cây biểu thức: lá là toán hạng, nút trong là toán tử; duyệt hậu thứ tự cho biểu thức hậu tố.
- Cây thư mục của hệ điều hành, cây DOM của trang web.
- Nền tảng cho cây nhị phân tìm kiếm, AVL và heap ở các buổi sau.

# 6. Ghi nhớ

- Cây n nút có n - 1 cạnh; chiều cao tính theo số cạnh.
- Preorder: gốc trước; inorder: gốc giữa; postorder: gốc sau.
- Duyệt theo mức dùng hàng đợi; các cách duyệt đều O(n).
