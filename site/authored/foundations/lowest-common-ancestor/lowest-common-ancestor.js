// Binary search tree: walk down while both targets sit on the same side. The first node where they split is the answer.
export const lcaBst = (root, p, q) => {
  let node = root;
  while (node) {
    if (p.val < node.val && q.val < node.val) node = node.left;
    else if (p.val > node.val && q.val > node.val) node = node.right;
    else return node; // split here, or the node is p or q
  }
  return null;
};

// Plain binary tree: a node answers when both children report a hit, or when it is p or q.
export const lcaBinaryTree = (root, p, q) => {
  if (!root || root === p || root === q) return root;
  const left = lcaBinaryTree(root.left, p, q);
  const right = lcaBinaryTree(root.right, p, q);
  return left && right ? root : left || right;
};
