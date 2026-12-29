# CO2003 lecture materials

The materials of the pilot course are the lecture slides of CO2003 Data Structures and Algorithms (MEng. Tran Ngoc Bao Duy and the Department of Computer Science, Faculty of Computer Science and Engineering, HCMUT), taken from the university LMS. They are in English.  The course has ten sessions: one chapter per session for the nine chapters, and a final review session.

The slides are stored in `materials/CO2003/` at the root of the repository. They remain the work of their authors and are included only for this course project.

## Files

| Key | File | Content |
|---|---|---|
| CH01 | `CO2003_Ch01_Basic-Concepts_Recursion_Complexity.pdf` | Basic concepts, recursion, Big-O, P and NP |
| CH02 | `CO2003_Ch02_Lists-P1_Array-List_Singly-Linked-List.pdf` | List ADT, array list, singly linked list |
| CH03 | `CO2003_Ch03_Lists-P2_Doubly-Circular-Lists_Stack_Queue.pdf` | Doubly and circular linked lists, stack, queue |
| CH04 | `CO2003_Ch04_Sorting.pdf` | Selection, insertion, Shell, bubble, quick and merge sort |
| CH05 | `CO2003_Ch05_Tree-Concepts_Binary-Tree_BST.pdf` | Tree concepts, binary trees, expression trees, BST |
| CH06 | `CO2003_Ch06_Advanced-BST_AVL_Splay.pdf` | AVL tree, splay tree |
| CH07 | `CO2003_Ch07_Multiway-Trees_B-Tree.pdf` | Multiway trees, B-trees |
| CH08 | `CO2003_Ch08_Searching_Hash-Table.pdf` | Sequential, binary, jump and interpolation search; hash tables |
| CH09 | `CO2003_Ch09_Graph.pdf` | Graph representation, BFS, DFS, topological sort |
| A1 | `CO2003_Assignment1_Symbol-Table-by-List_Spec.pdf` | Assignment 1 specification |

## Sessions

| Session | Title | Materials |
|---|---|---|
| 1 | Basic Concepts, Recursion and Algorithm Complexity | CH01 |
| 2 | Lists (Part 1): Array List and Singly Linked List | CH02, A1 |
| 3 | Lists (Part 2): Doubly and Circular Linked Lists, Stack and Queue | CH03 |
| 4 | Sorting | CH04 |
| 5 | Tree Concepts, Binary Trees and Binary Search Trees | CH05 |
| 6 | Advanced BST: AVL Tree and Splay Tree | CH06 |
| 7 | Multiway Trees and B-Trees | CH07 |
| 8 | Searching and Hash Tables | CH08 |
| 9 | Graphs | CH09 |
| 10 | Review | none (revision of CH01 to CH09) |

The team note on heaps and priority queues (`notes/`) is kept in the repository but is not loaded, because heaps are not a chapter of the slides.

The mapping is in `manifest.json`.

## Loading the materials into the demo class

1. Start the system (`mo-he-thong.bat` in the repository root). It uploads the slides when the class has none.
2. To replace all data with the sample data and slides, run `reset-du-lieu-mau.bat`. To upload the slides only, run `node scripts/load_materials.mjs --api http://localhost:8080`.

The script logs in as the demo lecturer and uploads each file to its sessions through the materials API. Files already attached to a session are skipped, so it can be run again.

The evaluation set of the course assistant (`docs/evaluation/chatbot_eval_CO2003.json`) refers to these files and to their PDF page numbers.
