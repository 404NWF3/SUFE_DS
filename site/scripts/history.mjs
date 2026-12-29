// --no-renames keeps this query blob-free even in the sparse Pages checkout.
// First-parent history dates a merged contribution when it reached main.
export const historyArgs = [
  "log",
  "--first-parent",
  "--no-renames",
  "--diff-filter=AMT",
  "--name-only",
  "-z",
  "--format=%x00%ct",
];

const date = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function fileHistory(log) {
  const changes = new Map();
  const fields = log.split("\0");
  let update;
  for (let i = 0; i < fields.length - 1; i++) {
    let file = fields[i];
    if (!file) {
      const timestamp = Number(fields[++i]);
      update = { timestamp, date: date.format(timestamp * 1000) };
      // The first filename follows the header on a new line, even with -z.
      fields[i + 1] = fields[i + 1]?.replace(/^\n/, "");
    } else if (!changes.has(file)) {
      changes.set(file, update);
    }
  }
  return changes;
}

const byName = new Intl.Collator("zh-CN", { numeric: true });
export function newestFirst(a, b) {
  return (
    (b.update?.timestamp || 0) - (a.update?.timestamp || 0) ||
    a.path.split("/").length - b.path.split("/").length ||
    byName.compare(a.path, b.path)
  );
}

// Show one recent item per course so one batch of uploads cannot fill the feed.
export function recentByCourse(sorted, limit) {
  const courses = new Set();
  const result = [];
  for (const item of sorted) {
    if (!item.update || courses.has(item.course.id)) continue;
    courses.add(item.course.id);
    result.push(item);
    if (result.length === limit) break;
  }
  return result;
}
