---
title: "CO2003 - Buổi 13: Heap và hàng đợi ưu tiên (Heaps & Priority Queues)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Định nghĩa

**Heap nhị phân** là cây nhị phân thỏa hai điều kiện:

- **Hình dạng:** là cây nhị phân hoàn chỉnh (mọi mức đầy, mức cuối lấp từ trái sang phải).
- **Thứ tự heap:** trong **max-heap**, khóa của mỗi nút lớn hơn hoặc bằng khóa của các con; trong **min-heap** thì nhỏ hơn hoặc bằng.

Do đó gốc của max-heap là phần tử lớn nhất. Heap không sắp xếp các phần tử anh em với nhau, nên không dùng để tìm kiếm một khóa bất kỳ.

# 2. Lưu heap bằng mảng

Vì heap là cây hoàn chỉnh, ta lưu theo thứ tự mức vào mảng mà không cần con trỏ. Với chỉ số bắt đầu từ 0, nút ở vị trí i có:

- con trái ở `2i + 1`, con phải ở `2i + 2`,
- cha ở `(i - 1) / 2` (chia lấy phần nguyên).

Heap n phần tử có chiều cao floor(log2 n).

# 3. Các thao tác trên max-heap

## 3.1 Chèn (sift up)

Đặt phần tử mới vào cuối mảng, rồi đổi chỗ với cha chừng nào nó còn lớn hơn cha. Chi phí O(log n).

```cpp
void push(vector<int> &a, int x) {
    a.push_back(x);
    int i = a.size() - 1;
    while (i > 0 && a[(i - 1) / 2] < a[i]) {
        swap(a[i], a[(i - 1) / 2]);
        i = (i - 1) / 2;
    }
}
```

## 3.2 Lấy gốc (sift down)

Lấy phần tử ở gốc, đưa phần tử cuối mảng lên gốc, rồi đổi chỗ với con lớn hơn chừng nào nó còn nhỏ hơn con đó. Chi phí O(log n).

```cpp
void siftDown(vector<int> &a, int i, int n) {
    while (true) {
        int l = 2 * i + 1, r = 2 * i + 2, m = i;
        if (l < n && a[l] > a[m]) m = l;
        if (r < n && a[r] > a[m]) m = r;
        if (m == i) return;
        swap(a[i], a[m]);
        i = m;
    }
}
```

## 3.3 Xây heap từ mảng (heapify)

Gọi `siftDown` cho các nút từ `n/2 - 1` lùi về 0. Tổng chi phí chỉ là **O(n)**, nhanh hơn chèn lần lượt n phần tử (O(n log n)).

# 4. Hàng đợi ưu tiên

Hàng đợi ưu tiên cho phép thêm phần tử và lấy phần tử có độ ưu tiên cao nhất. Cài bằng heap thì:

| Thao tác | Mảng chưa sắp xếp | Mảng đã sắp xếp | Heap |
|---|---|---|---|
| Thêm | O(1) | O(n) | O(log n) |
| Lấy lớn nhất | O(n) | O(1) | O(log n) |
| Xem lớn nhất | O(n) | O(1) | O(1) |

Trong C++, `std::priority_queue<int>` là max-heap; min-heap viết là `priority_queue<int, vector<int>, greater<int>>`.

Ứng dụng: lập lịch theo độ ưu tiên, thuật toán Dijkstra, trộn k danh sách đã sắp xếp, tìm k phần tử lớn nhất.

# 5. Heap sort

1. Xây max-heap từ mảng: O(n).
2. Lặp n - 1 lần: đổi gốc (lớn nhất) với phần tử cuối của heap, giảm kích thước heap đi 1, rồi `siftDown` gốc: mỗi lần O(log n).

Heap sort chạy O(n log n) trong mọi trường hợp, sắp xếp tại chỗ với O(1) bộ nhớ phụ, nhưng không ổn định.

# 6. Ghi nhớ

- Heap = cây hoàn chỉnh + thứ tự heap; gốc là lớn nhất (max-heap).
- Lưu bằng mảng: con của i là 2i+1 và 2i+2, cha là (i-1)/2.
- Chèn và lấy gốc O(log n); xây heap O(n); heap sort O(n log n).
