# data-structures/linked-list | before Pseudocode for Basic Operations
```mermaid Prepending is one pointer change: the new node points at the old head, and head moves to it
flowchart LR
  H[head] --> N[new]
  N --> A[1]
  A --> B[2]
  B --> C[3]
  C --> X[null]
  class N focus
```

# data-structures/linked-list | before Pseudocode for Basic Operations
How a linked list compares with an array on the operations that matter most:

| Operation | Array | Linked list |
| --- | --- | --- |
| Read item number i | O(1), direct address | O(n), walk from the head |
| Insert at the front | O(n), every item shifts | O(1), one pointer change |
| Search for a value | O(n) | O(n) |
| Memory layout | One contiguous block | Nodes can sit anywhere |

# data-structures/linked-list | before Pseudocode for Basic Operations
The O(1) insertion in the Complexity table holds when you add at the front (`prepend`) or at the end (`append`, because the list remembers its tail). Inserting at position i means walking i nodes first, so it is O(n). Removing the last node is also O(n) in this singly linked list: the tail has no link back, so you must walk from the head to find the node before it. Removing the head is O(1).

Two terms from the paragraph above. Cache locality: a CPU is fastest when it reads memory cells that sit next to each other. An array's items are neighbours, but list nodes can be scattered, so walking a list is slower in practice than O(n) suggests. In the pseudocode below, `ø` means null (no node), `yield` means hand back this value and carry on, and Pre and Post state what must be true before and after.

# data-structures/linked-list | before Code
Removing a node in the middle means stopping on the node before it and linking past it. The pseudocode treats the head and the tail as special cases. Here is `Remove(head, 3)` from the pseudocode on the list `1, 2, 3, 4`.

```mermaid Removing node 3: node 2 is pointed at node 4, so node 3 drops out of the list
flowchart LR
  H[head] --> A[1]
  A --> B[2]
  B --> C[3]
  C --> D[4]
  D --> X[null]
  B -.->|new link| D
  class C bad
```

| Step | n is | List | What happens |
| --- | --- | --- | --- |
| Start | head | `1, 2, 3, 4` | Head value is 1, not 3, so walk on |
| Check n.next | node 1 | `1, 2, 3, 4` | n.next is 2, not 3, so move n forward |
| Check n.next | node 2 | `1, 2, 3, 4` | n.next is 3, the value to remove, so stop |
| n.next = n.next.next | node 2 | `1, 2, 4` | Node 3 is no longer reachable |

The pseudocode removes the first match only. The `delete` method in the code below keeps walking and removes every node with that value.

The Traverse in Reverse pseudocode is O(n squared): for each node it walks again from the head to find the node before it. The Reversed Linked List Traversal topic later in this chapter does it in O(n) with recursion.

# data-structures/doubly-linked-list | before Pseudocode for Basic Operations
In the first paragraph, a sentinel node is a dummy node that holds no value and sits at an end so the code never has to check for an empty end. The code on this page does not use one: the first node's previous and the last node's next are simply null. You can ignore circular lists for now.

# data-structures/doubly-linked-list | before Code
Removing a middle node means fixing two links, one in each direction. Once you hold the node to remove, fixing the two neighbouring links is O(1), because the node knows its previous neighbour. Finding that node by value still means walking from the head, which is why the Remove below, and the Deletion column above, are O(n).

```mermaid Removing node 2: node 1 next skips to node 3, and node 3 prev points back to node 1
flowchart LR
  A[node 1] -->|next| B[node 2]
  B -->|prev| A
  B -->|next| C[node 3]
  C -->|prev| B
  A -.->|new next| C
  C -.->|new prev| A
  class B bad
```

|  | Singly linked list | Doubly linked list |
| --- | --- | --- |
| Links per node | 1 (next) | 2 (next and previous) |
| Walk backward | Not possible without extra work | Follow previous, O(n) for the whole list |
| Remove a node you already hold | Needs the node before it, so a walk from the head | Fix the two neighbours directly |
| Memory per node | Value and one pointer | Value and two pointers |

# algorithms/linked-list/traversal | before Reference
A trace of `traversal` on the list from the example. The loop runs while the current node exists, so the callback fires once per node and the list is visited exactly once. Extra space is O(1): the loop keeps one variable, `currentNode`, however long the list is.

| Step | currentNode value | Action | Next currentNode |
| --- | --- | --- | --- |
| 1 | `12` | Call callback(12) | `99` |
| 2 | `99` | Call callback(99) | `37` |
| 3 | `37` | Call callback(37) | `null` |
| 4 | `null` | Loop ends | - |

# algorithms/linked-list/reverse-traversal | before Reference
The recursion first walks to the end of the list, and only then does each call run its callback on the way back. That is why the last node is printed first. The call stack holds one call per node, so extra space is O(n). For a list of hundreds of thousands of nodes this can overflow the call stack. Then you would collect the values into an array in one forward pass and read it backward, which also costs O(n) space but no deep recursion.

This reads the list in reverse and leaves it unchanged. Reversing the list itself, by rewiring each `next`, is a different technique, shown in the In-Place Reversal pattern and in the `reverse()` method of Linked List.

```mermaid Reverse traversal: calls go down to null, callbacks run on the way back as 37, 99, 12
sequenceDiagram
  participant A as visit node 12
  participant B as visit node 99
  participant C as visit node 37
  participant D as visit null
  A->>B: recurse on next
  B->>C: recurse on next
  C->>D: recurse on next
  D-->>C: null, return
  Note over C: callback 37
  C-->>B: return
  Note over B: callback 99
  B-->>A: return
  Note over A: callback 12
```

# data-structures/stack | after Code
Push, pop and peek each touch only the top of the stack, so each takes O(1) time. Stacks show up wherever the last thing started must be finished first: the undo button, the browser call stack when functions call functions, and matching brackets (the next lesson).

# data-structures/stack | before Code
A run of push, pop and peek on an empty stack. The last item pushed is always the first to come off, and popping an empty stack returns `null` in the code below.

| Operation | Returns | Stack after, bottom to top (top is right) |
| --- | --- | --- |
| push(1) | - | `1` |
| push(2) | - | `1 2` |
| push(3) | - | `1 2 3` |
| pop() | 3 | `1 2` |
| peek() | 2 | `1 2` |
| push(4) | - | `1 2 4` |
| pop() | 4 | `1 2` |
| pop() | 2 | `1` |
| pop() | 1 | empty |
| pop() | null (empty) | empty |

# algorithms/stack/valid-parentheses | top
Three rules make a string valid: (1) each opening bracket is closed by the same type, (2) brackets close in the right order, so the most recently opened one closes first, (3) every closing bracket has an opening one. Rule 2 is the hint to use a stack.

# algorithms/stack/valid-parentheses | before Code
A clearer brute force than the one described above: repeatedly scan the string and delete any adjacent pair `()`, `[]` or `{}`. Stop when nothing can be deleted. The string is valid only if it is now empty. Each scan is O(n) and there can be up to n/2 scans, so this is O(n^2).

# algorithms/stack/valid-parentheses | before Code
The code pushes the closing partner of every opening bracket, so a closing bracket only has to equal the top of the stack. Two traces: a valid string and the failing nested case.

String `{[()]}`:

| Character | What happens | Stack after (top on the right) |
| --- | --- | --- |
| `{` | Opening, push its closing partner | `}` |
| `[` | Opening, push its closing partner | `} ]` |
| `(` | Opening, push its closing partner | `} ] )` |
| `)` | Popped `)`, matches | `} ]` |
| `]` | Popped `]`, matches | `}` |
| `}` | Popped `}`, matches | empty |
| end | Nothing left over | Return true |

String `([)]`:

| Character | What happens | Stack after (top on the right) |
| --- | --- | --- |
| `(` | Opening, push its closing partner | `)` |
| `[` | Opening, push its closing partner | `) ]` |
| `)` | Popped `]`, which does not match | Return false |

Two edge cases in the code: a closing bracket with an empty stack (for example `)`) is invalid straight away because there is nothing to match, and this version returns false for an empty string, since the problem guarantees at least one character.

# data-structures/queue | after Code
Enqueue adds at the tail and dequeue removes from the head. The linked list remembers both ends, so neither one walks the list, and both are O(1).

# data-structures/queue | before Code
A run of enqueue, dequeue and peek. Items leave in the order they arrived: A, B, C, D. Compare with the stack trace, where the order is reversed.

| Operation | Returns | Queue after, front to back (front is left) |
| --- | --- | --- |
| enqueue(A) | - | `A` |
| enqueue(B) | - | `A B` |
| enqueue(C) | - | `A B C` |
| dequeue() | A | `B C` |
| peek() | B | `B C` |
| enqueue(D) | - | `B C D` |
| dequeue() | B | `C D` |
| dequeue() | C | `D` |
| dequeue() | D | empty |
| dequeue() | null (empty) | empty |

# data-structures/deque | after Use Cases
Two of the use cases above are only loose fits. For undo and redo, undo takes the newest action from the back, but redo should bring back the action undone most recently, and the front holds the oldest one. Redo is normally a separate stack that receives each undone action. A deque helps with undo when the history is capped at, say, 50 actions: add new actions at the back and drop the oldest from the front when it is full. Browser history works the same way. Real back and forward buttons use two stacks, and a deque only fits the detail of keeping the last N pages by dropping the oldest from the front.

The sliding window maximum from the use cases, traced on `[5, 3, 4, 1, 2, 6]` with a window of 3. The deque holds the positions (indices) of items, ordered so that their values decrease; the table shows the values at those positions. Position i leaves the window when it is less than the current index minus 2 (window size 3). Each new item first lets the front leave if it fell out of the window, then removes smaller items from the back, so the front is always the window maximum. At i = 3 and i = 5 a front item leaves the window.

| i | New item | Left the window (front) | Deque after, front to back | Window max |
| --- | --- | --- | --- | --- |
| 0 | 5 | - | `5` | - |
| 1 | 3 | - | `5 3` | - |
| 2 | 4 | - | `5 4` | 5 |
| 3 | 1 | 5 | `4 1` | 4 |
| 4 | 2 | - | `4 2` | 4 |
| 5 | 6 | 4 | `6` | 6 |

# data-structures/linked-list | learn
```quiz
Why is prepending O(1) on a singly linked list but O(n) on an array? | The head is one pointer change, while an array moves every item ; The list keeps free space at the front ; The array has to be sorted before the insert ; The list stores its nodes in reverse order | 0 | A new node points at the old head and the head moves, while an array has to shift every later slot.
Why is removing the last node O(n) in this list? | The tail pointer has to be cleared twice ; The node before it can only be found by walking ; The list must be copied to a new block ; The value comparison scans the whole node | 1 | The tail has no link back, so the walk starts at the head to reach the node before it.
What does cache locality mean for a linked list? | Nodes near the head stay in the cache ; The list keeps a cache of recent lookups ; Scattered nodes walk slower than the count suggests ; The engine caches the last node visited | 2 | An array's items are neighbours in memory, while list nodes can sit anywhere, so walking costs more in practice.
```
```interview
How does a singly linked list store order, and what does that cost you? | Each node holds a value and a pointer to the next node, and the list holds the head. Order comes from the pointers, not from memory positions. Inserting at the head is one pointer change, so it is O(1). Finding the i th node means walking i links, so access is O(n).
Why use a linked list when an array reads faster? | Because insert and remove at the ends are O(1) once you hold the position, with no shifting. That matters for queues, stacks and cache structures that move nodes often. An array still wins for random access and for iteration, because the items are contiguous and the CPU prefetches them. I pick a list only when the pointer work pays for the lost locality.
A delete on your list is slow and sometimes skips nodes. What do you check? | I check where the pointer stops. Removing a node means stopping on the node before it, then linking past the target. If the loop advances before the check, the next node can be skipped. I also check the head and tail cases, since the tail cannot be found from behind in a singly linked list.
```
```resources
video | Linked Lists Introduction | https://www.youtube.com/watch?v=-Yn5DU0_-lw | WilliamFiset | Explains nodes, pointers and common operations
article | Linked List Data Structure | https://www.programiz.com/dsa/linked-list | Programiz | Representation, operations and code in several languages
tool | VisuAlgo: Linked List, Stack, Queue, Deque | https://visualgo.net/en/list | VisuAlgo | Animated insert and remove on linked lists
```

# data-structures/doubly-linked-list | learn
```quiz
What does the extra previous link buy you? | Faster search from the head ; Less memory per node ; Removing a held node without a walk ; Automatic sorting of the nodes | 2 | Each node knows its previous neighbour, so both links around a removal can be fixed directly.
What is the cost of removing a node given only its reference? | O(n) because the head must be walked ; O(log n) because the list is halved ; O(n squared) because both links are fixed ; O(1) because both neighbours are known | 3 | No search is needed, and fixing two pointers is constant work.
A sentinel node is which of these? | A dummy node at an end that removes empty end checks ; A node that stores the list length ; A node shared by both ends of the list ; A marker that the list is sorted | 0 | It holds no value and exists so the code never has to test for an empty end.
```
```interview
How does a doubly linked list differ from a singly linked one, and what does the extra link buy? | Each node also points to the previous node. That means I can walk backward, and I can remove a node I already hold by fixing its two neighbours. A singly linked list has to walk from the head to find the node before the target. The cost is one more pointer per node and more links to keep correct.
Why pay for two pointers per node? | The extra pointer turns a middle removal from O(n) into O(1) once the node is in hand. It also lets me walk backward, which a singly linked list cannot do. Structures that move nodes constantly, like an LRU cache, need both. For a plain forward scan the second pointer is wasted memory.
Removing the head of your doubly linked list leaves a broken previous pointer. What do you check? | I check that the new head has its previous set to null. I also check the case where the removed node was the only node, because then the tail must be cleared too. Then I check removal of the tail, which must clear the next pointer of the new tail. These three cases cover every broken link I have seen in this code.
```
```resources
video | Data structures: Introduction to Doubly Linked List | https://www.youtube.com/watch?v=JdQeNxWCguQ | mycodeschool | Short introduction to prev and next pointers
article | Doubly Linked List | https://www.programiz.com/dsa/doubly-linked-list | Programiz | Structure, insert and delete with code
tool | VisuAlgo: Linked List, Stack, Queue, Deque | https://visualgo.net/en/list | VisuAlgo | Includes a doubly linked list mode
```

# algorithms/linked-list/traversal | learn
```quiz
What ends the traversal loop? | An index compared with the list length ; The current node becoming null ; A counter reaching the tail value ; The callback returning false | 1 | The loop walks links until there is no next node, so the current node is null.
What extra space does the iterative traversal use? | O(1), one variable holding the current node ; O(n), one slot per node visited ; O(log n), for the halving steps ; O(n), for the list of visited values | 0 | Only one variable is kept however long the list is.
Visiting every node exactly once gives which time cost? | O(log n) time ; O(n squared) time ; O(n) time ; O(1) time | 2 | The walk touches each node once no matter how long the list is.
```
```interview
How does an iterative traversal walk a singly linked list, and what does it cost? | I keep one variable for the current node and start it at the head. The loop runs while that node exists, calls the callback on its value, then moves to its next pointer. Each node is visited once, so the time is O(n). The extra space is O(1), because only that one variable is kept.
Why is reading the i th node expensive on a list but not on an array? | An array computes the address of a slot with one multiplication. A list has no address for position i, because the nodes can sit anywhere. I have to follow i links from the head. That makes it O(n), and it is slower in practice because the nodes are not next to each other.
Your traversal crashes on an empty list. What do you check? | I check that the current node starts at the head and that the loop condition tests the node, not its value. An empty list has a null head, so the loop must not run at all. I also check that no code reads a value before that check. A null test first covers the empty and the single node cases.
```
```resources
video | Linked Lists Introduction | https://www.youtube.com/watch?v=-Yn5DU0_-lw | WilliamFiset | Explains nodes and how to walk a list from the head
article | Linked list cheatsheet for coding interviews | https://www.techinterviewhandbook.org/algorithms/linked-list/ | Tech Interview Handbook | Traversal patterns such as two pointers on lists
article | Linked List Operations | https://www.programiz.com/dsa/linked-list-operations | Programiz | Traversal, insert and delete with code
```

# algorithms/linked-list/reverse-traversal | learn
```quiz
How does the recursive version print in reverse while walking forward? | It walks to the end first and runs the callback on the way back ; It stores values in an array and reverses it ; It swaps each pair of neighbouring nodes ; It rewires every next pointer before printing | 0 | Each call runs its callback after the call it made returns, so the last node runs first.
What is the space cost of the recursive reverse traversal? | O(1) ; O(log n) ; O(n) for the call stack ; O(n squared) for the rewiring | 2 | The recursion holds one frame per node, so it grows with the list length.
Why choose an array and a backward read instead of recursion? | It uses less memory than recursion ; It avoids deep recursion on very long lists ; It reverses the list in place ; It runs in O(log n) time | 1 | The array version costs O(n) space too, but it uses the heap instead of the call stack.
```
```interview
How does recursive reverse traversal work, and what does it cost? | The function calls itself on the next node before doing any work. When the call reaches null, the recursion unwinds and each call runs its callback on its own value. The last node therefore runs first. Time is O(n) because every node is visited once, and space is O(n) for the call stack.
Why not just reverse the list's links to read it backwards? | Reversing changes the structure, and every reader of the list now sees a different order. I only want an order, not a new list. Reverse traversal leaves the links untouched and hands values to a callback. If I do need the list reversed, I do it as a separate deliberate step.
Your reverse traversal crashes on a list of 500,000 nodes. What do you do? | I treat it as a stack overflow, since the recursion goes as deep as the list is long. I collect the values into an array in one forward pass and read it backward. That costs O(n) space as well, but it uses the heap instead of the call stack. An explicit stack with a loop is the other option.
```
```resources
video | Print elements of a linked list in forward and reverse order using recursion | https://www.youtube.com/watch?v=K7J3nCeRC80 | mycodeschool | Recursion prints the list in reverse without reversing it
article | Print reverse of a Linked List without actually reversing | https://www.geeksforgeeks.org/print-reverse-of-a-linked-list-without-actually-reversing/ | GeeksforGeeks | Recursive and stack based approaches with code
```

# data-structures/stack | learn
```quiz
Items 1, 2, 3 are pushed in that order, then one pop runs. Which item comes off? | 3 ; 1 ; 2 ; It depends on the value | 0 | Only the top is reachable, so the newest item comes off first.
What do push, pop and peek cost on a stack? | O(1) each, they touch only the top ; O(n) each, the stack is searched ; O(log n) each, the middle is found ; O(n) for push and O(1) for pop | 0 | Nothing below the top moves, so each operation is a fixed amount of work.
Why does a stack model the function call stack? | Calls are processed in the order they arrive ; The most recent call must finish before the earlier ones ; Each call is stored in a sorted index ; Calls are grouped by their file | 1 | The call that started last returns first, which is the last in, first out order.
```
```interview
What are the operations of a stack, and what do they cost? | A stack has push, pop and usually peek, and all of them act on the top only. Push adds to the top, pop removes the top, and peek reads it without removing. Because nothing else moves, each is O(1). The order is last in, first out.
Why choose a stack over a queue for a parser? | A parser meets nested structures, and the most recent opening must be closed first. That is exactly the stack order. A queue would hand back the oldest item, which is the wrong end for nesting. I also use a stack to keep the partially built state while I descend.
A stack built on an array with shift and unshift is slow under load. Why, and what do you change? | Both shift and unshift move every remaining item, so each is O(n). A loop over n items becomes O(n squared). A stack only needs one end, so push and pop on the array are O(1) and move nothing. I keep the top at the end and never touch index zero.
```
```resources
video | Stack Introduction | https://www.youtube.com/watch?v=L3ud3rXpIxA | WilliamFiset | Explains push, pop and typical uses
article | Stack Data Structure | https://www.programiz.com/dsa/stack | Programiz | LIFO operations with code
tool | Stack (array implementation) visualization | https://www.cs.usfca.edu/~galles/visualization/StackArray.html | David Galles | Interactive push and pop on an array backed stack
```

# algorithms/stack/valid-parentheses | learn
```quiz
Why does a stack fit the bracket matching problem? | The string has to be sorted before checking ; The most recently opened bracket must close first ; Each bracket type appears a fixed number of times ; Open and close counts are enough to decide | 1 | The bracket opened last must be closed first, which is the stack order.
The code pushes the closing partner of each opening bracket. What must a closing character match? | The bottom of the stack ; Any open bracket still on the stack ; The number of brackets seen so far ; The top of the stack | 3 | Pushing partners means the top should already be the closing bracket just read.
The string ([)] must fail. What does the stack check catch? | The popped top bracket does not equal the one just read ; The stack is empty when the closing bracket arrives ; The string ends with a leftover bracket ; The opening count does not match | 0 | The top at that point is the partner of the square bracket, which differs from the round closing bracket.
```
```interview
How does the stack solution to valid parentheses work, and what does it cost? | I walk the string once. For an opening bracket I push its matching closing bracket. For a closing bracket I pop the top and compare, and if the stack is empty or the top differs the string is invalid. At the end the stack must be empty, and the whole pass is O(n) time and O(n) space.
Why is the stack version better than deleting matching pairs repeatedly? | Deleting pairs means a full scan per round, and there can be about n over two rounds. That is O(n squared). The stack makes one pass and remembers exactly which bracket must close next. It also stops at the first mismatch instead of rescanning the string.
Your checker accepts a lone closing bracket. What did you miss? | I check what happens when the stack is empty and a closing bracket arrives. There is nothing to pop, and popping an empty stack must be a failure, not a no-op. I also check the final empty test, which catches unclosed openers. Both guards are separate from the comparison loop.
```
```resources
video | Valid Parentheses - Stack - Leetcode 20 - Python | https://www.youtube.com/watch?v=WTzjTskDFMg | NeetCode | Stack solution to matching brackets
article | Valid Parentheses in an Expression | https://www.geeksforgeeks.org/check-for-balanced-parentheses-in-an-expression/ | GeeksforGeeks | Stack based balanced bracket check with code
article | Stack cheatsheet for coding interviews | https://www.techinterviewhandbook.org/algorithms/stack/ | Tech Interview Handbook | Stack techniques and corner cases
```

# data-structures/queue | learn
```quiz
Items 1, 2, 3 are enqueued in that order, then one dequeue runs. Which item comes off? | 1 ; 3 ; 2 ; The largest | 0 | Items leave in the order they arrived, so the first one in is the first one out.
Why are enqueue and dequeue O(1) in this implementation? | The queue stores a sorted index ; The queue copies items only when full ; The list keeps head and tail, so neither end is walked ; The queue limits its size to a constant | 2 | Both ends are known, so adding at the tail and removing the head are pointer changes.
A queue built on an array with shift is used to process n items. What is the total cost? | O(n squared) ; O(1) ; O(n) ; O(log n) | 0 | Each shift moves every later item, so n dequeues do n times n work.
```
```interview
How does a FIFO queue work, and what do its operations cost? | Items join at the back and leave from the front, so the order of arrival is kept. Enqueue adds at the tail, dequeue removes the head, and peek reads the head. With a linked list that remembers both ends, neither operation walks the list, so both are O(1). Space is O(n) for the items.
Why build a queue on a linked list rather than an array? | An array has to move every item when one leaves the front. The list removes the head with one pointer change. That keeps dequeue O(1) however long the queue is. A circular buffer on an array is the other good option, but it needs resizing logic when it fills.
A worker queue drains slowly as it grows. What do you check? | I check how the queue is implemented before anything else. A queue on an array with shift costs O(n) per removal, so a long queue is quadratic. An index that advances, or a linked list with a tail pointer, fixes it. Then I check the consumer count against the producer rate.
```
```resources
video | Queue Introduction | https://www.youtube.com/watch?v=KxzhEQ-zpDc | WilliamFiset | Explains enqueue, dequeue and uses
article | Queue Data Structure | https://www.programiz.com/dsa/queue | Programiz | FIFO operations with code
tool | Queue (array implementation) visualization | https://www.cs.usfca.edu/~galles/visualization/QueueArray.html | David Galles | Interactive enqueue and dequeue
```

# data-structures/deque | learn
```quiz
What does a deque add over a stack or a queue? | Sorted removal from the middle ; Fixed capacity with no resizing ; Faster lookup of any element by index ; Constant time insert and remove at both ends | 3 | The name means double ended, and both ends support add and remove in O(1).
What backs the deque in this project, and why? | A doubly linked list, so both ends are O(1) ; An array, so indexes are O(1) ; A hash map, so keys are O(1) ; A stack, so the top is O(1) | 0 | The two links per node make front and back changes pointer operations with no shifting.
Sliding window maximum keeps a deque of positions. How are those values ordered? | Insertion order, oldest first ; Sorted by index only ; Decreasing from front to back ; Increasing from front to back | 2 | Smaller values are dropped from the back, so the front always holds the window maximum.
```
```interview
How does a deque give O(1) at both ends? | A deque is backed here by a doubly linked list, so each node knows its two neighbours. Adding or removing at the front or the back changes a couple of pointers and nothing else. The count is kept in a field, so size is O(1) too. No items shift, which is why an array implementation would need a circular buffer to match it.
Why use a deque for sliding window maximum instead of a heap? | A heap gives the maximum but it cannot drop a value that left the window cheaply. The deque holds positions in decreasing value order, so the front is always the current maximum. Each index enters and leaves at most once, so the whole pass is O(n). A heap would cost a log factor per step and leave stale entries to skip.
Your back and forward buttons do not round trip with one deque. Why? | One deque cannot hold both directions of history at once. Undo takes the newest action from the back, but redo should bring back the action undone most recently, and the front holds the oldest one. Real back and forward use two stacks, one for each direction. A deque fits the capped history case, where the oldest page is dropped from the front.
```
```resources
video | Deque (Double-Ended Queue) | https://www.youtube.com/watch?v=mADBD0-QC-E | JomaClass | Short overview of adding and removing at both ends
article | Deque Data Structure | https://www.programiz.com/dsa/deque | Programiz | Operations at both ends with code
tool | VisuAlgo: Linked List, Stack, Queue, Deque | https://visualgo.net/en/list | VisuAlgo | Includes a deque mode
```

# foundations/monotonic-queue | learn
```quiz
Why is a smaller value removed from the back of the deque? | It is older than the front index ; A larger newer value stays longer ; The window never grows again ; The values are already sorted | 1 | The new value dominates it in size and in how long it remains in the window.
What is the total time for the deque approach over n values? | O(n log k) ; O(nk) ; O(k squared) ; O(n) | 3 | Each index is pushed once and removed at most once.
The front index equals i - k while reading index i. What do you do? | Keep it until the deque is longer than k ; Move it to the back of the deque ; Pop it, it is outside the window ; Clear the whole deque | 2 | The window now starts at i - k + 1, so that index has just expired.
```
```interview
How does a monotonic deque find every sliding window maximum in linear time? | I keep indexes in a deque whose values decrease from front to back, so the front is always the maximum of the current window. When a new value arrives I pop from the back while the back value is smaller or equal, because a newer larger value will outlive it. I push the new index, then drop the front if it has left the window. Each index is pushed once and popped once, so the whole pass is linear.
When is a heap or a sparse table a better choice than the deque? | A heap fits when the window size changes or I need more than one order statistic. It costs O(n log k), which is fine when k is small or the array is short. I stay with the deque when the window slides by one and I only need the maximum or minimum. A sparse table beats both for arbitrary static range maximum queries, since it answers each in O(1) after an O(n log n) build.
One window near the end returns the wrong maximum. What do you check? | I would print the deque's indexes and values at that step and compare them with the window. The usual cause is an expiry test based on the deque length instead of the front index, so an old value survives. I would also check that back pops happen before the push and before the output is read. A case with equal values catches the other variant, since an equal value at the back has to go too.
```
```resources
video | Sliding Window Maximum - Monotonic Queue - Leetcode 239 | https://www.youtube.com/watch?v=DfljaUwZsOk | NeetCode | Builds the monotonic deque for sliding window maximum
article | Minimum Stack / Minimum Queue | https://cp-algorithms.com/data_structures/stack_queue_modification.html | cp-algorithms | Queue that returns its minimum in constant time, the same idea as a monotonic queue
article | Sliding Window Maximum (Maximum of all subarrays of size k) | https://www.geeksforgeeks.org/dsa/sliding-window-maximum-maximum-of-all-subarrays-of-size-k/ | GeeksforGeeks | Deque-based solution with code
```
