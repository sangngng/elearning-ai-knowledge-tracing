---
title: "CO2003 - Buổi 9: Sắp xếp (Sorting)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Bài toán sắp xếp

Cho dãy n phần tử, sắp xếp chúng theo thứ tự tăng dần. Ngoài độ phức tạp thời gian, ta còn quan tâm:

- **Bộ nhớ phụ:** thuật toán tại chỗ (in-place) chỉ dùng O(1) bộ nhớ thêm.
- **Tính ổn định** (stable): hai phần tử bằng nhau giữ nguyên thứ tự tương đối ban đầu.

# 2. Sắp xếp chọn (selection sort)

Ở bước i, tìm phần tử nhỏ nhất trong đoạn chưa sắp xếp và đổi chỗ với phần tử thứ i.

```cpp
void selectionSort(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int m = i;
        for (int j = i + 1; j < n; j++) if (a[j] < a[m]) m = j;
        swap(a[i], a[m]);
    }
}
```

Luôn O(n^2) phép so sánh, nhưng chỉ tối đa n - 1 lần đổi chỗ. Không ổn định.

# 3. Sắp xếp chèn (insertion sort)

Lần lượt chèn từng phần tử vào đúng vị trí trong đoạn đầu đã sắp xếp.

```cpp
void insertionSort(int a[], int n) {
    for (int i = 1; i < n; i++) {
        int x = a[i], j = i - 1;
        while (j >= 0 && a[j] > x) { a[j + 1] = a[j]; j--; }
        a[j + 1] = x;
    }
}
```

Trường hợp xấu nhất O(n^2) (dãy giảm dần), tốt nhất O(n) (dãy đã sắp xếp). Ổn định, rất nhanh với dãy gần như đã sắp xếp hoặc dãy ngắn.

# 4. Sắp xếp trộn (merge sort)

Chia để trị: chia dãy làm đôi, sắp xếp đệ quy từng nửa, rồi trộn hai nửa đã sắp xếp.

```cpp
void mergeSort(int a[], int tmp[], int l, int r) {
    if (r - l < 1) return;
    int m = (l + r) / 2;
    mergeSort(a, tmp, l, m);
    mergeSort(a, tmp, m + 1, r);
    int i = l, j = m + 1, k = l;
    while (i <= m && j <= r) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (i <= m) tmp[k++] = a[i++];
    while (j <= r) tmp[k++] = a[j++];
    for (k = l; k <= r; k++) a[k] = tmp[k];
}
```

Luôn O(n log n) theo hệ thức T(n) = 2T(n/2) + O(n). Cần O(n) bộ nhớ phụ. Ổn định.

# 5. Sắp xếp nhanh (quick sort)

Chọn một phần tử **chốt** (pivot), phân hoạch dãy thành phần nhỏ hơn chốt và phần lớn hơn chốt, rồi sắp xếp đệ quy hai phần.

- Trung bình O(n log n), thường nhanh nhất trong thực tế vì sắp xếp tại chỗ và truy cập bộ nhớ liên tục.
- Xấu nhất O(n^2) khi chốt luôn là phần tử nhỏ nhất hoặc lớn nhất, ví dụ chọn phần tử đầu với dãy đã sắp xếp. Chọn chốt ngẫu nhiên hoặc trung vị của ba phần tử giúp tránh trường hợp này.
- Không ổn định.

# 6. Bảng so sánh

| Thuật toán | Tốt nhất | Trung bình | Xấu nhất | Bộ nhớ phụ | Ổn định |
|---|---|---|---|---|---|
| Selection | O(n^2) | O(n^2) | O(n^2) | O(1) | Không |
| Insertion | O(n) | O(n^2) | O(n^2) | O(1) | Có |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | Có |
| Quick | O(n log n) | O(n log n) | O(n^2) | O(log n) | Không |
| Heap (Buổi 13) | O(n log n) | O(n log n) | O(n log n) | O(1) | Không |

Mọi thuật toán sắp xếp dựa trên so sánh cần ít nhất cỡ n log n phép so sánh trong trường hợp xấu nhất.

# 7. Ghi nhớ

- Dãy nhỏ hoặc gần như đã sắp xếp: insertion sort.
- Cần bảo đảm O(n log n) và ổn định: merge sort.
- Trung bình nhanh nhất, tại chỗ: quick sort với chốt tốt.
- Trong C++ dùng `std::sort` (không ổn định) hoặc `std::stable_sort` (ổn định).
