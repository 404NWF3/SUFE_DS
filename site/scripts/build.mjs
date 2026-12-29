import { historyArgs, fileHistory, newestFirst, recentByCourse } from "./history.mjs";
import {
  layout as renderLayout,
  repoUrl,
  external,
  icon,
  book,
  groupFor,
  courseHref,
  courseCard,
  fileBadge,
  searchForm,
} from "./ui.mjs";
import { execFileSync } from "node:child_process";
import { assistantPage } from "./assistant-page.mjs";
import { readFile, writeFile, mkdir, rm, copyFile, cp, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  repository,
  base,
  siteUrl,
  groups,
  nonCourseFolders,
  courseDefinitions,
  featuredPaths,
  featuredCourses,
} from "../src/config.mjs";
import {
  escapeHtml as e,
  resourceId,
  sizeLabel,
  normalizeSearch,
  textSummary,
  markdownTitle,
  createResolver,
  renderMarkdown,
} from "./content.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.dirname(site);
const dist = path.join(site, "dist");
const git = (args) =>
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  }).trim();
const ref = process.env.GITHUB_SHA || git(["rev-parse", "HEAD"]);
const updates = fileHistory(git(historyArgs));
const files = git(["ls-files", "-z"]).split("\0").filter(Boolean);
const allowed = new Set([
  "md",
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "zip",
  "7z",
  "rar",
  "mp3",
  "m4a",
  "wav",
  "mp4",
  "ipynb",
  "cpp",
  "c",
  "py",
  "r",
  "h",
  "txt",
  "tex",
  "typ",
  "csv",
  "tsv",
  "url",
  "accdb",
  "mdb",
  "lrc",
]);
const courses = courseDefinitions.map(([folder, id, group, description]) => ({
  folder,
  id,
  group,
  description,
  title: folder === "for fun" ? "课外探索" : folder,
  resources: [],
}));
const extras = {
  folder: "",
  id: "more-resources",
  group: "exam",
  title: "其他学习资料",
  description: "更多值得收藏的学习参考。",
  resources: [],
};
const byFolder = new Map(courses.map((c) => [c.folder, c]));
const courseReadmes = new Map();
const resources = [];
for (const file of files) {
  const segments = file.split("/");
  const folder = segments.length > 1 ? segments[0] : "";
  if (
    nonCourseFolders.has(folder) ||
    segments.some((segment) => segment.startsWith(".")) ||
    /(?:^|\/)~\$/.test(file)
  )
    continue;
  const format = path.posix.extname(file).slice(1).toLowerCase();
  if (!allowed.has(format) || (!folder && format === "md")) continue;
  let markdown;
  if (format === "md") {
    markdown = await readFile(path.join(root, file), "utf8");
    if (!markdown.trim()) continue;
  }
  let course = folder ? byFolder.get(folder) : extras;
  if (!course) {
    course = {
      folder,
      id: `course-${resourceId(folder)}`,
      group: "other",
      description: "",
      title: folder,
      resources: [],
    };
    byFolder.set(folder, course);
    courses.push(course);
  }
  if (segments.length === 2 && /^readme\.md$/i.test(segments[1])) {
    courseReadmes.set(course, { file, markdown });
    continue;
  }
  let size = null;
  try {
    size = (await stat(path.join(root, file))).size;
  } catch {
    /* Binary files need not be checked out in CI. */
  }
  const resource = {
    id: resourceId(file),
    path: file,
    course,
    format,
    size,
    update: updates.get(file),
    title: path.posix.parse(file).name,
    summary: "",
  };
  if (format === "md") {
    resource.markdown = markdown;
    resource.title = markdownTitle(markdown, file);
    resource.summary = textSummary(markdown).replace(resource.title, "").trim().slice(0, 115);
  } else if (format === "url") {
    const shortcut = await readFile(path.join(root, file), "utf8");
    const target = shortcut.match(/^URL=(https?:\/\/[^\r\n]+)/m)?.[1];
    if (target) resource.externalUrl = target;
  }
  resources.push(resource);
  course.resources.push(resource);
}
if (extras.resources.length) courses.push(extras);
for (const c of courses) {
  c.resources.sort(newestFirst);
  c.notes = c.resources.filter((r) => r.format === "md");
}
const ids = resources.map((r) => r.id);
if (new Set(ids).size !== ids.length) throw new Error("Resource ID collision");
const notes = resources.filter((r) => r.format === "md");
const downloads = resources.filter((r) => r.format !== "md" && !r.externalUrl);
const resolver = createResolver({
  files,
  resources,
  repo: repository,
  ref,
  base,
});
const href = (resource) =>
  resource.format === "md"
    ? `${base}notes/${resource.id}/`
    : resource.externalUrl || resolver.downloadUrl(resource.path);
const layout = (page) => renderLayout(page, ref);
const recent = [...resources].sort(newestFirst);
const dateTag = (r) =>
  r.update ? `<time datetime="${r.update.date}">${r.update.date.replaceAll("-", ".")}</time>` : "";
const courseGroups = groups.filter((g) => courses.some((c) => c.group === g.id));

function courseTabs(home = false) {
  const first = home ? ["featured", "推荐"] : ["all", "全部"];
  const options = [first, ...courseGroups.map((g) => [g.id, g.title, g.short])];
  return `<div class="filter-tabs category-tabs js-only" role="group" aria-label="学科分类">
    ${options.map(([id, label, short], i) => `<button data-group-filter="${id}" aria-pressed="${i === 0}" aria-label="${label}"><span>${label}</span><span>${short || label}</span></button>`).join("")}
  </div>`;
}
function sectionTitle(title, url, label) {
  return `<div class="section-heading"><h2>${title}</h2><a class="section-link" href="${url}">${label} ${icon("arrow")}</a></div>`;
}
function recentLink(r) {
  // For files named after a student number, point to the course's updated batch.
  if (/^\d{8,}/.test(r.title)) {
    const count = r.course.resources.filter(
      (item) => item.update?.timestamp === r.update.timestamp,
    ).length;
    return `<a class="recent-item" href="${courseHref(r.course)}">
      <span class="file-type">${icon("layers")}</span>
      <div><h3>${e(r.course.title)}</h3><p>更新了 ${count} 份资料</p></div>${dateTag(r)}
    </a>`;
  }
  return `<a class="recent-item" href="${e(href(r))}" ${r.format === "md" ? "" : external}>
    ${fileBadge(r)}<div><h3>${e(r.title)}</h3><p>${e(r.course.title)}</p></div>${dateTag(r)}
  </a>`;
}
function fileRow(r, index) {
  const readable = r.format === "md";
  const kind = readable ? "note" : r.externalUrl ? "link" : "file";
  const action = r.externalUrl ? "打开原站" : "下载";
  const directory = path.posix.dirname(r.path).split("/").slice(1).join(" / ");
  return `<article class="file-row" data-search="${e(normalizeSearch(`${r.title} ${r.path} ${r.summary} ${r.course.title}`))}"
      data-format="${r.format}" data-kind="${kind}" ${index >= 24 ? "hidden" : ""}>
    ${fileBadge(r)}
    <div class="file-info"><h3><a href="${e(href(r))}" ${readable ? "" : external}>${e(r.title)}</a></h3>
      <p><a href="${courseHref(r.course)}">${e(r.course.title)}</a>
      ${directory ? `<span class="file-path">${e(directory)}</span>` : ""}
      ${r.size !== null ? `<span class="file-size">${sizeLabel(r.size)}</span>` : ""}</p>
    </div>${dateTag(r)}
    <div class="file-actions">
      ${readable ? `<a class="read-link" href="${e(href(r))}">阅读</a>` : ""}
      <a class="download-link" href="${r.externalUrl ? e(r.externalUrl) : resolver.downloadUrl(r.path)}"
        ${readable ? `data-download-md="${resolver.rawUrl(r.path)}" data-filename="${e(path.posix.basename(r.path))}"` : ""}
        ${external} aria-label="${action} ${e(r.title)}">${icon(r.externalUrl ? "diagonal" : "download")}<span>${action}</span></a>
    </div>
  </article>`;
}
function library(items) {
  const formats = [...new Set(items.map((r) => r.format))].sort();
  const links = items.filter((r) => r.externalUrl).length;
  const notes = items.filter((r) => r.format === "md").length;
  const kinds = [
    ["all", "全部", items.length],
    ["note", "在线笔记", notes],
    ["file", "下载资料", items.length - links - notes],
    ["link", "外部链接", links],
  ].filter(([, , count]) => count);
  // With only one kind, two tabs would show the same set of materials.
  if (kinds.length === 2) kinds.pop();
  return `<section class="library" data-library aria-label="资料列表">
    <div class="library-toolbar">
      <div class="filter-tabs" role="group" aria-label="资料类型" ${kinds.length < 2 ? "hidden" : ""}>
        ${kinds
          .map(
            ([id, label, count]) =>
              `<button data-kind-filter="${id}" aria-pressed="${id === "all"}">${label} <span>${count}</span></button>`,
          )
          .join("")}
      </div>
      <label><span class="sr-only">文件格式</span>
        <select id="format-filter"><option value="all">所有格式</option>${formats.map((f) => `<option value="${f}">${f.toUpperCase()}</option>`).join("")}</select>
      </label>
    </div>
    <div class="results-meta"><span id="result-count" aria-live="polite">共 ${items.length} 份资料</span>
      <button class="clear-filters" data-clear hidden>清除筛选 ${icon("close")}</button>
      <span>按最近更新排序</span>
    </div>
    <div class="file-list">${items.map(fileRow).join("")}</div>
    <div class="empty-state" hidden>${icon("search")}<h3>没有匹配的资料</h3><p>试试更短的关键词，或清除当前筛选。</p></div>
    <div class="pagination"><span data-page-label>第 1 页</span><div><button data-prev>上一页</button><button data-next>下一页</button></div></div>
  </section>`;
}

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, "assets"), { recursive: true });
const writePage = async (pathname, html) => {
  const file = path.join(dist, pathname, "index.html");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
};
const pickedNotes = featuredPaths.map((p) => resources.find((r) => r.path === p)).filter(Boolean);
const topCourses = featuredCourses.map((id) => courses.find((c) => c.id === id)).filter(Boolean);
const homeCourses = [...new Set([...topCourses, ...courses])];
const home = `<div class="container">
  <section class="hero">
    <div class="hero-copy">
      <h1>上财学习资料库<span class="seal" aria-hidden="true">共享</span></h1>
      <p>上海财经大学数据科学与大数据技术专业学生共建</p>
      ${searchForm("搜索课程、笔记或文件名", true)}
      <div class="holdings">
        <a href="${base}courses/">${icon("layers")}<b>${courses.length}</b> 门课程</a>
        <a href="${base}resources/?kind=note">${icon("book")}<b>${notes.length}</b> 篇笔记</a>
        <a href="${base}resources/?kind=file">${icon("download")}<b>${downloads.length.toLocaleString("en-US")}</b> 份下载资料</a>
      </div>
    </div>
    <img class="campus" src="${base}assets/media/guoding.webp" alt="上财国定路校门与上海天际线插画" width="1152" height="576" fetchpriority="high">
  </section>
  <div class="browse">
    <section data-courses="featured" id="courses">
      ${sectionTitle("课程目录", base + "courses/", "全部课程")}
      ${courseTabs(true)}
      <div class="course-grid">${homeCourses.map((c) => courseCard(c, topCourses.includes(c))).join("")}</div>
    </section>
    <section class="recent">
      ${sectionTitle("最近更新", base + "resources/", "全部资料")}
      <div class="recent-list">${recentByCourse(recent, 5).map(recentLink).join("")}</div>
    </section>
  </div>
  ${
    pickedNotes.length
      ? `<section class="picks">
    ${sectionTitle("精选笔记", base + "resources/?kind=note", "全部笔记")}
    ${pickedNotes
      .map(
        (r) => `<a class="pick" href="${e(href(r))}">
      <span>${e(r.course.title)}</span><h3>${e(r.title)}</h3><small>约 ${Math.max(1, Math.round(r.markdown.length / 600))} 分钟阅读</small>${icon("arrow")}
    </a>`,
      )
      .join("")}
  </section>`
      : ""
  }
  <div class="study-links">
    <a href="${base}resources/?q=期末">期末复习</a>
    <a href="${base}courses/cet-4/">英语四级</a><a href="${base}courses/cet-6/">英语六级</a>
    <a href="${base}courses/math-competition/">数学竞赛</a>
    <a href="${base}ask/">学习问答 ${icon("arrow")}</a>
  </div>
</div>`;
await writePage("", layout({ title: "上财学习资料库", active: "home", body: home }));

await writePage(
  "courses",
  layout({
    title: "课程目录",
    active: "courses",
    pathname: "courses/",
    body: `<div class="container directory-page" data-courses="all">
    <div class="page-intro"><h1>课程目录</h1>
      <p>共 ${courses.length} 门课程与专题，可按学科浏览或搜索课程名。</p>
    </div>
    <div class="course-controls">${courseTabs()}
      <label class="course-search">${icon("search")}<span class="sr-only">查找课程</span>
        <input type="search" placeholder="查找课程" data-course-search>
      </label>
    </div>
    <div class="course-grid directory-grid">${courses.map((c) => courseCard(c)).join("")}</div>
    <div class="course-empty empty-state" hidden><h2>没有匹配的课程</h2>
      <button class="button secondary" data-reset-courses>清除搜索与筛选</button>
    </div>
  </div>`,
  }),
);

await writePage(
  "resources",
  layout({
    title: "全部资料",
    active: "resources",
    pathname: "resources/",
    body: `<div class="container resources-page">
    <div class="page-intro"><h1>全部资料</h1><p>按课程、文件名或笔记摘要查找。多个关键词用空格隔开。</p></div>
    ${searchForm()}${library(recent)}
  </div>`,
  }),
);

const report = {
  sourceRef: ref,
  courses: courses.length,
  notes: notes.length,
  resources: resources.length,
  downloads: downloads.length,
  warnings: [],
};
for (const course of courses) {
  let intro = "";
  const readme = courseReadmes.get(course);
  if (readme) {
    const rendered = await renderMarkdown(readme.markdown, readme.file, resolver);
    intro = `<details class="course-intro"${course.resources.length ? "" : " open"}><summary>课程说明与补充链接 ${icon("arrow")}</summary><div class="prose">${rendered.html}</div></details>`;
  }
  await writePage(
    `courses/${course.id}`,
    layout({
      title: course.title,
      active: "courses",
      pathname: `courses/${course.id}/`,
      body: `<div class="container resources-page">
        <a class="back-link" href="${base}courses/?group=${course.group}">← 课程目录 / ${groupFor(course).title}</a>
        <div class="course-page-intro">${book(course)}
          <div><h1>${e(course.title)}</h1>${course.description ? `<p>${e(course.description)}</p>` : ""}</div>
        </div>
        ${intro}${course.resources.length ? searchForm("在本课程中查找资料") + library(course.resources) : ""}
      </div>`,
    }),
  );
}

for (const note of notes) {
  const rendered = await renderMarkdown(note.markdown, note.path, resolver);
  for (const warning of rendered.warnings) report.warnings.push({ source: note.path, ...warning });
  const firstHeading = rendered.toc[0];
  const repeatsTitle =
    firstHeading?.depth === 1 &&
    firstHeading.text === note.title &&
    /^\s*<h1\b/.test(rendered.html);
  const noteTitleId = repeatsTitle ? firstHeading.id : "note-title";
  const noteBody = repeatsTitle
    ? rendered.html.replace(/^\s*<h1\b[^>]*>[\s\S]*?<\/h1>\n?/, "")
    : rendered.html;
  const headings = rendered.toc.filter((h) => h.depth <= 3);
  const siblingNotes = note.course.notes.filter((n) => n.id !== note.id).slice(0, 5);
  const body = `<div class="container note-layout"><aside class="note-sidebar"><a class="back-link" href="${courseHref(note.course)}">← ${e(note.course.title)}</a><p class="eyebrow">同课程笔记</p><nav aria-label="同课程笔记"><a class="current" href="${href(note)}">${e(note.title)}</a>${siblingNotes.map((n) => `<a href="${href(n)}">${e(n.title)}</a>`).join("")}</nav><a class="sidebar-all" href="${courseHref(note.course)}">全部课程资料 ${icon("arrow")}</a></aside><article class="note-main"><div class="note-heading"><div class="breadcrumbs"><a href="${base}courses/">课程</a><span>/</span><a href="${courseHref(note.course)}">${e(note.course.title)}</a><span>/</span>学习笔记</div><h1 id="${e(noteTitleId)}">${e(note.title)}</h1><div class="note-meta"><span>Markdown</span><span>约 ${Math.max(1, Math.round(note.markdown.length / 600))} 分钟阅读</span><a href="${resolver.sourceUrl(note.path)}" ${external}>查看原文 ${icon("diagonal")}</a></div><div class="reader-actions"><a class="button primary" href="${resolver.downloadUrl(note.path)}" data-download-md="${resolver.rawUrl(note.path)}" data-filename="${e(path.posix.basename(note.path))}" ${external}>${icon("download")}下载 Markdown</a><a class="button secondary" href="${base}ask/?note=${note.id}">问问学习助教</a><button class="button secondary" data-copy>${icon("copy")}复制链接</button></div></div><details class="mobile-toc"><summary>本文目录</summary><nav>${headings.map((h) => `<a href="#${e(h.id)}">${e(h.text)}</a>`).join("")}</nav></details><div class="prose note-prose">${noteBody}</div><div class="note-end"><span><a href="#main">↑ 回到顶部</a></span><a href="${courseHref(note.course)}">查看同课程资料 ${icon("arrow")}</a></div></article><aside class="toc"><p class="eyebrow">本文目录</p><nav aria-label="本文目录">${headings.map((h) => `<a class="depth-${h.depth}" href="#${e(h.id)}">${e(h.text)}</a>`).join("")}</nav><a class="toc-top" href="#main">↑ 回到顶部</a></aside></div>`;
  await writePage(
    `notes/${note.id}`,
    layout({
      title: note.title,
      description: note.summary,
      pathname: `notes/${note.id}/`,
      body,
      isNote: true,
      active: "resources",
    }),
  );
}

await writePage(
  "about",
  layout({
    title: "关于与贡献",
    active: "about",
    pathname: "about/",
    body: `<div class="container about-page"><div class="page-intro"><h1>关于与贡献</h1></div><div class="about-content"><section><h2>关于这个资料库</h2><p>「上财学生资料共享计划」主要整理上海财经大学数据科学与大数据技术专业的学习资料，也收录通识课程、英语考试和数学竞赛等内容。</p><p>项目受到浙江大学 <a href="https://github.com/QSCTech/zju-icicles" ${external}>zju-icicles</a> 的启发，希望把学习中获得的帮助继续传递下去。这是学生自发维护的共享项目，并非学校官方网站。</p></section><section><h2>怎么使用</h2><div class="how-grid"><div><span>01</span><h3>找到课程</h3><p>从课程目录进入，或直接搜索资料名称。</p></div><div><span>02</span><h3>翻开笔记</h3><p>Markdown 笔记可以直接在线阅读，支持公式与章节目录。</p></div><div><span>03</span><h3>带走资料</h3><p>其他格式提供原文件下载，按自己的学习习惯使用。</p></div></div></section><section id="contribute"><h2>一起完善资料库</h2><p>欢迎分享笔记、补充资料，也欢迎指出错别字、失效链接或内容错误。可以在 GitHub 上提交 Issue，或 Fork 仓库后通过 Pull Request 贡献资料。</p><div class="about-actions"><a class="button primary" href="${repoUrl}/blob/main/CONTRIBUTING.md" ${external}>查看贡献指南 ${icon("arrow")}</a><a class="button secondary" href="${repoUrl}/issues" ${external}>反馈问题 ${icon("diagonal")}</a></div></section><section><h2>更多学习入口</h2><ul class="external-resources"><li><a href="https://pan.baidu.com/s/10kGrBMz4QOpumUfRbLF8Xw?pwd=t5dr" ${external}>项目补充网盘 ${icon("diagonal")}</a><span>提取码：t5dr</span></li><li><a href="https://aureliano37.notion.site/" ${external}>Notion 课程笔记 ${icon("diagonal")}</a></li><li><a href="https://github.com/jayjiaowhy/JAYJIAOlearning" ${external}>学长的学习笔记 ${icon("diagonal")}</a></li></ul></section><section class="about-rights"><h2>关于资料</h2><p>资料仅用于学习交流，版权归原作者所有。课程内容与要求可能调整，请结合实际教学安排使用。如需勘误或移除资料，请通过 GitHub Issue 联系维护者。</p></section></div></div>`,
  }),
);

await writePage(
  "ask",
  layout({
    title: "公开学习问答",
    active: "ask",
    pathname: "ask/",
    isAssistant: true,
    description: "和 DeepSeek 学习助教、同学一起讨论课程问题。提问、回答与补充公开共享。",
    body: assistantPage({
      courses,
      base,
      api: process.env.AI_API_BASE || "https://sufe-ds-learning-qa.arctan37.chatgpt.site",
    }),
  }),
);
await writeFile(
  path.join(dist, "assets/notes-index.json"),
  JSON.stringify({
    version: 1,
    revision: ref,
    notes: notes.map((note) => ({
      id: note.id,
      title: note.title,
      course: note.course.title,
      courseId: note.course.id,
      path: note.path,
      summary: note.summary,
      headings: [...note.markdown.matchAll(/^#{1,4}\s+(.+)$/gm)]
        .map((m) => m[1])
        .join(" | ")
        .slice(0, 3000),
    })),
  }),
);

await writeFile(
  path.join(dist, "404.html"),
  layout({
    title: "没有找到这一页",
    body: `<div class="container not-found"><p class="eyebrow">404 / PAGE NOT FOUND</p><h1>没有找到这一页</h1><p>链接可能已经变动。可以在课程目录中查找这份资料。</p><a class="button primary" href="${base}courses/">浏览课程 ${icon("arrow")}</a></div>`,
  }),
);
await cp(path.join(site, "src/media"), path.join(dist, "assets/media"), { recursive: true });
for (const name of ["style.css", "app.js", "favicon.svg", "assistant.css", "assistant.js"])
  await copyFile(path.join(site, "src", name), path.join(dist, "assets", name));
await mkdir(path.join(dist, "assets/katex"), { recursive: true });
await copyFile(
  path.join(site, "node_modules/katex/dist/katex.min.css"),
  path.join(dist, "assets/katex/katex.min.css"),
);
await cp(path.join(site, "node_modules/katex/dist/fonts"), path.join(dist, "assets/katex/fonts"), {
  recursive: true,
});
await mkdir(path.join(dist, "assets/vendor"), { recursive: true });
for (const [source, name] of [
  ["marked/lib/marked.esm.js", "marked.esm.js"],
  ["dompurify/dist/purify.es.mjs", "purify.es.js"],
])
  await copyFile(path.join(site, "node_modules", source), path.join(dist, "assets/vendor", name));
await copyFile(
  path.join(site, "node_modules/katex/dist/katex.mjs"),
  path.join(dist, "assets/katex/katex.js"),
);
await writeFile(path.join(dist, ".nojekyll"), "");
const urls = [
  "",
  "courses/",
  "resources/",
  "about/",
  "ask/",
  ...courses.map((c) => `courses/${c.id}/`),
  ...notes.map((n) => `notes/${n.id}/`),
];
await writeFile(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${siteUrl}${base}${url}</loc></url>`).join("")}</urlset>`,
);
await mkdir(path.join(site, ".cache"), { recursive: true });
await writeFile(path.join(site, ".cache/build-report.json"), JSON.stringify(report, null, 2));
await writeFile(
  path.join(site, ".cache/manifest.json"),
  JSON.stringify(
    resources.map((r) => ({
      id: r.id,
      path: r.path,
      format: r.format,
      url: href(r),
      download: resolver.downloadUrl(r.path),
    })),
    null,
    2,
  ),
);
console.log(
  `Built ${urls.length} pages: ${courses.length} courses/topics, ${notes.length} Markdown notes, ${downloads.length} downloads.`,
);
console.log(
  `${report.warnings.length} existing-content notices recorded in .cache/build-report.json. Original materials were not copied.`,
);
