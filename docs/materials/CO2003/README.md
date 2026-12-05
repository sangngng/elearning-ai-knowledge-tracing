# CO2003 lecture materials

The materials of the pilot course are the lecture slides of CO2003 Data Structures and Algorithms (MEng. Tran Ngoc Bao Duy and the Department of Computer Science, Faculty of Computer Science and Engineering, HCMUT), taken from the university LMS. They are in English. Session 13 (heaps) has no chapter in the slides, so the team wrote a short note for it.

The slides belong to their authors and this repository is public, so they are **not committed**. Each member keeps a copy in `materials/CO2003/` at the root of the repository; that folder is ignored by git.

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
| N13 | `notes/pdf/CO2003_S13_Heaps-and-Priority-Queues.pdf` | Team note for session 13 (in the repository) |

## Sessions

| Session | Title | Materials |
|---|---|---|
| 1 | Course Introduction & C++ Review | CH01 |
| 2 | Arrays & Pointers, Dynamic Allocation | CH02 |
| 3 | Algorithm Complexity Analysis | CH01 |
| 4 | Singly Linked Lists | CH02 |
| 5 | Doubly & Circular Linked Lists | CH03, A1 |
| 6 | Stack | CH03 |
| 7 | Queue | CH03 |
| 8 | Recursion | CH01 |
| 9 | Sorting | CH04 |
| 10 | Trees & Binary Trees | CH05 |
| 11 | Binary Search Trees (BST) | CH05 |
| 12 | AVL Trees | CH06, CH07 (further reading) |
| 13 | Heaps & Priority Queues | N13 |
| 14 | Graphs | CH09 |
| 15 | Hash Tables & Review | CH08 |

The mapping is in `manifest.json`.

## Loading the materials into the demo class

1. Copy the slides into `materials/CO2003/` with the file names above.
2. Start the system and load the demo data (`scripts/start-dev.bat`, `scripts/load-demo-data.bat`).
3. Run `scripts/load-materials.bat` (or `node scripts/load_materials.mjs --api http://localhost:8080`).

The script logs in as the demo lecturer and uploads each file to its sessions through the materials API. Files already attached to a session are skipped, so it can be run again.

The evaluation set of the course assistant (`docs/evaluation/chatbot_eval_CO2003.json`) refers to these files and to their PDF page numbers.
