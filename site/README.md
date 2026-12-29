# 上财学习资料库网站

原生 HTML、CSS 和 JavaScript 的静态站点。构建时将仓库里的 Markdown 渲染为阅读页，其他资料提供原文件下载或原站链接。图片和附件仍从 GitHub 读取。

## 发布资料

把资料放进课程目录，提交到 `main` 再推送到 `origin`。单独上传 PDF、课件等非 Markdown 文件也会触发更新。以新增一份讲义为例，以下命令在仓库根目录运行，文件名替换成实际路径。

```sh
git add -- "货币银行学/课件/新讲义.pdf"
git commit -m "补充货币银行学讲义"
git push origin main
```

[发布工作流](../.github/workflows/deploy-pages.yml)会测试前端和问答服务、构建、检查链接，再将 `site/dist/` 发布到 GitHub Pages。PR 只检查。在 [Actions](https://github.com/404NWF3/SUFE_DS/actions/workflows/deploy-pages.yml) 可以查看构建摘要和收录数量。工作流在发布后访问首页、课程目录、全部资料和笔记索引，核对四处的提交号。网页底部也有指向该提交的版本号。

如果推送后没看到预期的文件，先在「全部资料」搜索文件名。只有 Git 跟踪的受支持文件会收录。再检查 [Actions 记录](https://github.com/404NWF3/SUFE_DS/actions/workflows/deploy-pages.yml)和页脚版本号。需要重建时，可在该工作流选择 **Run workflow** 并指定 `main`。仓库的 **Settings → Pages → Source** 应保持 **GitHub Actions**。

## 内容收录

- **新课程**　在仓库根目录新建课程文件夹并添加资料。未配置的课程会自动归入「其他课程」。在 [config.mjs](src/config.mjs) 的 `courseDefinitions` 补充学科和简介时，保留原网址的课程 ID。网站和项目目录由 `nonCourseFolders` 排除。
- **最近更新**　[history.mjs](scripts/history.mjs) 根据 Git 第一父提交历史获取各文件最后一次进入主线或修改的时间，按上海时间展示。首页取最近五门课程，每门展示一项，批量上传不会占据整栏。标题以学号开头时首页显示课程更新数量，原文件名仍保留在资料列表中。只改网站代码不刷新资料日期。
- **推荐内容**　`featuredCourses` 控制首页推荐，`featuredPaths` 控制精选笔记。课程目录、选择学科后的列表和最近更新均独立生成。
- **课程说明**　课程根目录的非空 `README.md` 在课程页展开阅读，不计入笔记数量。子目录中的 README 按普通 Markdown 收录。
- **笔记和附件**　支持公式、常规 Markdown 图片和 Obsidian 双链图片。缺失附件保留文字提示。PDF、Office、音频、代码、Notebook 等提供下载，`.url` 单独归入「外部链接」。下载和图片链接固定到发布提交。
- **稀疏检出**　CI 获取 Git 历史、网站与问答代码、Markdown 和快捷方式。其他格式通过 Git 索引发现，不需要取回多 GB 的二进制文件。未检出的文件不显示大小。

## 开发和检查

需要 Node.js 22 或更新版本。从仓库根目录执行以下命令，然后打开 [本地预览](http://127.0.0.1:4173/SUFE_DS/)。

```sh
npm --prefix site ci
npm --prefix site run dev
```

修改后重新构建并刷新页面。检查命令如下。

```sh
npm --prefix site test
npm --prefix assistant test
npm --prefix site run build
npm --prefix site run check
```

`check` 验证站内链接、笔记页面、版本号、下载地址、页面 ID 和产物体积。首页的 150 KiB 压缩预算包含校门插画和标题字体。原笔记中的链接、附件及公式提示见 `site/.cache/build-report.json`。这些报告与站点产物不提交到 Git。

## 界面与素材

页面生成见 [build.mjs](scripts/build.mjs)，公共导航和课程封面见 [ui.mjs](scripts/ui.mjs)。[style.css](src/style.css) 管理颜色、排版和响应式布局，[app.js](src/app.js) 管理检索和筛选。按 `/` 可聚焦搜索框。在首页用上下键选中课程后回车可直达课程，直接回车搜索全部资料，Esc 收起建议。

首页插画以[国定路校门](https://www.whb.cn/commonDetail/962943)的建筑形态为参考，将校园与上海天际线组合成一幅原创插画。标题使用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的本地字形子集，随附 [SIL Open Font License](src/media/OFL.txt)。正文使用系统字体。

本次改版参考了以下项目的设计方法，没有引入新的前端框架或远程组件运行时。

- [No Slop Design](https://github.com/agshinrajabov/no-slop-design)、[Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design)、[Hallmark](https://github.com/Nutlope/hallmark) 用于选择校园意象、字体和配色。
- [Design Anti-Slop](https://github.com/prathameshagrawal/design-anti-slop)、[Taste](https://github.com/Leonxlnx/taste-skill)、[No Slop UI](https://github.com/LeoStehlik/no-slop-ui) 用于安排首页主次、资料列表和移动端布局。
- [AffectUI](https://github.com/flohoeller/affectui)、[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)、[Emil Kowalski 的交互设计指南](https://github.com/emilkowalski/skills) 用于检索建议、筛选切换、键盘反馈和减弱动效。
- [Impeccable](https://github.com/pbakaus/impeccable) 用于复核信息层次、空结果和不同屏幕下的可用性。

## 公开学习问答

`/ask/` 是公开问答入口，笔记页也可关联当前笔记提问。问答由独立的托管服务保存讨论并调用 DeepSeek。前端不持有 API 密钥。服务源码与运维步骤见[问答服务说明](../assistant/README.md)，产品范围见[问答规格](../docs/ai-assistant-spec.md)。

构建时可用 `AI_API_BASE` 指定后端地址。本地开发可使用 `http://127.0.0.1:8787`，生产使用已配置的托管服务地址。`assets/notes-index.json` 包含笔记目录、摘要和来源路径，助教按需从原 GitHub 仓库读取正文。
