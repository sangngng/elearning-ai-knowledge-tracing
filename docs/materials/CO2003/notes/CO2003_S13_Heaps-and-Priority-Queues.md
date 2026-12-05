---
title: "CO2003 - Session 13: Heaps and Priority Queues"
subtitle: "Data Structures and Algorithms - Supplementary lecture note"
---

This note covers session 13, which has no chapter in the lecture slides of the course. It was written by the project team.

# 1. Definition

A **binary heap** is a binary tree that satisfies two properties:

- **Shape:** it is a complete binary tree (every level is full except possibly the last, which is filled from left to right).
- **Heap order:** in a **max-heap**, the key of every node is greater than or equal to the keys of its children; in a **min-heap**, it is less than or equal.

The root of a max-heap therefore holds the largest key. A heap does not order siblings, so it cannot be used to search for an arbitrary key efficiently.

# 2. Storing a heap in an array

Because a heap is complete, it can be stored level by level in an array without pointers. With indices starting at 0, the node at index i has:

- its left child at `2i + 1` and its right child at `2i + 2`,
- its parent at `(i - 1) / 2` (integer division).

A heap with n elements has height floor(log2 n).

# 3. Operations on a max-heap

## 3.1 Insert (reheap up)

Put the new element at the end of the array, then swap it with its parent as long as it is larger than the parent. Cost: O(log n).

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

## 3.2 Delete the root (reheap down)

Remove the root, move the last element of the array to the root, then swap it with its larger child as long as it is smaller than that child. Cost: O(log n).

```cpp
void reheapDown(vector<int> &a, int i, int n) {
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

## 3.3 Build a heap from an array

Call `reheapDown` for the nodes from index `n/2 - 1` down to 0. The total cost is **O(n)**, which is faster than inserting the n elements one by one (O(n log n)).

# 4. Priority queues

A priority queue lets us insert elements and remove the element with the highest priority. Implemented with a heap:

| Operation | Unsorted array | Sorted array | Heap |
|---|---|---|---|
| Insert | O(1) | O(n) | O(log n) |
| Remove the maximum | O(n) | O(1) | O(log n) |
| Read the maximum | O(n) | O(1) | O(1) |

In C++, `std::priority_queue<int>` is a max-heap; a min-heap is `priority_queue<int, vector<int>, greater<int>>`.

Applications: scheduling by priority, Dijkstra's shortest-path algorithm, merging k sorted lists, finding the k largest elements.

# 5. Heap sort

1. Build a max-heap from the array: O(n).
2. Repeat n - 1 times: swap the root (the largest element) with the last element of the heap, shrink the heap by one, and call `reheapDown` on the root: O(log n) each time.

Heap sort runs in O(n log n) in every case, sorts in place with O(1) extra memory, and is not stable.

# 6. Summary

- Heap = complete binary tree + heap order; the root is the maximum in a max-heap.
- Array storage: the children of i are at 2i+1 and 2i+2, the parent at (i-1)/2.
- Insert and delete-root cost O(log n); building a heap costs O(n); heap sort costs O(n log n).
