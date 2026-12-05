# Đặc tả 28 use case (đã đối chiếu với mã nguồn ngày 06/12/2026)

Nguồn: `report/content/appendix_uc.tex` (bản đã vá). Mỗi use case có một sơ đồ riêng trong `docs/diagrams/uc/` (.drawio và .png). Trường *Alternative and exception flows* gộp luồng thay thế (A) và ngoại lệ (E) như trong báo cáo.

Sơ đồ tổng quan theo vai trò: `docs/diagrams/uc/00_Overview_by_role.png`.


## UC01 — Log in

| | |
|---|---|
| **Tác nhân (Actor)** | User |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR1 |
| **Mô tả** | A student, lecturer or administrator signs in with an e-mail address and a password and is taken to the home page of his or her role. |
| **Tiền điều kiện** | The user has an account. |
| **Hậu điều kiện** | The user is authenticated; every later request carries the token. |

**Sơ đồ:** `docs/diagrams/uc/UC01_*.png`

**Luồng chính (Main flow)**

1. The user opens the login page.
2. The user enters e-mail and password and submits.
3. The system checks the password against the stored bcrypt hash.
4. The system issues a signed token (JWT) that carries the user id and role.
5. The browser stores the token for the session and opens the home page of the role.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Wrong e-mail or password: the system shows an error without saying which field was wrong.
- A2. Quick login: instead of typing, the user may press a demo account card, which submits that account's e-mail and password (demo data only).
- A3. Self-registration exists in the API (POST /api/auth/register) but no screen offers it yet.

## UC02 — Log out

| | |
|---|---|
| **Tác nhân (Actor)** | User |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR1 |
| **Mô tả** | The user ends the session on the current browser. |
| **Tiền điều kiện** | The user is logged in. |
| **Hậu điều kiện** | No request from this browser is authenticated until the user logs in again. |

**Sơ đồ:** `docs/diagrams/uc/UC02_*.png`

**Luồng chính (Main flow)**

1. The user opens the account menu and chooses Log out.
2. The browser deletes the stored token and the cached user data.
3. The system returns to the login page.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- None.

## UC03 — View and update personal profile

| | |
|---|---|
| **Tác nhân (Actor)** | User |
| **Trạng thái** | Planned |
| **Yêu cầu (FR)** | --- |
| **Mô tả** | The user sees his or her name, e-mail, student or staff code and role, and can change the display name and the password. |
| **Tiền điều kiện** | The user is logged in. |
| **Hậu điều kiện** | The profile is updated; a new password is stored only as a hash. |

**Sơ đồ:** `docs/diagrams/uc/UC03_*.png`

**Luồng chính (Main flow)**

1. The user opens the profile page.
2. The system shows the profile data.
3. The user edits the display name, or enters the current password and a new password twice.
4. The system validates the data and saves it.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Current password wrong or new passwords do not match: the system rejects the change.

## UC04 — View my classes

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR2 |
| **Mô tả** | The student sees the classes of the active semester in which he or she is enrolled. |
| **Tiền điều kiện** | The student is logged in. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC04_*.png`

**Luồng chính (Main flow)**

1. The student opens the home page or "My courses".
2. The system returns the classes of the student in the active semester with course code, name, class code and lecturer.
3. The page shows one card per class; a click opens the course page.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. The student has no class: the page shows an empty state.

## UC05 — View the weekly timetable

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR6 |
| **Mô tả** | The student sees the sessions of all his or her classes placed in the periods of the HCMUT day for one week. |
| **Tiền điều kiện** | The student is logged in and enrolled in at least one class. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC05_*.png`

**Luồng chính (Main flow)**

1. The student opens the timetable.
2. The system returns the sessions of the week with date, start and end period, room and title.
3. The page places each session in its day and periods and highlights today.
4. The student moves to the previous or next week.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No session in the week: the grid is empty.

## UC06 — View session content and materials

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR7, FR16 |
| **Mô tả** | The student opens a session of a course and reads its title, objective and materials. |
| **Tiền điều kiện** | The student is enrolled in the class. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC06_*.png`

**Luồng chính (Main flow)**

1. The student opens the course page and a session.
2. The system returns the session details and the list of materials.
3. The student opens or downloads a material.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No material uploaded: the session shows only its description.
- A2. A file opens only for a logged-in member of the class; a missing file returns an error.

## UC07 — Check in with a PIN

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR9, FR10 |
| **Mô tả** | During a session the student records his or her presence by entering the four-digit PIN shown by the lecturer. |
| **Tiền điều kiện** | The student is enrolled; the lecturer has opened attendance for the session (UC18). |
| **Hậu điều kiện** | One attendance record exists for the student and the session. |

**Sơ đồ:** `docs/diagrams/uc/UC07_*.png`

**Luồng chính (Main flow)**

1. The check-in box appears on the course page within a few seconds of the lecturer opening attendance.
2. The student enters the PIN and submits.
3. The system checks the window, the enrollment and the number of attempts, and compares the PIN.
4. The system records the student as present with the method "PIN" and the time.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Wrong PIN: the attempt is counted and the remaining attempts are shown.
- A2. Second wrong PIN: the student is locked for the session and must ask the lecturer (UC19).
- A3. Window closed or expired, or student already checked in: the system rejects the request.

## UC08 — View my attendance history

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR12 |
| **Mô tả** | The student sees his or her status in every past session of a course and the attendance rate. |
| **Tiền điều kiện** | The student is enrolled in the class. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC08_*.png`

**Luồng chính (Main flow)**

1. The student opens the attendance tab of a course.
2. The system returns one row per past session with date, time and status.
3. The page shows the list and the attendance rate.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No session has taken place yet: the list is empty.

## UC09 — Take a quiz

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR13 |
| **Mô tả** | The student answers the multiple-choice quiz of a session; the server grades it. |
| **Tiền điều kiện** | The student is enrolled; the quiz is published. |
| **Hậu điều kiện** | One interaction row per answered question is stored. |

**Sơ đồ:** `docs/diagrams/uc/UC09_*.png`

**Luồng chính (Main flow)**

1. The student opens the quiz of a session.
2. The system sends the questions and options without the answer key.
3. The student answers and submits.
4. The server grades each answer, stores one interaction per question and returns the score and the correct options.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Unanswered questions: the page asks for confirmation before submitting.

## UC10 — View my quiz results and course grades

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR17 |
| **Mô tả** | The student sees the score of each quiz attempt and the grade components and total grade of each course. |
| **Tiền điều kiện** | The student is enrolled; results or grades exist. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC10_*.png`

**Luồng chính (Main flow)**

1. The student opens the grades tab of a course.
2. The system returns the quiz attempts and the grade items with the student's scores.
3. The page shows each item, its weight and the weighted total.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No grade entered yet: the item is shown as not graded.

## UC11 — View my personal dashboard

| | |
|---|---|
| **Tác nhân (Actor)** | Student |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR18 |
| **Mô tả** | The student sees a summary of the semester: number of classes, timetable of the week, sessions attended and missed and the grade of each course. |
| **Tiền điều kiện** | The student is logged in. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC11_*.png`

**Luồng chính (Main flow)**

1. The student opens the dashboard page.
2. The system returns the summary of each enrolled class.
3. The page shows the totals as figures, the week's timetable and one row per course with attendance and grade.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No session has finished yet: the attendance rate is shown as a dash.

## UC12 — Ask the course assistant

| | |
|---|---|
| **Tác nhân (Actor)** | Student; secondary: AI service |
| **Trạng thái** | Planned |
| **Yêu cầu (FR)** | FR20, FR21 |
| **Mô tả** | The student asks a question about a course; the assistant answers only from the materials of the course and cites them. |
| **Tiền điều kiện** | The student is enrolled; the class has indexed materials. |
| **Hậu điều kiện** | The exchange is stored in the chat history. |

**Sơ đồ:** `docs/diagrams/uc/UC12_*.png`

**Luồng chính (Main flow)**

1. The student opens the assistant on the course page and types a question.
2. The back end checks the enrollment and forwards the question to the AI service.
3. The AI service retrieves the closest passages of the class materials.
4. The local language model writes the answer from these passages; the answer appears progressively with its sources.
5. The system stores the question, the answer and the response time.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No passage close enough: the assistant replies that the course materials do not cover the question, without calling the model.
- A2. AI service unavailable: the page shows an error and the question is not lost.

## UC13 — View the classes I teach

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR2 |
| **Mô tả** | The lecturer sees the classes assigned to him or her in the active semester. |
| **Tiền điều kiện** | The lecturer is logged in. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC13_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens the home page.
2. The system returns the classes of the lecturer with enrollment and capacity.
3. The page shows one card per class.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No class assigned: empty state.

## UC14 — Import the class list

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer; secondary: Administrator |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR3 |
| **Mô tả** | The lecturer imports the list of students of a class exported from the university registration system. |
| **Tiền điều kiện** | The class exists and the lecturer teaches it; the students have accounts. |
| **Hậu điều kiện** | The enrollments of the class are updated. |

**Sơ đồ:** `docs/diagrams/uc/UC14_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens the participants tab and chooses Import.
2. The lecturer selects a CSV file or pastes a list of student e-mail addresses.
3. The system checks each e-mail address and enrolls the students in one transaction, locking the class row.
4. The system reports how many students were added, already enrolled or not found.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Import would exceed the capacity: the database trigger rejects the extra rows and the report says so.
- A2. E-mail without an account: listed as not found and skipped.

## UC15 — View the students of a class

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR12 |
| **Mô tả** | The lecturer sees the enrolled students with code, name, sessions attended and attendance rate. |
| **Tiền điều kiện** | The lecturer teaches the class. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC15_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens the participants tab.
2. The system returns the students and their attendance summary.
3. The lecturer sorts or searches the list.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No student enrolled: empty state.

## UC16 — Manage sessions

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR4, FR5 |
| **Mô tả** | The lecturer creates the sessions of a class one by one (the API can also create all fifteen in one step), and edits or deletes a session. |
| **Tiền điều kiện** | The lecturer teaches the class. |
| **Hậu điều kiện** | The sessions appear in the course page and in the timetable. |

**Sơ đồ:** `docs/diagrams/uc/UC16_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens the sessions tab and chooses Create.
2. The lecturer enters number, title, date, start and end time and room.
3. The system validates the number (1 to 15, unique in the class) and the time range and saves the session.
4. To edit or delete, the lecturer selects a session; the system saves the change.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Invalid or conflicting data: nothing is saved and the error is shown.
- A2. Delete of a session that has attendance: rejected.
- A3. Session number already used, or end time before start time: rejected.
- A4. Bulk creation of all fifteen sessions exists in the API only; the screen creates one session at a time.

## UC17 — Manage session materials

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer; secondary: AI service |
| **Trạng thái** | Partial |
| **Yêu cầu (FR)** | FR16 |
| **Mô tả** | The lecturer uploads, lists and deletes the files of a session; uploaded files are indexed for the course assistant. |
| **Tiền điều kiện** | The lecturer teaches the class; the session exists. |
| **Hậu điều kiện** | The material and its passages are stored. |

**Sơ đồ:** `docs/diagrams/uc/UC17_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens a session and chooses Add material.
2. The lecturer selects a PDF or PPTX file of at most 25 MB (the title is taken from the file name).
3. The system stores the file and its metadata.
4. The AI service extracts the text and indexes the passages.
5. Students of the class see the material (UC06).

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Unsupported or too large file: rejected.
- A2. File without text (scanned pages): stored but reported as not indexed.
- A3. Gap today: files are stored and shown to students but are not yet indexed for the course assistant.

## UC18 — Open and close PIN attendance

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR8, FR11 |
| **Mô tả** | The lecturer opens an attendance window for a session; the system generates a PIN that the lecturer shows to the class. |
| **Tiền điều kiện** | The lecturer teaches the class; the session is today. |
| **Hậu điều kiện** | Check-ins (UC07) are accepted only while the window is open. |

**Sơ đồ:** `docs/diagrams/uc/UC18_*.png`

**Luồng chính (Main flow)**

1. The lecturer selects the session and chooses Open attendance, optionally with a lifetime of 1 to 15 minutes.
2. The system generates a random four-digit PIN and its expiry time.
3. The page shows the PIN, a countdown and the live list of the class.
4. When the time is up or the lecturer chooses Close, the window closes and the PIN is erased.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. A window is already open for the session: the existing one is shown.

## UC19 — Mark attendance manually

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR11 |
| **Mô tả** | The lecturer sets the status of a student in a session to present, late, absent or excused. |
| **Tiền điều kiện** | The lecturer teaches the class; the session exists. |
| **Hậu điều kiện** | The record of the student for the session has the new status. |

**Sơ đồ:** `docs/diagrams/uc/UC19_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens the attendance list of the session.
2. The lecturer clicks the status of a student.
3. The system creates or updates the record with the method "manual" and the lecturer as author.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Student not enrolled: rejected.

## UC20 — View the attendance of one session

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR12 |
| **Mô tả** | The lecturer sees every student of the class with his or her status in one session, updated live while attendance is open. |
| **Tiền điều kiện** | The lecturer teaches the class. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC20_*.png`

**Luồng chính (Main flow)**

1. The lecturer selects a session in the attendance tab.
2. The system returns the students with status, method and time, and the locked students.
3. While the window is open the list refreshes automatically.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- None.

## UC21 — View attendance statistics of the class

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR12 |
| **Mô tả** | The lecturer sees enrollment against capacity and the participation of each session as a chart. |
| **Tiền điều kiện** | The lecturer teaches the class. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC21_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens the statistics tab.
2. The system aggregates the attendance records of all sessions.
3. The page shows the figures and one bar per session.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No session has taken place: zero values.

## UC22 — View the attendance record of one student

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR19 |
| **Mô tả** | The lecturer sees, for one student, every past session with date, time and status, the missed sessions and the percentage. |
| **Tiền điều kiện** | The lecturer teaches the class; the student is enrolled. |
| **Hậu điều kiện** | None (read only). |

**Sơ đồ:** `docs/diagrams/uc/UC22_*.png`

**Luồng chính (Main flow)**

1. The lecturer selects a student in the participants tab.
2. The system returns the student's status in each past session.
3. The page lists the missed sessions first and shows the counts and the percentage.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No finished session yet: the rate is shown as a dash.

## UC23 — Manage the question bank

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Planned |
| **Yêu cầu (FR)** | FR14 |
| **Mô tả** | The lecturer creates, edits and deletes multiple-choice questions and labels each with a skill. |
| **Tiền điều kiện** | The lecturer teaches the course. |
| **Hậu điều kiện** | The question is available for quizzes. |

**Sơ đồ:** `docs/diagrams/uc/UC23_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens the question bank of the course.
2. The lecturer enters the stem, four options, the correct option and the skill.
3. The system validates and saves the question.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Missing option or skill: rejected.
- A2. Delete of a question already answered by students: the question is archived instead.

## UC24 — Create a quiz for a session

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Planned |
| **Yêu cầu (FR)** | FR14 |
| **Mô tả** | The lecturer builds the quiz of a session from questions of the bank and publishes it. |
| **Tiền điều kiện** | The session and the questions exist. |
| **Hậu điều kiện** | Students of the class can take the quiz (UC09). |

**Sơ đồ:** `docs/diagrams/uc/UC24_*.png`

**Luồng chính (Main flow)**

1. The lecturer opens a session and chooses Create quiz.
2. The lecturer selects questions from the bank, filtered by skill.
3. The lecturer saves and publishes the quiz.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. No question selected: rejected.

## UC25 — Enter and view student grades

| | |
|---|---|
| **Tác nhân (Actor)** | Lecturer |
| **Trạng thái** | Implemented |
| **Yêu cầu (FR)** | FR17 |
| **Mô tả** | The lecturer defines the grade components of a class, enters or imports scores, and sees the grade sheet of the class. |
| **Tiền điều kiện** | The lecturer teaches the class. |
| **Hậu điều kiện** | Grades are stored; each student sees his or her own (UC10). |

**Sơ đồ:** `docs/diagrams/uc/UC25_*.png`

**Luồng chính (Main flow)**

1. The lecturer defines grade items with weights whose total is at most 100%.
2. The lecturer enters scores per student or imports a CSV file.
3. The page also lists every stored quiz attempt of the class.
4. The page shows one row per student with each item and the weighted total.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Score outside the range of the item, or total weight above 100%: rejected (the screen checks the total weight; the API does not yet).

## UC26 — Manage users and roles

| | |
|---|---|
| **Tác nhân (Actor)** | Administrator |
| **Trạng thái** | Planned |
| **Yêu cầu (FR)** | FR22 |
| **Mô tả** | The administrator creates, edits and deactivates accounts and assigns the role of each account. |
| **Tiền điều kiện** | The administrator is logged in. |
| **Hậu điều kiện** | The account exists with the given role. |

**Sơ đồ:** `docs/diagrams/uc/UC26_*.png`

**Luồng chính (Main flow)**

1. The administrator opens user management and searches a user or chooses Create.
2. The administrator enters name, e-mail, code and role.
3. The system validates uniqueness and saves the account.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. E-mail or code already used: rejected.

## UC27 — Manage semesters

| | |
|---|---|
| **Tác nhân (Actor)** | Administrator |
| **Trạng thái** | Planned |
| **Yêu cầu (FR)** | FR22 |
| **Mô tả** | The administrator creates semesters with their dates and sets the active one. |
| **Tiền điều kiện** | The administrator is logged in. |
| **Hậu điều kiện** | The active semester determines the classes shown to users. |

**Sơ đồ:** `docs/diagrams/uc/UC27_*.png`

**Luồng chính (Main flow)**

1. The administrator opens semester management.
2. The administrator enters code (e.g.\ HK261), start and end dates.
3. The administrator marks one semester as active.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Overlapping dates or end before start: rejected.

## UC28 — Manage courses and classes, assign lecturers

| | |
|---|---|
| **Tác nhân (Actor)** | Administrator |
| **Trạng thái** | Planned |
| **Yêu cầu (FR)** | FR22 |
| **Mô tả** | The administrator maintains the course catalog and the classes of a semester and assigns a lecturer and a capacity to each class. |
| **Tiền điều kiện** | The semester exists. |
| **Hậu điều kiện** | The class appears for its lecturer (UC13). |

**Sơ đồ:** `docs/diagrams/uc/UC28_*.png`

**Luồng chính (Main flow)**

1. The administrator creates or edits a course (code, name, credits).
2. The administrator creates a class of the course in a semester with code and capacity.
3. The administrator assigns the lecturer.

**Luồng thay thế và ngoại lệ (Alternative and exception flows)**

- A1. Capacity lower than the current enrollment: rejected.
