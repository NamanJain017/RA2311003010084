// Higher number = higher priority
const TYPE_PRIORITY = {
  Placement: 3,
  Result: 2,
  Event: 1
};

function pickValue(source, keys, fallback = undefined) {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) {
      return source[key];
    }
  }

  return fallback;
}

function normalizeType(rawType) {
  const value = String(rawType ?? "Event").trim().toLowerCase();

  if (value === "placement") return "Placement";
  if (value === "result") return "Result";
  if (value === "event") return "Event";

  return "Event";
}

// normalize + safe getters
function normalize(n) {
  const id = pickValue(n, ["id", "ID", "Id"]);
  const type = normalizeType(pickValue(n, ["type", "Type"]));
  const message = pickValue(n, ["message", "Message"], "");
  const rawCreatedAt = pickValue(n, ["createdAt", "CreatedAt", "timestamp", "Timestamp"], Date.now());
  const rawIsRead = pickValue(n, ["isRead", "IsRead", "read", "Read"], false);
  const createdAt = new Date(rawCreatedAt);

  return {
    id,
    type,
    message,
    isRead: Boolean(rawIsRead),
    createdAt: Number.isNaN(createdAt.getTime()) ? new Date(0) : createdAt
  };
}

// comparator: best first, then newer first
function compare(a, b) {
  const pDiff = (TYPE_PRIORITY[b.type] || 0) - (TYPE_PRIORITY[a.type] || 0);
  if (pDiff !== 0) return pDiff;
  return b.createdAt - a.createdAt;
}

// heap comparator: worse first, then older first
function isWorse(a, b) {
  const pDiff = (TYPE_PRIORITY[a.type] || 0) - (TYPE_PRIORITY[b.type] || 0);
  if (pDiff !== 0) return pDiff < 0;
  return a.createdAt < b.createdAt;
}

function isBetter(a, b) {
  return compare(a, b) < 0;
}

// efficient top-N using partial selection (min-heap pattern)
class MinHeap {
  constructor() { this.h = []; }
  size() { return this.h.length; }
  peek() { return this.h[0]; }
  push(x) {
    this.h.push(x);
    this._up(this.h.length - 1);
  }
  pop() {
    if (!this.h.length) return null;
    const top = this.h[0];
    const last = this.h.pop();
    if (this.h.length) {
      this.h[0] = last;
      this._down(0);
    }
    return top;
  }
  _up(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!isWorse(this.h[i], this.h[p])) break;
      [this.h[p], this.h[i]] = [this.h[i], this.h[p]];
      i = p;
    }
  }
  _down(i) {
    const n = this.h.length;
    while (true) {
      let l = i * 2 + 1, r = i * 2 + 2, s = i;
      if (l < n && isWorse(this.h[l], this.h[s])) s = l;
      if (r < n && isWorse(this.h[r], this.h[s])) s = r;
      if (s === i) break;
      [this.h[i], this.h[s]] = [this.h[s], this.h[i]];
      i = s;
    }
  }
}

function topN(notifications, N) {
  const heap = new MinHeap();

  for (const raw of notifications) {
    const n = normalize(raw);
    if (n.isRead) continue; // only unread

    if (heap.size() < N) {
      heap.push(n);
    } else if (isBetter(n, heap.peek())) {
      heap.pop();
      heap.push(n);
    } else {
      continue;
    }
  }

  // extract sorted (best first)
  const out = [];
  while (heap.size()) out.push(heap.pop());
  return out.sort(compare);
}

module.exports = { topN };