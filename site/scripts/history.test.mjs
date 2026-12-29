import test from "node:test";
import assert from "node:assert/strict";
import { fileHistory, newestFirst, recentByCourse } from "./history.mjs";

test("history uses Shanghai dates and the latest commit touching each exact path", () => {
  const log = [
    "",
    "172800",
    "\nsite/src/app.js",
    "",
    "57600",
    "\n货币/讲 义.pdf",
    "宏观/第 1 章.md",
    "",
    "3",
    "\n货币/讲 义.pdf",
    "新课/换\n行.zip",
    "",
  ].join("\0");
  const changes = fileHistory(log);
  assert.deepEqual(changes.get("货币/讲 义.pdf"), { timestamp: 57600, date: "1970-01-02" });
  assert.equal(changes.get("宏观/第 1 章.md").date, "1970-01-02");
  assert.equal(changes.get("新课/换\n行.zip").date, "1970-01-01");
  assert.equal(fileHistory("").size, 0);
});

test("the homepage gives new courses space even after a batch upload", () => {
  const input = [
    ["旧/题库.pdf", 1],
    ["新/作业/题.tex", 3],
    ["新/讲义.pdf", 3],
    ["新/第一章.md", 2],
    ["其他/文件.zip", 2],
    ["本地/草稿.md", null],
  ];
  const rows = input
    .map(([path, timestamp]) => ({
      path,
      update: timestamp && { timestamp },
      course: { id: path.split("/")[0] },
    }))
    .sort(newestFirst);
  assert.deepEqual(
    recentByCourse(rows, 2).map((r) => r.path),
    ["新/讲义.pdf", "其他/文件.zip"],
  );
  assert.equal(recentByCourse(rows, 8).length, 3);
});
