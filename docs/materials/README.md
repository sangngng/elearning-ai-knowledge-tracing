# Tài liệu bài giảng (nguồn cho trợ lý môn học)

`CO2003/` gồm 15 tài liệu, mỗi buổi một file, do nhóm tự soạn theo mục tiêu từng buổi trong `docs/data/dsa_co2003_sessions_en.json`.

- `buoiXX_*.md`: bản gốc Markdown, dễ sửa.
- `pdf/buoiXX_*.pdf`: bản PDF có chữ, dùng để giảng viên tải lên buổi học và để trợ lý RAG nạp và trích dẫn theo trang.

Tạo lại PDF (cần pandoc và xelatex):

```bash
cd docs/materials/CO2003
for f in buoi*.md; do pandoc "$f" -o "pdf/${f%.md}.pdf" --pdf-engine=xelatex -V mainfont="DejaVu Sans" -V monofont="DejaVu Sans Mono" -V geometry:margin=2cm -V fontsize=11pt --no-highlight; done
```

Bộ câu hỏi đánh giá trợ lý nằm ở `docs/evaluation/chatbot_eval_CO2003.json` (và `.csv`).
