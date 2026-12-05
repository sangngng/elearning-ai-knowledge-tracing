---
title: "CO2003 - Buổi 14: Đồ thị (Graphs)"
subtitle: "Cấu trúc Dữ liệu và Giải thuật - Tài liệu bài giảng"
---

# 1. Khái niệm

Đồ thị G = (V, E) gồm tập **đỉnh** V và tập **cạnh** E nối các cặp đỉnh. Ký hiệu n = |V|, m = |E|.

| Thuật ngữ | Ý nghĩa |
|---|---|
| Đồ thị vô hướng | Cạnh (u, v) đi được cả hai chiều |
| Đồ thị có hướng | Cạnh u -> v chỉ đi từ u sang v |
| Đồ thị có trọng số | Mỗi cạnh có một giá trị (khoảng cách, chi phí) |
| Bậc của đỉnh | Số cạnh nối với đỉnh (có hướng: bậc vào và bậc ra) |
| Đường đi | Dãy đỉnh liên tiếp nhau bởi các cạnh |
| Chu trình | Đường đi quay về đỉnh xuất phát |
| Liên thông | Giữa hai đỉnh bất kỳ đều có đường đi (vô hướng) |

Cây là đồ thị vô hướng liên thông không có chu trình.

# 2. Biểu diễn đồ thị

## 2.1 Ma trận kề

Mảng n x n, `adj[u][v] = 1` (hoặc trọng số) nếu có cạnh từ u đến v.

- Kiểm tra có cạnh (u, v) trong O(1).
- Tốn O(n^2) bộ nhớ; liệt kê các đỉnh kề của u mất O(n).
- Phù hợp với đồ thị dày (m gần n^2).

## 2.2 Danh sách kề

Mỗi đỉnh giữ danh sách các đỉnh kề với nó: `vector<vector<int>> adj(n)`.

- Tốn O(n + m) bộ nhớ.
- Liệt kê đỉnh kề của u mất O(bậc của u).
- Kiểm tra có cạnh (u, v) mất O(bậc của u).
- Phù hợp với đồ thị thưa, là trường hợp phổ biến.

# 3. Duyệt theo chiều rộng (BFS)

Thăm đỉnh xuất phát, rồi mọi đỉnh cách nó 1 cạnh, rồi 2 cạnh, ... BFS dùng **hàng đợi**.

```cpp
vector<int> bfs(const vector<vector<int>> &adj, int s) {
    vector<int> dist(adj.size(), -1);
    queue<int> q;
    dist[s] = 0; q.push(s);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u])
            if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
    }
    return dist;
}
```

Với đồ thị **không trọng số**, BFS cho đường đi ngắn nhất (ít cạnh nhất) từ s đến mọi đỉnh.

# 4. Duyệt theo chiều sâu (DFS)

Đi sâu theo một nhánh đến khi không đi tiếp được thì quay lui. DFS dùng **đệ quy** (hoặc một ngăn xếp).

```cpp
void dfs(const vector<vector<int>> &adj, int u, vector<bool> &visited) {
    visited[u] = true;
    for (int v : adj[u])
        if (!visited[v]) dfs(adj, v, visited);
}
```

Ứng dụng của DFS: kiểm tra liên thông và đếm thành phần liên thông, phát hiện chu trình, sắp xếp tô pô cho đồ thị có hướng không chu trình.

# 5. Độ phức tạp

Cả BFS và DFS thăm mỗi đỉnh một lần và xét mỗi cạnh một lần (hai lần với đồ thị vô hướng):

- Danh sách kề: **O(n + m)**.
- Ma trận kề: **O(n^2)**.

# 6. Một số bài toán tiếp theo

- Đường đi ngắn nhất có trọng số không âm: thuật toán Dijkstra (dùng hàng đợi ưu tiên).
- Cây khung nhỏ nhất: Prim, Kruskal.

# 7. Ghi nhớ

- Đồ thị thưa: danh sách kề O(n + m); đồ thị dày: ma trận kề O(n^2).
- BFS dùng hàng đợi, cho đường đi ít cạnh nhất.
- DFS dùng đệ quy hoặc ngăn xếp.
- BFS và DFS đều O(n + m) với danh sách kề.
