# W1-T3: Kiểm tra tài liệu CO2003 (06/12/2026)

**Kết luận:** việc này **đã có sẵn trong repo**, mình không soạn thêm. Đủ 15/15 buổi có ít nhất một tài liệu, 11/11 file PDF đều có lớp chữ (trích được văn bản, không phải ảnh chụp). Chỉ còn vài điểm cần bạn xem trước khi nạp cho chatbot.

| Buổi | Tên buổi | Tài liệu | Số trang | Có chữ |
|---|---|---|---|---|
| 1 | Course Introduction & C++ Review | CH01 | 116 | Có |
| 2 | Arrays & Pointers, Dynamic Allocation | CH02 | 73 | Có |
| 3 | Algorithm Complexity Analysis | CH01 | 116 | Có |
| 4 | Singly Linked Lists | CH02 | 73 | Có |
| 5 | Doubly & Circular Linked Lists | CH03, A1 | 63, 10 | Có |
| 6 | Stack | CH03 | 63 | Có |
| 7 | Queue | CH03 | 63 | Có |
| 8 | Recursion | CH01 | 116 | Có |
| 9 | Sorting | CH04 | 61 | Có |
| 10 | Trees & Binary Trees | CH05 | 63 | Có |
| 11 | Binary Search Trees (BST) | CH05 | 63 | Có |
| 12 | AVL Trees | CH06, CH07 | 109, 29 | Có |
| 13 | Heaps & Priority Queues | N13 | 3 | Có |
| 14 | Graphs | CH09 | 44 | Có |
| 15 | Hash Tables & Review | CH08 | 124 | Có |

| Key | File | Dùng cho buổi | Trang | Có chữ |
|---|---|---|---|---|
| CH01 | `CO2003_Ch01_Basic-Concepts_Recursion_Complexity.pdf` | 1, 3, 8 | 116 | Có |
| CH02 | `CO2003_Ch02_Lists-P1_Array-List_Singly-Linked-List.pdf` | 2, 4 | 73 | Có |
| CH03 | `CO2003_Ch03_Lists-P2_Doubly-Circular-Lists_Stack_Queue.pdf` | 5, 6, 7 | 63 | Có |
| CH04 | `CO2003_Ch04_Sorting.pdf` | 9 | 61 | Có |
| CH05 | `CO2003_Ch05_Tree-Concepts_Binary-Tree_BST.pdf` | 10, 11 | 63 | Có |
| CH06 | `CO2003_Ch06_Advanced-BST_AVL_Splay.pdf` | 12 | 109 | Có |
| CH07 | `CO2003_Ch07_Multiway-Trees_B-Tree.pdf` | 12 | 29 | Có |
| CH08 | `CO2003_Ch08_Searching_Hash-Table.pdf` | 15 | 124 | Có |
| CH09 | `CO2003_Ch09_Graph.pdf` | 14 | 44 | Có |
| A1 | `CO2003_Assignment1_Symbol-Table-by-List_Spec.pdf` | 5 | 10 | Có |
| N13 | `CO2003_S13_Heaps-and-Priority-Queues.pdf` | 13 | 3 | Có |

## Cần bạn xem trước khi nạp cho chatbot

1. **Một file dùng cho nhiều buổi:** CH01 (buổi 1, 3, 8), CH02 (buổi 2, 4), CH03 (buổi 5, 6, 7), CH05 (buổi 10, 11). Nếu script nạp tải cùng một PDF lên nhiều buổi thì chatbot sẽ có các đoạn **trùng nhau**, và câu trả lời ghi nguồn "Buổi, tài liệu, trang" sẽ không biết trang đó thuộc buổi nào. Cách xử lý: (a) tách mỗi chương thành các file theo khoảng trang của từng buổi, đặt tên `BuoiXX_...`; hoặc (b) khi nạp, loại trùng theo nội dung file. Mình làm được (a) nếu bạn xác nhận buổi nào dùng những trang nào; đây là chỗ cần người biết cách thầy dạy.
2. **Tên file theo chương, không theo buổi** (kế hoạch ghi "đặt tên theo buổi"). Liên quan điểm 1.
3. **Bản quyền:** các slide là của giảng viên môn CO2003 (ghi trong `docs/materials/CO2003/README.md`). Kế hoạch ghi "tài liệu được phép dùng". Nên xin thầy xác nhận, và nếu repo công khai thì cân nhắc không đưa PDF gốc lên.
4. **Buổi 13 (Heap)** không có slide; nhóm đã viết ghi chú 3 trang `CO2003_S13_Heaps-and-Priority-Queues.pdf`. Đây là tài liệu duy nhất do nhóm soạn, bạn cần đọc kỹ để trả lời nếu thầy hỏi.
5. Tài liệu bằng tiếng Anh; chatbot dùng BGE-M3 (đa ngữ) nên ổn, nhưng bộ câu hỏi đánh giá nên có cả câu hỏi tiếng Việt.

**Ngoài phạm vi, tình cờ thấy:** `docs/evaluation/chatbot_eval_CO2003.json` đã có 50 mục (W1-T4 yêu cầu 40 trong phạm vi + 10 ngoài phạm vi). Mình chưa rà nội dung.
