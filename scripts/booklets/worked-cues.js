() => {
  // Check actual printed ink, including maths rules and diagrams. Refuse a
  // crowded export so a missing label cannot go unnoticed in a new edition.
  const boxes = [...document.querySelectorAll("[data-worked-cue]")];
  if (!boxes.length) return [];
  const ink = [];
  const text = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (text.nextNode()) {
    const node = text.currentNode;
    if (!node.data.trim() || node.parentElement.closest("script,style,.katex-mathml")) continue;
    range.selectNodeContents(node);
    ink.push(...range.getClientRects());
  }
  for (const item of document.querySelectorAll("img,svg,canvas,.katex,table,hr"))
    ink.push(...item.getClientRects());
  const missing = [];
  for (const box of boxes) {
    const label = document.createElement("span");
    label.className = "part-cue";
    label.style.whiteSpace = "nowrap";
    label.textContent = box.dataset.workedCue;
    box.append(label);
    const frame = box.getBoundingClientRect();
    const free = r => r.left >= frame.left + 2 && r.top >= frame.top + 2 &&
      r.right <= frame.right - 2 && r.bottom <= frame.bottom - 2 &&
      !ink.some(i => i.width && i.height && r.left < i.right + 3 && r.right > i.left - 3 &&
        r.top < i.bottom + 3 && r.bottom > i.top - 3);
    let placed = false;
    for (const y of [5, box.clientHeight - label.offsetHeight - 5]) {
      for (const x of [8, box.clientWidth - label.offsetWidth - 8]) {
        label.style.left = x + "px";
        label.style.top = y + "px";
        const r = label.getBoundingClientRect();
        if (free(r)) {
          ink.push(r);
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) {
      label.remove();
      missing.push(box.dataset.workedCue);
    }
  }
  return missing;
}
