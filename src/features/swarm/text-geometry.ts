type TextPoint = { x: number; top: number; bottom: number };

export function measureText(element: HTMLElement, bounds: DOMRect) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let length = 0;
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (!text.data.trim()) continue;
    nodes.push(text);
    length += text.length;
  }

  // Read a bounded number of glyph positions only when the element's layout changes.
  const stride = Math.max(1, Math.ceil(length / 180));
  const range = document.createRange();
  const points: TextPoint[] = [];
  for (const node of nodes) {
    for (let offset = 0; offset < node.length;) {
      const end = Math.min(node.length, offset + stride);
      range.setStart(node, offset);
      range.setEnd(node, end);
      const rect = range.getClientRects()[0];
      if (rect?.width && rect.height) {
        points.push({
          x: rect.right - bounds.left,
          top: rect.top - bounds.top,
          bottom: rect.bottom - bounds.top,
        });
      }
      offset = end;
    }
  }
  // Tight display type can have overlapping font boxes on adjacent lines.
  // End each wipe before the next line so it only reveals the active line.
  let nextLineTop = Infinity;
  for (let i = points.length - 1; i >= 0; i--) {
    const point = points[i];
    const next = points[i + 1];
    if (next && next.top - point.top > 3) nextLineTop = next.top;
    point.bottom = Math.min(point.bottom, nextLineTop - 3);
  }
  return points;
}

export function textPoint(
  points: TextPoint[],
  progress: number,
  bounds: DOMRect,
) {
  if (!points.length) return;
  const point =
    points[Math.min(points.length - 1, Math.floor(points.length * progress))];
  const top = Math.max(0, point.top - 2);
  const bottom = Math.min(bounds.height, point.bottom + 3);
  const x = Math.max(0, Math.min(bounds.width, point.x));
  return {
    x: bounds.left + x,
    y: bounds.top + (point.top + point.bottom) / 2,
    mask: `polygon(0 0, 100% 0, 100% ${top}px, ${x}px ${top}px, ${x}px ${bottom}px, 0 ${bottom}px)`,
  };
}
