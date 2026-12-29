# Hướng dẫn dùng chatbot RAG cho người mới

Tài liệu này giải thích chatbot môn học hoạt động thế nào, có thể hỏi gì, câu hỏi bị giới hạn ra sao và các cấu hình RAG đang chạy trong demo.

## 1. Bắt đầu trong ứng dụng

1. Mở `http://localhost:3000`.
2. Đăng nhập bằng `b.nguyen@hcmut.edu.vn` / `Demo@2026`.
3. Mở lớp `CC01`, rồi chọn tab **Trợ lý môn học**.
4. Gõ một câu hỏi về nội dung trong tài liệu môn học. Nhấn Enter để gửi; dùng Shift+Enter nếu muốn xuống dòng.
5. Đọc câu trả lời và mở phần nguồn để xem tài liệu, buổi học, trang và đoạn trích.

Demo hiện có 10 tài liệu CO2003 đã được nạp và đánh chỉ mục. Hãy hỏi trong phạm vi lớp CC01 để kiểm tra chatbot.

## 2. RAG nghĩa là gì?

RAG là viết tắt của **Retrieval-Augmented Generation**: tìm thông tin liên quan trước, rồi mới nhờ mô hình viết câu trả lời. Chatbot này được thiết kế để dùng tài liệu của lớp thay vì tự trả lời theo kiến thức chung trên Internet.

Luồng xử lý gồm các bước sau:

1. Giảng viên tải PDF hoặc PPTX lên một buổi học. Backend lưu file và gọi AI service để đánh chỉ mục. Nếu đánh chỉ mục thất bại, thao tác tải file vẫn thành công; cần xử lý lỗi hoặc chạy ingest lại.
2. AI service trích chữ theo từng trang PDF hoặc slide PPTX. PDF chỉ có ảnh scan, không có lớp văn bản, hiện chưa được OCR nên có thể không đánh chỉ mục được.
3. Văn bản được chia thành các đoạn ngắn có số trang. Mỗi đoạn được đổi thành vector bằng BGE-M3.
4. Khi sinh viên hỏi, câu hỏi cũng được đổi thành vector. Hệ thống tìm các đoạn gần nghĩa nhất trong tài liệu của **lớp đang mở** bằng pgvector.
5. Nếu đoạn tìm thấy đủ liên quan, Ollama/Qwen2.5 3B tạo câu trả lời dựa trên các đoạn đó và gắn trích dẫn.
6. Backend kiểm tra nguồn trích dẫn có thuộc lớp này không, sau đó lưu câu hỏi, câu trả lời, nguồn và trạng thái từ chối vào lịch sử của người hỏi.

Lịch sử chỉ hiển thị cho tài khoản hiện tại trong lớp đó, tối đa 50 lượt mới nhất.

## 3. Những câu hỏi có thể thử

Hỏi về khái niệm, cách hoạt động, so sánh, điều kiện áp dụng hoặc yêu cầu giải thích từng bước. Nên hỏi cụ thể và mỗi lượt tập trung vào một chủ đề.

### Đệ quy và độ phức tạp

- What are the two main components of a recursive algorithm?
- What is the purpose of a base case in recursion?
- How does the recursive case reduce a problem?
- Explain how to estimate the time complexity of a recursive algorithm.

### Danh sách, stack và queue

- How is a singly linked list different from an array list?
- What is the difference between a singly and a doubly linked list?
- How do stack and queue differ in the order items are removed?
- Which operations are commonly used with a stack?

### Cây và cây AVL

- What is the difference between preorder and inorder traversal?
- What is the balance condition of an AVL tree?
- When does an AVL tree need a rotation?
- How does a binary search tree organize its values?

### Hash table và đồ thị

- What is a collision in a hash table?
- How does chaining handle hash table collisions?
- What data structure does breadth-first search use?
- How does depth-first search differ from breadth-first search?

Có thể hỏi bằng tiếng Việt hoặc tiếng Anh; chatbot được hướng dẫn trả lời cùng ngôn ngữ với câu hỏi. Chất lượng phụ thuộc vào chữ có trong tài liệu và cách tài liệu diễn đạt chủ đề.

### Mẫu câu hỏi tốt

> Trong tài liệu buổi 3, stack hoạt động theo nguyên tắc nào? Hãy giải thích ngắn gọn và chỉ trang nguồn.

Mẫu hữu ích:

- “Giải thích [khái niệm] theo tài liệu của lớp.”
- “So sánh [A] và [B], nêu điểm khác nhau chính.”
- “Liệt kê các bước của [thuật toán] theo thứ tự.”
- “Điều kiện nào cần có để dùng [cấu trúc/thuật toán]?”
- “Nguồn nào trong lớp hỗ trợ câu trả lời? Cho biết trang.”

Tên buổi hoặc chương trong câu hỏi có thể giúp mô hình hiểu ý, nhưng giao diện chatbot hiện tìm trên toàn bộ tài liệu của lớp, chưa có bộ lọc buổi học riêng.

## 4. Câu hỏi bị giới hạn như thế nào?

- **Độ dài:** từ 1 đến 1000 ký tự sau khi bỏ khoảng trắng đầu/cuối. Ô nhập trên web cũng giới hạn 1000 ký tự.
- **Phạm vi:** tài liệu đã tải lên cho lớp đang mở. Chatbot không tra Internet và không được thiết kế để trả lời câu hỏi kiến thức chung ngoài tài liệu.
- **Nguồn:** câu trả lời hữu ích cần dựa vào đoạn tài liệu tìm được. Chatbot có thể từ chối nếu không thấy nguồn phù hợp hoặc nếu các đoạn tìm thấy không chứa câu trả lời.
- **Trích dẫn:** nguồn hiển thị tên tài liệu, buổi học, số trang và đoạn trích. Hãy mở nguồn để tự đối chiếu; trích dẫn không đảm bảo mô hình diễn giải luôn đúng.
- **Độ dài trả lời:** prompt yêu cầu ngắn, khoảng tối đa 150 từ, trừ khi câu hỏi yêu cầu danh sách hoặc các bước. Đây là chỉ dẫn cho mô hình, không phải giới hạn cứng tuyệt đối.
- **Quyền truy cập:** cần đăng nhập và phải đang học lớp (sinh viên), được phân công dạy lớp (giảng viên), hoặc là admin.

### Vì sao chatbot từ chối?

- `no_relevant_material`: không tìm được đoạn nào vượt ngưỡng liên quan 0.52. Mô hình ngôn ngữ chưa được gọi.
- `model_found_no_answer`: có đoạn liên quan, nhưng mô hình kết luận các đoạn đó không trả lời câu hỏi.

Từ chối không nhất thiết có nghĩa là câu hỏi sai. Có thể tài liệu chưa nói đến chủ đề, chữ trong file không trích xuất được, hoặc câu hỏi dùng cách diễn đạt khác tài liệu quá nhiều. Thử nêu tên chương/khái niệm rõ hơn hoặc hỏi một phần nhỏ hơn.

## 5. Cấu hình RAG đang chạy

Các giá trị dưới đây được đọc trực tiếp từ AI service trong Compose ngày 29/12/2026. Mặc định được khai báo trong `ai_service/rag/config.py`; một số biến được truyền qua `docker-compose.yml`.

| Cấu hình | Giá trị hiện tại | Ý nghĩa dễ hiểu |
|---|---:|---|
| `EMBEDDING_MODEL` | `BAAI/bge-m3` | Mô hình biến văn bản thành vector để tìm các đoạn gần nghĩa. |
| `EMBEDDING_DEVICE` | `cpu` | Tạo embedding bằng CPU trong AI service. |
| `EMBEDDING_BATCH_SIZE` | `8` | Xử lý tối đa 8 đoạn trong một lô embedding. |
| `EMBEDDING_DIMENSION` | `1024` | Số chiều của mỗi vector, phải khớp cột vector trong PostgreSQL. |
| `LLM_PROVIDER` | `ollama` | Nơi chạy mô hình trả lời là Ollama cục bộ. |
| `LLM_MODEL` | `qwen2.5:3b` | Mô hình tạo câu trả lời, chạy trên máy qua Ollama. |
| `LLM_TEMPERATURE` | `0.1` | Thấp để câu trả lời ít ngẫu nhiên hơn. |
| `LLM_MAX_TOKENS` | `512` | Giới hạn số token mô hình có thể tạo. Token không tương đương chính xác với một từ. |
| `LLM_CONTEXT_TOKENS` | `4096` | Kích thước ngữ cảnh tối đa được gửi cho Qwen. |
| `LLM_TIMEOUT_SECONDS` | `180` | Thời gian tối đa chờ Ollama cho một lượt gọi. |
| `RAG_CHUNK_MAX_CHARS` | `1200` | Độ dài mục tiêu tối đa của một đoạn tài liệu, tính bằng ký tự. Đoạn không đi xuyên qua ranh giới trang. |
| `RAG_CHUNK_OVERLAP_CHARS` | `150` | Phần lặp lại giữa các đoạn dài để giữ ngữ cảnh quanh chỗ cắt. |
| `RAG_CHUNK_MIN_CHARS` | `40` | Bỏ đoạn quá ngắn, thường không đủ ngữ cảnh để tìm kiếm. |
| `RAG_BOILERPLATE_PAGE_RATIO` | `0.6` | Bỏ dòng lặp xuất hiện trên ít nhất khoảng 60% số trang, như tiêu đề/chân trang lặp. |
| `RAG_CANDIDATE_K` | `40` | Khi gộp trang trùng, đọc tối đa 40 ứng viên đầu từ CSDL trước khi lọc tiếp. |
| `RAG_MERGE_DUPLICATE_PAGES` | `true` | Gộp trang liên tiếp có cùng nội dung, thường do slide animation xuất thành nhiều trang. |
| `RAG_TOP_K` | `5` | Giữ tối đa 5 đoạn tốt nhất sau khi gộp trang trùng. |
| `RAG_MIN_SIMILARITY` | `0.52` | Ngưỡng liên quan cosine tối thiểu của đoạn tốt nhất. Thấp hơn ngưỡng thì từ chối trước khi gọi Qwen. |
| `RAG_RELATIVE_MARGIN` | `0.16` | Bỏ đoạn yếu hơn đoạn tốt nhất quá 0.16 điểm, để giảm nguồn chỉ liên quan lỏng lẻo. |

**Similarity 0.52 không có nghĩa là “đúng 52%”.** Đây là điểm cosine giữa hai vector văn bản. Ngưỡng chỉ là cửa lọc liên quan đã hiệu chỉnh cho bộ tài liệu này, không phải xác suất đúng.

Ví dụ: nếu đoạn tốt nhất có điểm `0.72`, mức tương đối là `0.72 - 0.16 = 0.56`; các đoạn dưới 0.56 bị bỏ. Nếu đoạn tốt nhất là `0.60`, mức tương đối tính ra 0.44 nhưng ngưỡng tối thiểu vẫn là 0.52, nên chỉ giữ đoạn từ 0.52 trở lên.

## 6. Cấu hình nằm ở đâu?

- Giá trị mặc định: `ai_service/rag/config.py`.
- Ví dụ biến môi trường: `ai_service/.env.example`.
- Cấu hình Compose thực dùng: phần `ai_service.environment` trong `docker-compose.yml`.
- Compose hiện truyền trực tiếp `LLM_MODEL` và `RAG_MIN_SIMILARITY` từ file `.env` ở thư mục gốc, nếu có; mặc định model là `qwen2.5:3b` và threshold là `0.52`.
- Ollama lưu model trong `.local/ollama` ở checkout trên ổ D. Embedding BGE-M3 nằm trong Docker volume `ai_models`.

Muốn đổi một giá trị khi chạy Compose, thêm biến tương ứng vào `ai_service.environment` trong `docker-compose.yml` rồi build/chạy lại AI service. Không cần đổi mã truy xuất để thử ngưỡng khác, nhưng nên chạy lại bộ đánh giá sau khi thay đổi threshold. Đừng xem threshold là con số chung cho mọi môn hoặc bộ tài liệu.

## 7. Nếu không chạy được

- **Chatbot báo AI chưa sẵn sàng:** kiểm tra `docker compose --profile app ps`; xem Ollama và `ai_service` có đang chạy không.
- **Câu hỏi hợp lý nhưng bị từ chối:** thử câu rõ hơn, kiểm tra tài liệu đã gắn vào đúng lớp, và xác nhận tài liệu có chữ trích xuất được.
- **Không có nguồn hoặc trang:** mở thẻ nguồn; file scan có thể không có lớp văn bản. Hỏi giảng viên để có PDF văn bản hoặc PPTX phù hợp.
- **Lần đầu trả lời chậm:** BGE-M3 và Qwen có thể cần tải/nạp model, nhất là trên CPU. Những lượt sau thường nhanh hơn khi model còn trong bộ nhớ.
- **Lịch sử không thấy:** kiểm tra đang đăng nhập đúng tài khoản và đang mở đúng lớp; lịch sử riêng theo tài khoản và lớp.
