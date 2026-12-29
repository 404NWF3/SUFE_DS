import { escapeHtml as e, normalizeSearch } from "./content.mjs";
import { base, groups, repository, siteUrl } from "../src/config.mjs";

const paths = {
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  diagonal: '<path d="M6 18 18 6M6 6h12v12"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  book: '<path d="M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-2-7-1-10 1Zm0 0v15"/>',
  layers: '<path d="M2 7 12 2 22 7 12 12ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .8a11.45 11.45 0 0 0-3.62 22.31c.57.1.78-.25.78-.55v-2.15c-3.19.7-3.86-1.36-3.86-1.36-.52-1.33-1.27-1.68-1.27-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.75 2.68 1.24 3.33.95.1-.74.4-1.24.73-1.53-2.54-.29-5.22-1.27-5.22-5.67 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.3 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.18-1.48 3.14-1.18 3.14-1.18.63 1.58.24 2.75.12 3.04a4.43 4.43 0 0 1 1.18 3.08c0 4.41-2.69 5.37-5.25 5.65.41.36.78 1.06.78 2.14v3.16c0 .31.21.66.79.55A11.45 11.45 0 0 0 12 .8Z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
};
export const icon = (name, cls = "") =>
  `<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
export const external = 'target="_blank" rel="noopener noreferrer"';
export const repoUrl = `https://github.com/${repository}`;
export const courseHref = (course) => `${base}courses/${course.id}/`;
export const groupFor = (course) => groups.find((group) => group.id === course.group);
const brand = `<a class="brand" href="${base}" aria-label="SUFE DS 首页">
  <img src="${base}assets/favicon.svg" width="42" height="38" alt="">SUFE DS</a>`;
const navigation = [
  ["home", "首页"],
  ["courses", "课程目录"],
  ["resources", "全部资料"],
  ["ask", "学习问答"],
  ["about", "关于"],
];

export function layout(
  {
    title,
    description = "上海财经大学数据科学与大数据技术专业学生共建的学习资料库，提供课程笔记、课件和试题。",
    body,
    active = "",
    pathname = "",
    isNote = false,
    isAssistant = false,
  },
  ref,
) {
  const version = ref.slice(0, 12);
  const url = siteUrl + base + pathname;
  return `<!doctype html><html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${e(title)} · SUFE DS</title>
    <meta name="description" content="${e(description)}">
    <meta name="revision" content="${ref}">
    <meta name="theme-color" content="#fcfbf7">
    <link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
    <link rel="canonical" href="${url}">
    <meta property="og:title" content="${e(title)} · SUFE DS">
    <meta property="og:description" content="${e(description)}">
    <meta property="og:type" content="${isNote ? "article" : "website"}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${siteUrl}${base}assets/media/guoding.webp">
    ${active === "home" ? `<link rel="preload" href="${base}assets/media/noto-serif-sc.woff2" as="font" type="font/woff2" crossorigin>` : ""}
    <link rel="stylesheet" href="${base}assets/style.css?v=${version}">
    ${isNote || isAssistant ? `<link rel="stylesheet" href="${base}assets/katex/katex.min.css">` : ""}
    <script src="${base}assets/app.js?v=${version}" defer></script>
    ${isAssistant ? `<link rel="stylesheet" href="${base}assets/assistant.css?v=${version}"><script type="module" src="${base}assets/assistant.js?v=${version}"></script>` : ""}
    <noscript><style>.js-only, .mobile-menu, .pagination, .library-toolbar, .course-controls {display:none!important}
    .file-list .file-row[hidden]{display:grid!important}.header-inner{flex-wrap:wrap}.header .nav{display:flex;position:static;order:3;width:100%;justify-content:space-between;gap:4px}</style></noscript>
  </head>
  <body class="${isNote ? "reading-page" : ""}">
    <a class="skip-link" href="#main">跳到主要内容</a>
    <header class="header"><div class="container header-inner">
      ${brand}
      <nav class="nav" id="navigation" aria-label="主导航">
        ${navigation.map(([name, label]) => `<a ${active === name ? 'aria-current="page"' : ""} href="${base}${name === "home" ? "" : name + "/"}">${label}</a>`).join("")}
      </nav>
      <a class="github-link" href="${repoUrl}" ${external} aria-label="GitHub 仓库">${icon("github")}<span>GitHub</span>${icon("diagonal")}</a>
      <button class="mobile-menu" aria-label="展开导航" aria-controls="navigation" aria-expanded="false">${icon("menu")}${icon("close")}</button>
    </div></header>
    <main id="main">${body}</main>
    <footer class="footer"><div class="container">
      <div class="footer-top">${brand}
        <div class="footer-links">
          <a href="${base}about/#contribute">参与共建</a>
          <a href="${repoUrl}/issues" ${external}>反馈问题</a>
          <a href="${repoUrl}/commit/${ref}" ${external} title="查看本次发布的提交">网站版本 <code>${version.slice(0, 7)}</code> ${icon("diagonal")}</a>
        </div>
      </div>
      <div class="footer-bottom"><span>由 24 大数据 2 班开发与维护，非学校官方网站</span><span>资料仅供学习交流，版权归原作者所有</span></div>
    </div></footer>
    <div class="toast" role="status"></div>
  </body></html>`;
}

// Small line plates for the clothbound volumes in the course catalogue.
const plates = {
  wave: '<path d="M3 31Q11 31 15 18T27 18Q31 31 39 31M3 25c8 0 10-14 14-14 5 0 9 21 22 21M3 32c9 0 14-18 23-18 6 0 7 12 13 12M4 34h35"/>',
  globe:
    '<circle cx="21" cy="21" r="15"/><ellipse cx="21" cy="21" rx="8" ry="15"/><path d="M6 21h30M21 6v30M9 12q12 8 24 0M9 30q12-8 24 0"/>',
  network:
    '<path d="M21 6 6 16l5 17h20l5-17L21 6Zm0 0v15L6 16m30 0-15 5L11 33m20 0L21 21m-10 12L21 6l10 27M6 16l25 17m5-17L11 33"/><g fill="currentColor"><circle cx="21" cy="6" r="1.6"/><circle cx="6" cy="16" r="1.6"/><circle cx="36" cy="16" r="1.6"/><circle cx="11" cy="33" r="1.6"/><circle cx="31" cy="33" r="1.6"/></g>',
  columns:
    '<path d="M4 15 21 6l17 9ZM7 18h28M7 32h28M4 35h34M9 18v14m3-14v14m6-14v14m6-14v14m6-14v14m3-14v14"/><circle cx="21" cy="12" r="1.1"/>',
  paths:
    '<path d="M4 25 9 19 12 22 16 12 19 15 23 11 27 18 31 8 34 12 39 5M4 25l5 1 4-3 5 3 3-4 4 2 3-5 6 4 5-11M4 25l5-2 4 5 3-3 4 5 4-2 3 3 3-5 5 2 4-4M4 25l5 3 5 1 4 5 5-3 4 2 3-1 5 3 4-4"/>',
  orbit: Array.from(
    { length: 7 },
    (_, i) => `<ellipse cx="21" cy="21" rx="16" ry="8" transform="rotate(${i * 25.71} 21 21)"/>`,
  ).join(""),
  pages:
    '<path d="M21 15Q13 10 5 11v19q8-1 16 4 8-5 16-4V11q-8-1-16 4v19M9 11V7q8 0 12 8 4-8 12-8v4M9 17l8 2m-8 3 8 2m16-7-8 2m8 3-8 2"/>',
  chart:
    '<path d="M5 6v29h33M9 31v-4h4v4m4 0v-9h4v9m4 0V18h4v13m4 0V12h4v19M8 21l9-8 6 1 12-9m-6 0h6v6"/>',
  integral:
    '<path d="M4 34h34M7 37V5M8 31C21 31 13 11 37 7M14 29v5m5-13v13m5-20v20m5-23v23m5-25v25"/>',
  cube: '<path d="m21 4 15 8v18l-15 8-15-8V12zM6 12l15 8 15-8m-15 8v18M6 21l15 8 15-8M14 8l15 8v18m-1-26-15 8v18"/>',
  code: '<path d="m14 12-10 9 10 9m14-18 10 9-10 9M25 6l-8 30" stroke-width="1.6"/>',
  tree: '<path d="M21 10v4H10v4m11-4h11v4M10 23v4H5v4m5-4h5v4m17-8v4h-5v4m5-4h5v4"/><circle cx="21" cy="7" r="3"/><circle cx="10" cy="20.5" r="2.5"/><circle cx="32" cy="20.5" r="2.5"/><circle cx="5" cy="33" r="2"/><circle cx="15" cy="33" r="2"/><circle cx="27" cy="33" r="2"/><circle cx="37" cy="33" r="2"/>',
  disks:
    '<ellipse cx="21" cy="10" rx="14" ry="5"/><path d="M7 10v22a14 5 0 0 0 28 0V10M7 17a14 5 0 0 0 28 0M7 24a14 5 0 0 0 28 0"/>',
};
const covers = {
  math: ["ocean", "wave"],
  computer: ["pine", "network"],
  economy: ["brick", "chart"],
  general: ["plum", "pages"],
  exam: ["umber", "globe"],
  other: ["ocean", "pages"],
  "stochastic-processes": ["ocean", "paths"],
  "high-dimensional-data": ["pine", "orbit"],
  algorithms: ["ochre", "network"],
  "course-5c0e6aa6eb9a": ["slate", "columns"],
  statistics: ["plum", "wave"],
  optimization: ["pine", "orbit"],
  "calculus-1": ["slate", "integral"],
  "calculus-2": ["ocean", "integral"],
  "linear-algebra": ["brick", "cube"],
  "discrete-math": ["slate", "tree"],
  "ml-math": ["ocean", "network"],
  "data-structures": ["pine", "tree"],
  databases: ["slate", "disks"],
  "computer-architecture": ["ochre", "cube"],
  programming: ["ocean", "code"],
  "advanced-programming": ["pine", "code"],
  "open-source": ["plum", "code"],
  fintech: ["ocean", "chart"],
  "economics-readings": ["brick", "pages"],
  "business-computing": ["pine", "code"],
  "math-competition": ["slate", "integral"],
  "cet-6": ["pine", "globe"],
  "modern-history": ["brick", "globe"],
  "prc-history": ["brick", "pages"],
  philosophy: ["ocean", "columns"],
  linguistics: ["pine", "pages"],
};
export function book(course) {
  const [color, plate] = Object.hasOwn(covers, course.id)
    ? covers[course.id]
    : covers[course.group];
  return `<span class="volume ${color}" aria-hidden="true"><svg viewBox="0 0 42 42" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round">${plates[plate]}</svg></span>`;
}

export function courseCard(c, featured = false) {
  const contents = c.resources.length
    ? `${c.resources.length} 份资料${c.notes.length ? `<span>${c.notes.length} 篇笔记</span>` : ""}`
    : "课程说明与项目链接";
  return `<a class="course-card" href="${courseHref(c)}" data-group="${c.group}" ${featured ? "data-featured" : ""} data-search="${e(normalizeSearch(c.title + " " + groupFor(c).title + " " + c.description))}">
    ${book(c)}<div><h3>${e(c.title)}</h3><p>${contents}</p></div>${icon("chevron")}
  </a>`;
}

export function fileBadge(r) {
  const format = r.externalUrl ? "link" : r.format;
  return `<span class="file-type" data-type="${format}">${e(format.toUpperCase())}</span>`;
}

export function searchForm(placeholder = "搜索课程、笔记或文件名", suggest = false) {
  return `<form class="search-form" action="${base}resources/" role="search">
    <label class="sr-only" for="search-input">搜索资料</label>${icon("search")}
    <input id="search-input" name="q" type="search" placeholder="${e(placeholder)}" autocomplete="off" enterkeyhint="search">
    <kbd aria-hidden="true">/</kbd><button type="submit">搜索</button>
    ${suggest ? '<ul class="suggestions" id="suggestions" role="listbox" aria-label="匹配的课程" hidden></ul>' : ""}
  </form>`;
}
