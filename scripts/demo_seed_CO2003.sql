-- Throwaway demo data for CO2003 (1 instructor, 8 students, 10 sessions, 48 questions). Login password: Demo@2026
-- Load once into an empty database. Not the official seed (task S1-3).
insert into users(id,name,email,password_hash,role) values ('11111111-1111-4111-8111-111111111111','Nguyen Van A','a.nguyen@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','instructor');
insert into users(id,name,email,password_hash,role) values ('11111111-1111-4111-8111-111111111112','Admin Demo','admin@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','admin');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333331','Nguyen Van B','b.nguyen@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333332','Tran Thi C','c.tran@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333333','Le Van D','d.le@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333334','Pham Van E','e.pham@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333335','Hoang Thi F','f.hoang@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333336','Vu Van G','g.vu@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333337','Do Van H','h.do@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into users(id,name,email,password_hash,role) values ('33333333-3333-4333-8333-333333333338','Ngo Thi K','k.ngo@hcmut.edu.vn','$2a$10$cfPDOI9wCin05firJVwZUO6eocTE/k7.sF0KTuMsZY4RwQUK252gm','student');
insert into semesters(id,code,name,start_date,end_date,is_active) values ('22222222-2222-4222-8222-222222222222','Semester 262','Semester 262 (2026-2027)','2026-09-07','2027-01-31',true);
insert into courses(id,instructor_id,title,description,is_published) values ('44444444-4444-4444-8444-444444444444','11111111-1111-4111-8111-111111111111','CO2003 Data Structures and Algorithms','4 credits, 10 sessions',true);
insert into course_classes(id,course_id,semester_id,class_code,instructor_id,max_capacity,default_room) values ('55555555-5555-4555-8555-555555555555','44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222','CC01','11111111-1111-4111-8111-111111111111',60,'B4-301');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333331');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333332');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333333');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333334');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333335');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333336');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333337');
insert into enrollments(class_id,user_id) values ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333338');
insert into skills(code,name) values ('DSA-ARRAY','Array');
insert into skills(code,name) values ('DSA-COMPLEXITY','Complexity');
insert into skills(code,name) values ('DSA-GRAPH','Graph');
insert into skills(code,name) values ('DSA-HASH','Hash');
insert into skills(code,name) values ('DSA-LINKEDLIST','Linkedlist');
insert into skills(code,name) values ('DSA-QUEUE','Queue');
insert into skills(code,name) values ('DSA-RECURSION','Recursion');
insert into skills(code,name) values ('DSA-SORT','Sort');
insert into skills(code,name) values ('DSA-STACK','Stack');
insert into skills(code,name) values ('DSA-TREE','Tree');
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000001','55555555-5555-4555-8555-555555555555',1,'Basic Concepts, Recursion and Algorithm Complexity','2026-10-20','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001','aaaaaaaa-aaaa-4aaa-8aaa-000000000001','Quiz 1',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-COMPLEXITY'),'A piece of code has two nested for loops, each running from 1 to n, with a simple assignment as the body. What is its complexity?','[{"id": "A", "text": "O(n²)"}, {"id": "B", "text": "O(n)"}, {"id": "C", "text": "O(2n)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'A',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-RECURSION'),'A recursive factorial function missing its base case (n = 0 or n = 1) will lead to?','[{"id": "A", "text": "It runs faster"}, {"id": "B", "text": "The result is always 1"}, {"id": "C", "text": "The result is always 0"}, {"id": "D", "text": "Infinite recursion and a call stack overflow"}]'::jsonb,'D',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-COMPLEXITY'),'What is the complexity of the loop: for (int i = 1; i <= n; i *= 2) { sum++; }?','[{"id": "A", "text": "O(n)"}, {"id": "B", "text": "O(n log n)"}, {"id": "C", "text": "O(√n)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'D',3);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-COMPLEXITY'),'What is the complexity of: for (int i = 0; i < n; i++) for (int j = 0; j < i; j++) { count++; }?','[{"id": "A", "text": "O(n)"}, {"id": "B", "text": "O(n²)"}, {"id": "C", "text": "O(2^n)"}, {"id": "D", "text": "O(n log n)"}]'::jsonb,'B',4);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-COMPLEXITY'),'What is the complexity of: for (int i = 1; i <= n; i++) for (int j = 1; j <= n; j += i) { count++; }?','[{"id": "A", "text": "O(n log n)"}, {"id": "B", "text": "O(n²)"}, {"id": "C", "text": "O(n)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'A',5);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-RECURSION'),'Which two parts must a correct recursive function have in order to terminate?','[{"id": "A", "text": "A loop and a counter variable"}, {"id": "B", "text": "A global variable shared by all calls"}, {"id": "C", "text": "A base case and a recursive step that moves toward it"}, {"id": "D", "text": "Two or more parameters"}]'::jsonb,'C',6);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-RECURSION'),'Given int f(int n) { if (n <= 1) return 1; return f(n - 1) + f(n - 2); } what is f(5)?','[{"id": "A", "text": "5"}, {"id": "B", "text": "13"}, {"id": "C", "text": "7"}, {"id": "D", "text": "8"}]'::jsonb,'D',7);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001',(select id from skills where code='DSA-RECURSION'),'What is the time complexity (as an upper bound) of the naive recursive Fibonacci function fib(n) = fib(n - 1) + fib(n - 2)?','[{"id": "A", "text": "O(n)"}, {"id": "B", "text": "O(2^n)"}, {"id": "C", "text": "O(n²)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'B',8);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000002','55555555-5555-4555-8555-555555555555',2,'Lists (Part 1): Array List and Singly Linked List','2026-10-27','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002','aaaaaaaa-aaaa-4aaa-8aaa-000000000002','Quiz 2',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-ARRAY'),'After the code: int x = 10; int *p = &x; *p = 20; what is the value of x?','[{"id": "A", "text": "10"}, {"id": "B", "text": "Compilation error"}, {"id": "C", "text": "The address of x"}, {"id": "D", "text": "20"}]'::jsonb,'D',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-ARRAY'),'What is the time complexity of accessing the element arr[i] of an array?','[{"id": "A", "text": "O(1)"}, {"id": "B", "text": "O(n²)"}, {"id": "C", "text": "O(n)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'A',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-ARRAY'),'What is the worst-case complexity of inserting an element at the beginning of a sequential array of n elements (shifting the others)?','[{"id": "A", "text": "O(1)"}, {"id": "B", "text": "O(n log n)"}, {"id": "C", "text": "O(log n)"}, {"id": "D", "text": "O(n)"}]'::jsonb,'D',3);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-ARRAY'),'Given int a[5]; int *p = a; the expression *(p + 2) is equivalent to?','[{"id": "A", "text": "&a[2]"}, {"id": "B", "text": "a[2]"}, {"id": "C", "text": "a[3]"}, {"id": "D", "text": "a + 2"}]'::jsonb,'B',4);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-ARRAY'),'An array allocated with int *a = new int[n]; must be freed how?','[{"id": "A", "text": "a = NULL;"}, {"id": "B", "text": "delete[] a;"}, {"id": "C", "text": "delete a;"}, {"id": "D", "text": "free(a);"}]'::jsonb,'B',5);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-LINKEDLIST'),'What is the complexity of inserting a node at the head of a singly linked list (with a head pointer)?','[{"id": "A", "text": "O(n)"}, {"id": "B", "text": "O(n²)"}, {"id": "C", "text": "O(1)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'C',6);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-LINKEDLIST'),'What is the worst-case complexity of searching for a value in a singly linked list of n nodes?','[{"id": "A", "text": "O(n)"}, {"id": "B", "text": "O(1)"}, {"id": "C", "text": "O(n log n)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'A',7);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-LINKEDLIST'),'To delete the node right after node p (where p->next is not NULL), the correct approach is?','[{"id": "A", "text": "Save q = p->next; set p->next = q->next; free q"}, {"id": "B", "text": "Set p->next = NULL"}, {"id": "C", "text": "Set p = p->next, then free p"}, {"id": "D", "text": "Free p->next first, then set p->next = p->next->next"}]'::jsonb,'A',8);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002',(select id from skills where code='DSA-LINKEDLIST'),'Compared with arrays, the main drawback of linked lists is?','[{"id": "A", "text": "Elements cannot be deleted"}, {"id": "B", "text": "New elements cannot be added"}, {"id": "C", "text": "The size must be fixed"}, {"id": "D", "text": "Accessing the i-th element takes O(n)"}]'::jsonb,'D',9);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000003','55555555-5555-4555-8555-555555555555',3,'Lists (Part 2): Doubly and Circular Linked Lists, Stack and Queue','2026-11-03','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003','aaaaaaaa-aaaa-4aaa-8aaa-000000000003','Quiz 3',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-LINKEDLIST'),'The advantage of a doubly linked list over a singly linked list is?','[{"id": "A", "text": "It uses less memory"}, {"id": "B", "text": "It can be traversed in both directions, and a node can be deleted in O(1) when a pointer to it is known"}, {"id": "C", "text": "The i-th element is accessed in O(1)"}, {"id": "D", "text": "No head pointer is needed"}]'::jsonb,'B',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-LINKEDLIST'),'In a singly circular linked list, where does the next pointer of the last node point?','[{"id": "A", "text": "The node just before it"}, {"id": "B", "text": "Itself"}, {"id": "C", "text": "NULL"}, {"id": "D", "text": "The first node"}]'::jsonb,'D',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-STACK'),'Which principle does a stack follow?','[{"id": "A", "text": "FIFO (first in, first out)"}, {"id": "B", "text": "Random"}, {"id": "C", "text": "LIFO (last in, first out)"}, {"id": "D", "text": "By priority"}]'::jsonb,'C',3);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-STACK'),'Which data structure is best suited to check whether a string of brackets ()[]{} is balanced?','[{"id": "A", "text": "Two-dimensional array"}, {"id": "B", "text": "Hash table"}, {"id": "C", "text": "Stack"}, {"id": "D", "text": "Queue"}]'::jsonb,'C',4);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-STACK'),'What is the value of the postfix expression 3 4 + 2 * ?','[{"id": "A", "text": "24"}, {"id": "B", "text": "14"}, {"id": "C", "text": "9"}, {"id": "D", "text": "10"}]'::jsonb,'B',5);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-STACK'),'Performing pop on an empty stack causes which situation?','[{"id": "A", "text": "Memory leak"}, {"id": "B", "text": "Stack underflow"}, {"id": "C", "text": "Collision"}, {"id": "D", "text": "Stack overflow"}]'::jsonb,'B',6);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-QUEUE'),'Which principle does a queue follow?','[{"id": "A", "text": "By largest value"}, {"id": "B", "text": "FIFO (first in, first out)"}, {"id": "C", "text": "LIFO (last in, first out)"}, {"id": "D", "text": "Random"}]'::jsonb,'B',7);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-QUEUE'),'Enqueue 1, 2, 3 into an empty queue, then dequeue once. Which element is at the front now?','[{"id": "A", "text": "The queue is empty"}, {"id": "B", "text": "1"}, {"id": "C", "text": "3"}, {"id": "D", "text": "2"}]'::jsonb,'D',8);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-QUEUE'),'What is the main purpose of a circular queue implemented with an array?','[{"id": "A", "text": "To grow the array automatically"}, {"id": "B", "text": "To reuse the empty slots at the start of the array without shifting elements"}, {"id": "C", "text": "To allow random access"}, {"id": "D", "text": "To sort elements automatically"}]'::jsonb,'B',9);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003',(select id from skills where code='DSA-QUEUE'),'A queue is implemented with a singly linked list. What is needed so that both enqueue and dequeue run in O(1)?','[{"id": "A", "text": "Only a head pointer"}, {"id": "B", "text": "A head pointer and a tail pointer"}, {"id": "C", "text": "A sorted list"}, {"id": "D", "text": "A fixed-size array"}]'::jsonb,'B',10);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000004','55555555-5555-4555-8555-555555555555',4,'Sorting','2026-11-10','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000004','aaaaaaaa-aaaa-4aaa-8aaa-000000000004','Quiz 4',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000004',(select id from skills where code='DSA-SORT'),'What is the worst-case complexity of Quick Sort?','[{"id": "A", "text": "O(n)"}, {"id": "B", "text": "O(n log n)"}, {"id": "C", "text": "O(n²)"}, {"id": "D", "text": "O(log n)"}]'::jsonb,'C',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000004',(select id from skills where code='DSA-SORT'),'What is the time complexity of Merge Sort in all cases?','[{"id": "A", "text": "O(n)"}, {"id": "B", "text": "O(n²)"}, {"id": "C", "text": "O(log n)"}, {"id": "D", "text": "O(n log n)"}]'::jsonb,'D',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000004',(select id from skills where code='DSA-SORT'),'Which sorting algorithm repeatedly selects the smallest remaining element and swaps it into the next position?','[{"id": "A", "text": "Selection sort"}, {"id": "B", "text": "Merge sort"}, {"id": "C", "text": "Quick sort"}, {"id": "D", "text": "Insertion sort"}]'::jsonb,'A',3);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000004',(select id from skills where code='DSA-SORT'),'Which of these algorithms needs O(n) auxiliary memory for its merge step when sorting an array?','[{"id": "A", "text": "Selection sort"}, {"id": "B", "text": "Insertion sort"}, {"id": "C", "text": "Merge sort"}, {"id": "D", "text": "Quick sort"}]'::jsonb,'C',4);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000005','55555555-5555-4555-8555-555555555555',5,'Tree Concepts, Binary Trees and Binary Search Trees','2026-11-17','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000005','aaaaaaaa-aaaa-4aaa-8aaa-000000000005','Quiz 5',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000005',(select id from skills where code='DSA-TREE'),'In what order does a preorder traversal of a binary tree visit the nodes?','[{"id": "A", "text": "Right, root, left"}, {"id": "B", "text": "Left, root, right"}, {"id": "C", "text": "Left, right, root"}, {"id": "D", "text": "Root, left, right"}]'::jsonb,'D',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000005',(select id from skills where code='DSA-TREE'),'With the root at level 0, what is the maximum number of nodes at level i of a binary tree?','[{"id": "A", "text": "2^(i+1)"}, {"id": "B", "text": "2i"}, {"id": "C", "text": "2^i"}, {"id": "D", "text": "i²"}]'::jsonb,'C',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000005',(select id from skills where code='DSA-TREE'),'What sequence of keys does an inorder traversal of a binary search tree produce?','[{"id": "A", "text": "Ascending"}, {"id": "B", "text": "Level by level"}, {"id": "C", "text": "Random"}, {"id": "D", "text": "Descending"}]'::jsonb,'A',3);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000005',(select id from skills where code='DSA-TREE'),'Insert 50, 30, 70, 20, 40 in that order into an empty BST. What is the preorder traversal?','[{"id": "A", "text": "50 30 70 20 40"}, {"id": "B", "text": "20 40 30 70 50"}, {"id": "C", "text": "20 30 40 50 70"}, {"id": "D", "text": "50 30 20 40 70"}]'::jsonb,'D',4);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000005',(select id from skills where code='DSA-TREE'),'If keys already sorted in ascending order are inserted into an empty BST, what is the search complexity afterwards?','[{"id": "A", "text": "O(n log n)"}, {"id": "B", "text": "O(n)"}, {"id": "C", "text": "O(log n)"}, {"id": "D", "text": "O(1)"}]'::jsonb,'B',5);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000006','55555555-5555-4555-8555-555555555555',6,'Advanced BST: AVL Tree and Splay Tree','2026-11-24','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000006','aaaaaaaa-aaaa-4aaa-8aaa-000000000006','Quiz 6',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000006',(select id from skills where code='DSA-TREE'),'What is the balance condition of an AVL tree?','[{"id": "A", "text": "The left subtree is always taller than the right"}, {"id": "B", "text": "All leaf nodes are at the same level"}, {"id": "C", "text": "For every node, the heights of its two subtrees differ by at most 1"}, {"id": "D", "text": "Both subtrees have the same number of nodes"}]'::jsonb,'C',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000006',(select id from skills where code='DSA-TREE'),'Insert 10, 20, 30 in that order into an empty AVL tree. Which rotation is needed and what is the new root?','[{"id": "A", "text": "Right rotation at node 30; the root is 10"}, {"id": "B", "text": "No rotation; the root stays 10"}, {"id": "C", "text": "Left-right rotation; the root is 30"}, {"id": "D", "text": "Left rotation at node 10; the root is 20"}]'::jsonb,'D',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000006',(select id from skills where code='DSA-TREE'),'What is the height of an AVL tree with n nodes?','[{"id": "A", "text": "O(log n)"}, {"id": "B", "text": "O(√n)"}, {"id": "C", "text": "O(n)"}, {"id": "D", "text": "O(1)"}]'::jsonb,'A',3);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000007','55555555-5555-4555-8555-555555555555',7,'Multiway Trees and B-Trees','2026-12-01','07:00','09:50','B4-301');
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000008','55555555-5555-4555-8555-555555555555',8,'Searching and Hash Tables','2026-12-08','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000008','aaaaaaaa-aaaa-4aaa-8aaa-000000000008','Quiz 8',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000008',(select id from skills where code='DSA-HASH'),'What is a collision in a hash table?','[{"id": "A", "text": "The hash function returns a negative value"}, {"id": "B", "text": "Two different keys are hashed to the same position"}, {"id": "C", "text": "One key is hashed to two positions"}, {"id": "D", "text": "The hash table is completely full"}]'::jsonb,'B',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000008',(select id from skills where code='DSA-HASH'),'How does collision handling by chaining work?','[{"id": "A", "text": "Find the next empty slot in the table"}, {"id": "B", "text": "Each slot of the table holds a linked list of elements with the same hash index"}, {"id": "C", "text": "Immediately double the table size"}, {"id": "D", "text": "Delete the old element"}]'::jsonb,'B',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000008',(select id from skills where code='DSA-HASH'),'With a good hash function and a reasonable load factor, what is the average search complexity in a hash table?','[{"id": "A", "text": "O(n log n)"}, {"id": "B", "text": "O(1)"}, {"id": "C", "text": "O(log n)"}, {"id": "D", "text": "O(n)"}]'::jsonb,'B',3);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000008',(select id from skills where code='DSA-HASH'),'A hash table has 7 slots, h(k) = k mod 7 and uses linear probing. After inserting 10, 17 and 24 in that order, in which slot is 24 stored?','[{"id": "A", "text": "3"}, {"id": "B", "text": "4"}, {"id": "C", "text": "5"}, {"id": "D", "text": "6"}]'::jsonb,'C',4);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000009','55555555-5555-4555-8555-555555555555',9,'Graphs','2026-12-15','07:00','09:50','B4-301');
insert into quizzes(id,session_id,title,is_published) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000009','aaaaaaaa-aaaa-4aaa-8aaa-000000000009','Quiz 9',true);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000009',(select id from skills where code='DSA-GRAPH'),'Which data structure does breadth-first search (BFS) use?','[{"id": "A", "text": "Heap"}, {"id": "B", "text": "Hash table"}, {"id": "C", "text": "Stack"}, {"id": "D", "text": "Queue"}]'::jsonb,'D',1);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000009',(select id from skills where code='DSA-GRAPH'),'Which structure or technique is commonly used for depth-first search (DFS)?','[{"id": "A", "text": "Stack or recursion"}, {"id": "B", "text": "Queue"}, {"id": "C", "text": "Heap"}, {"id": "D", "text": "AVL tree"}]'::jsonb,'A',2);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000009',(select id from skills where code='DSA-GRAPH'),'How much memory does an adjacency matrix of a graph with n vertices take?','[{"id": "A", "text": "O(1)"}, {"id": "B", "text": "O(n)"}, {"id": "C", "text": "O(n²)"}, {"id": "D", "text": "O(n log n)"}]'::jsonb,'C',3);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000009',(select id from skills where code='DSA-GRAPH'),'A complete undirected graph (every pair of vertices is connected) has 5 vertices. How many edges does it have?','[{"id": "A", "text": "5"}, {"id": "B", "text": "10"}, {"id": "C", "text": "15"}, {"id": "D", "text": "20"}]'::jsonb,'B',4);
insert into questions(quiz_id,skill_id,prompt,options,correct_answer,position) values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000009',(select id from skills where code='DSA-GRAPH'),'When is an adjacency list usually better than an adjacency matrix?','[{"id": "A", "text": "When the graph is sparse (few edges)"}, {"id": "B", "text": "When the number of vertices is very small"}, {"id": "C", "text": "When the graph is complete"}, {"id": "D", "text": "When edge lookup must be O(1) for every pair"}]'::jsonb,'A',5);
insert into course_sessions(id,class_id,session_number,title,session_date,start_time,end_time,room) values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000010','55555555-5555-4555-8555-555555555555',10,'Review','2026-12-22','07:00','09:50','B4-301');
-- Attendance history for sessions 1-7 (already held), so the statistics page has data.
-- Deterministic: the same students are late, absent or excused every time the file is loaded.
-- No record = absent (a finished session without a record counts as absent).
insert into attendance_records(session_id,user_id,status,checkin_time,method,note)
select cs.id, e.user_id, x.status,
       case when x.status in ('present','late') then (cs.session_date + cs.start_time + make_interval(mins => x.minute)) at time zone 'Asia/Ho_Chi_Minh' end,
       case when x.status = 'present' then 'pin' else 'manual' end,
       case x.status when 'late' then 'Arrived after the PIN expired' when 'excused' then 'Medical certificate' end
from course_sessions cs
join enrollments e on e.class_id = cs.class_id and e.status = 'enrolled'
cross join lateral (
  select abs(hashtext(cs.session_number::text || e.user_id::text)) % 20 as r
) h
cross join lateral (
  select case when h.r = 0 then 'absent' when h.r = 1 then 'late' when h.r = 2 then 'excused' else 'present' end as status,
         case when h.r = 1 then 20 else 3 + h.r % 7 end as minute
) x
where cs.class_id = '55555555-5555-4555-8555-555555555555' and cs.session_number <= 7 and x.status <> 'absent';

-- Quiz results: sessions 1-6 have already been held, so most students have submitted their quiz.
-- Deterministic: a fixed ability per student (mixed from the last digit of the id, so b.nguyen is above average) and a hash per question,
-- so the same answers are produced every time the file is loaded. About one submission in twelve is missing.
create temporary table demo_quiz_plan as
select q.id as quiz_id, cs.id as session_id, cs.session_date, e.user_id,
       ((right(e.user_id::text, 1))::int * 5) % 8 as ability
from quizzes q
join course_sessions cs on cs.id = q.session_id
join enrollments e on e.class_id = cs.class_id and e.status = 'enrolled'
where cs.class_id = '55555555-5555-4555-8555-555555555555'
  and cs.session_number <= 6
  and abs(hashtext(q.id::text || e.user_id::text)) % 12 <> 0;

insert into quiz_interactions(user_id, session_id, question_id, skill_id, is_correct, attempt_count, created_at)
select p.user_id, p.session_id, qu.id, qu.skill_id,
       (abs(hashtext(qu.id::text || p.user_id::text)) % 100) < 45 + p.ability * 6,
       1,
       (p.session_date + time '20:00' + make_interval(mins => qu.position)) at time zone 'Asia/Ho_Chi_Minh'
from demo_quiz_plan p
join questions qu on qu.quiz_id = p.quiz_id;

insert into quiz_submissions(quiz_id, user_id, score, max_score, duration_ms, submitted_at)
select p.quiz_id, p.user_id,
       count(*) filter (where i.is_correct), count(*),
       (180 + abs(hashtext(p.quiz_id::text || p.user_id::text)) % 420) * 1000,
       max(i.created_at)
from demo_quiz_plan p
join questions qu on qu.quiz_id = p.quiz_id
join quiz_interactions i on i.question_id = qu.id and i.user_id = p.user_id
group by p.quiz_id, p.user_id;

drop table demo_quiz_plan;

-- Grade book: four components (weights add up to 100). Attendance, quiz average and the assignment are graded;
-- the midterm is graded; the final exam has not taken place yet, so it has no scores.
insert into grade_components(id, class_id, name, category, weight_percent, max_score) values
  ('cccccccc-cccc-4ccc-8ccc-000000000001','55555555-5555-4555-8555-555555555555','Chuyên cần','other',10,10),
  ('cccccccc-cccc-4ccc-8ccc-000000000002','55555555-5555-4555-8555-555555555555','Quiz trung bình','quiz',20,10),
  ('cccccccc-cccc-4ccc-8ccc-000000000003','55555555-5555-4555-8555-555555555555','Bài tập lớn','other',20,10),
  ('cccccccc-cccc-4ccc-8ccc-000000000004','55555555-5555-4555-8555-555555555555','Giữa kỳ','midterm',20,10),
  ('cccccccc-cccc-4ccc-8ccc-000000000005','55555555-5555-4555-8555-555555555555','Cuối kỳ','final',30,10);

-- Attendance score = share of the 7 held sessions the student attended (present, late or excused) x 10.
insert into grade_entries(component_id, user_id, score, graded_by, note)
select 'cccccccc-cccc-4ccc-8ccc-000000000001', e.user_id,
       round(10.0 * count(ar.id) filter (where ar.status in ('present','late','excused')) / 7, 2),
       '11111111-1111-4111-8111-111111111111', 'Tính từ bảng điểm danh buổi 1-7'
from enrollments e
join course_sessions cs on cs.class_id = e.class_id and cs.session_number <= 7
left join attendance_records ar on ar.session_id = cs.id and ar.user_id = e.user_id
where e.class_id = '55555555-5555-4555-8555-555555555555' and e.status = 'enrolled'
group by e.user_id;

-- Quiz average: mean percentage of the submitted quizzes, on a 10-point scale.
insert into grade_entries(component_id, user_id, score, graded_by, note)
select 'cccccccc-cccc-4ccc-8ccc-000000000002', qs.user_id,
       round(avg(10.0 * qs.score / qs.max_score), 2),
       '11111111-1111-4111-8111-111111111111', 'Trung bình các quiz buổi 1-6'
from quiz_submissions qs
group by qs.user_id;

-- Assignment and midterm: a deterministic score per student around a level set by the student's ability.
insert into grade_entries(component_id, user_id, score, graded_by, note)
select c.id, e.user_id,
       least(10, greatest(3, round(2 * (5.2 + (((right(e.user_id::text,1))::int * 5) % 8) * 0.5
                 + ((abs(hashtext(c.id::text || e.user_id::text)) % 21) - 10) / 10.0)) / 2)),
       '11111111-1111-4111-8111-111111111111',
       case c.category when 'midterm' then 'Thi giữa kỳ tuần 13' else 'Nộp đúng hạn' end
from grade_components c
join enrollments e on e.class_id = c.class_id and e.status = 'enrolled'
where c.id in ('cccccccc-cccc-4ccc-8ccc-000000000003','cccccccc-cccc-4ccc-8ccc-000000000004');

-- Move the whole demo semester forward by whole weeks, so that sessions 1-7 have been held and session 8 is the next one
-- on the day the file is loaded. Weekdays do not change. Run scripts/refresh-demo.bat shortly before a demonstration.
do $$
declare
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  next_session date := (select session_date from course_sessions
                        where class_id = '55555555-5555-4555-8555-555555555555' and session_number = 8);
  days integer := case when today < next_session then 0 else ((today - next_session) / 7 + 1) * 7 end;
begin
  update semesters set start_date = start_date + days, end_date = end_date + days
    where id = '22222222-2222-4222-8222-222222222222';
  update course_sessions set session_date = session_date + days
    where class_id = '55555555-5555-4555-8555-555555555555';
  update attendance_records set checkin_time = checkin_time + make_interval(days => days);
  update quiz_interactions set created_at = created_at + make_interval(days => days);
  update quiz_submissions set submitted_at = submitted_at + make_interval(days => days);
end
$$;
