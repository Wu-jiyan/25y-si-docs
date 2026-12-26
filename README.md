# 二五云SI 文档

面向中文用户的 API 接入与使用文档站，托管于 <https://docs.25y.si>。品牌与主色沿用 25y.si，统一承载 OpenAI、Claude、Gemini 等多协议以及文本、图像、视频、音频和官链视频相关文档。

## 技术栈

- **Astro 7.5.3**：纯静态输出（`output: 'static'`），构建产物可直接由 nginx 托管，不需要 Node 运行时。
- **Starlight 0.43.4**：文档主题、侧栏、右侧目录、Pagefind 全文搜索、Expressive Code 代码高亮、自动 sitemap。
- **Markdown**：使用 Astro 7 默认的 Sätteri 管线（`@astrojs/markdown-satteri` 0.5.1，已显式固定）。
- **starlight-openapi 0.27.3**：已安装并保留，首版尚未接入配置；API Reference 目前按约定手写 MDX，后续再接入 OpenAPI。
- **站点图标统一远程 ico**：浏览器 favicon、页头/移动端站标、首页接入点图标与页脚落款统一使用 <https://res.25y.cn/favicon.ico>，不在仓库内维护手绘 logo/favicon；除该站点图标外，不加载 Google Fonts、公共 CDN、分析脚本或第三方运行时，字体使用本机系统字体栈。

版本均锁定在 `package.json` 与 `package-lock.json` 中。本地开发/构建要求 Node.js ≥ 22.23.4（Astro 7 的最低版本要求），项目实测环境为 Node.js 22.23.4 + npm 10.9.9；GitHub Actions 使用 Node.js 22.24.0 构建。

## 本地开发

```bash
# 安装依赖（在仓库根目录）
npm install

# 启动开发服务器（默认 http://localhost:4321）
npm run dev

# 生产构建 → dist/
npm run build

# 本地预览 dist/
npm run preview
```

Windows 上如果尚未把 Node 22.23.4 加入 `PATH`，可直接调用本机二进制：

```powershell
# 当前会话中把 Node 22.23.4 放到 PATH 最前面，避免命中旧版 node
$env:Path = 'E:\node-v22.23.4;' + $env:Path
& 'E:\node-v22.23.4\node.exe' 'E:\node-v22.23.4\node_modules\npm\bin\npm-cli.js' install
& 'E:\node-v22.23.4\node.exe' 'E:\node-v22.23.4\node_modules\npm\bin\npm-cli.js' run build
```

## 目录结构

```text
.
├─ .github/workflows/publish.yml # GitHub Actions：Node 22.24.0 构建并推送仅含 dist 的 deploy 分支
├─ astro.config.mjs            # 站点、i18n、侧栏分组、Starlight 主题与组件配置
├─ src/
│  ├─ components/
│  │  ├─ Header.astro          # 顶栏：品牌、搜索、控制台入口、GitHub、主题切换
│  │  ├─ SiteTitle.astro       # 品牌文字标（二五云SI / 文档）+ 远程站点图标
│  │  ├─ Hero.astro            # 首页首屏（404 等非首页自动降级为简洁版）+ 远程站点图标
│  │  ├─ Footer.astro          # 页脚：分页/编辑链接 + 品牌落款（远程站点图标）
│  │  ├─ MobileMenuFooter.astro
│  │  ├─ SiIcon.astro          # 本地内联 SVG 图标集
│  │  └─ landing/HomeContent.astro
│  ├─ content/docs/index.mdx   # 首页（唯一业务内容文件由脚手架维护）
│  ├─ content.config.ts        # Starlight docsLoader + docsSchema
│  └─ styles/custom.css        # 设计 tokens、组件样式与深浅色主题
├─ public/
│  └─ robots.txt               # 允许抓取，指向 sitemap-index.xml
├─ package.json
├─ package-lock.json
└─ tsconfig.json
```

`deploy` 分支由 workflow 自动维护，只包含 `dist/` 构建产物，不要手动向该分支提交源码。

## 信息架构

- 站点地址：`https://docs.25y.si`；`trailingSlash: 'always'`，所有页面以目录形式输出 `…/index.html`。
- 站点标题：`二五云SI 文档`；首页 H1：`二五云SI API 文档`。
- 顶栏链接：`控制台` → <https://25y.si/console>（主站前端已确认存在该路由），GitHub 图标 → 公共仓库；页脚另有 `主站`、`控制台`、`GitHub`。
- 搜索使用 Starlight 内置 Pagefind，只在静态构建时生成索引，不依赖外部服务。
- `sitemap-index.xml` / `sitemap-0.xml` 由 Starlight 自带的 `@astrojs/sitemap` 集成自动生成，`robots.txt` 已指向 `https://docs.25y.si/sitemap-index.xml`。
- 不展示虚假的「最后更新」日期：`lastUpdated` 暂关，后续提交历史稳定后可在 `astro.config.mjs` 打开。编辑链接指向 GitHub `main` 的对应源文件。
- 未引入 Analytics。深色/浅色主题跟随 Starlight 主题切换，所有颜色 token 在 `src/styles/custom.css` 中集中维护。

### 国际化

- 默认根语言为简体中文：`locales.root = { label: '简体中文', lang: 'zh-CN' }`，页面输出 `<html lang="zh-CN">`。
- `/en` 已预留：当 `src/content/docs/en/` 下出现第一份 Markdown/MDX 时，`astro.config.mjs` 会自动启用 `en` locale，顶栏/移动端菜单自动出现语言切换器，侧栏分组也已内置英文 `translations`。首版不生成空的英文路由，避免语言切换跳到未翻译页面。
- 启用英文后，Starlight 会为尚未翻译的页面生成带提示的 fallback 路由；正式开放英文入口前应补齐对应英文页面。

## 侧栏与内容写作约定

侧栏配置位于 `astro.config.mjs` 的 `navigation`。**顶层分组顺序固定**为：文档首页（`/`）→ 开始使用 → 开发指南 → API 参考（文本生成 / 图像生成 / 视频生成 / 音频生成 / 工具 / 异步任务）→ 模型与定价 → Cookbook 示例。各分组使用 Starlight `autogenerate` 自动收录目录内的文档。

空目录或尚未落盘的目录不会在侧栏中留下空分组；只要目录里出现非 `_` 开头的 `.md` / `.mdx` 文件，对应分组和页面就会自动出现，无需再改 `astro.config.mjs`。**同一分组内的固定顺序依赖每页 frontmatter 的 `sidebar.order`**，请按下表编写（数字越小越靠前）：

| 分组 | 约定目录 | 页面与 `sidebar.order` |
| --- | --- | --- |
| 开始使用 | `start/` | `overview` 1、`quickstart` 2、`authentication` 3、`models-and-groups` 4、`errors-and-rate-limits` 5 |
| 开发指南 | `guide/` | `streaming` 1、`tool-calling` 2、`multimodal` 3、`protocol-compatibility` 4、`sdk-and-clients` 5、`video-tasks` 6、`official-video-link` 7、`midjourney` 8 |
| API 参考 · 文本生成 | `api/text/` | `chat-completions` 1、`responses` 2、`completions` 3、`messages` 4、`gemini` 5、`embeddings` 6、`rerank` 7 |
| API 参考 · 图像生成 | `api/image/` | `generations` 1、`edits` 2 |
| API 参考 · 视频生成 | `api/video/` | `create` 1、`status` 2、`content` 3 |
| API 参考 · 音频生成 | `api/audio/` | `speech` 1、`transcriptions` 2、`translations` 3 |
| API 参考 · 工具 | `api/tools/` | `deepseek-search` 1、`deepseek-fetch` 2、`alpha-search` 3 |
| API 参考 · 异步任务 | `api/tasks/` | `tasks` 1 |
| 模型与定价 | `api/models/` | `list-models` 1、`pricing` 2 |
| Cookbook 示例 | `cookbook/` | `python-sdk` 1、`video-official-link` 2 |

### 页面写法

1. **文件格式**：统一使用 `.mdx`（目录与文件名按上表）。普通页面也可以用 `.md`，但 `.mdx` 能直接引用组件，建议保持一致。
2. **frontmatter**：`title` 必填，`description` 必填（用于页面描述与搜索结果）；需要固定侧栏顺序时加 `sidebar.order`。需要调整侧栏显示名时用 `sidebar.label`，不要改文件名/路径。

   ```mdx
   ---
   title: 快速开始
   description: 几分钟内完成第一次二五云SI API 调用。
   sidebar:
     order: 2
   ---
   ```

3. **内部链接**：一律使用根相对路径并保留末尾 `/`，例如 `[鉴权](/start/authentication/)`、`[Chat Completions](/api/text/chat-completions/)`。不要写相对文件路径或 `.html` 后缀；站点设置了 `trailingSlash: 'always'`。
4. **标题层级**：正文从 `##` 开始（`#` 由 Starlight 渲染页面标题）；右侧目录只收录 `h2`–`h3`。
5. **提示块**：直接使用 Starlight 指令语法：

   ```mdx
   :::note[说明]
   正文支持 Markdown。
   :::

   :::tip[最佳实践]
   …
   :::

   :::caution[注意]
   …
   :::

   :::danger[警告]
   …
   :::
   ```

6. **代码块**：使用标准围栏代码块并标明语言；Starlight 内置 Expressive Code 会提供复制按钮、深浅色语法主题与行高亮。可加标题或终端样式：

   ````mdx
   ```bash title="terminal · 第一次调用" frame="terminal"
   curl https://25y.si/v1/chat/completions \
     -H "Authorization: Bearer $SI_API_KEY"
   ```
   ````

   行高亮使用 ` ```python {2-4} `，行内代码用单反引号。
7. **内置组件**：需要标签页、步骤、卡片等时，在 `.mdx` 顶部从 `@astrojs/starlight/components` 导入：`Aside`、`Badge`、`Card`、`CardGrid`、`Code`、`FileTree`、`Icon`、`LinkButton`、`LinkCard`、`Steps`、`Tabs`、`TabItem`。

   ```mdx
   import { Tabs, TabItem, Steps } from '@astrojs/starlight/components';
   ```

   （`Tabs` 的子项为 `<TabItem>`；`Steps` 用 `<Steps>` 包裹普通有序列表 `1. … 2. …`，没有单独的 `Step` 组件。具体 props 以已安装的 `@astrojs/starlight` 类型定义为准。）
8. **自定义块**：如确需在 MDX 中写原生 HTML/样式块，给最外层加 `class="not-content"`，避免被 Starlight 的 Markdown 排版规则二次处理。不要引入 React/Vue/Alpine 等运行时或远程脚本。
9. **品牌与语气**：品牌统一写「二五云SI」或「25y.si」，不要出现上游开源项目或其它品牌名称；接入域名统一为 `https://25y.si/v1`。

## 架构与部署

```text
GitHub main（源码）
      │  GitHub Actions：.github/workflows/publish.yml
      │  Node 22.24.0：npm ci → npm run build
      ▼
GitHub deploy 分支（仅提交 dist/ 静态构建产物）
      │  生产机 cron（每分钟）：/opt/25y-si-docs/pull-deploy.sh
      │  用 git ls-remote 比较 deploy SHA；有更新时下载该 SHA 的 GitHub tarball
      ▼
/www/wwwroot/docs.25y.si/releases/<sha>/
      │  原子切换符号链接
      ▼
/www/wwwroot/docs.25y.si/current → releases/<sha>/
      │
nginx / 宝塔：纯静态站点，root 指向 /www/wwwroot/docs.25y.si/current
```

- 源码推送到 `main` 后，GitHub Actions workflow `.github/workflows/publish.yml` 在 Node.js 22.24.0 下执行 `npm ci` 与 `npm run build`，并把仅包含 `dist/` 的静态产物强推到 `deploy` 分支。
- 生产机 `/opt/25y-si-docs/pull-deploy.sh` 每分钟由 cron 触发，先用 `git ls-remote` 比较 `deploy` 分支 SHA；发现更新后下载对应 SHA 的 GitHub tarball 到 `/www/wwwroot/docs.25y.si/releases/<sha>/`，再原子切换 `current` 符号链接，并保留最近版本。
- nginx / 宝塔是纯静态托管，root 指向 `/www/wwwroot/docs.25y.si/current`，由 nginx 直接提供静态文件与缓存（当前实测 `/_astro/` 带指纹资源为 `Cache-Control: max-age=31536000`，HTML 为 `max-age=300`）；线上**不运行 Node 服务**，构建和预览均在 CI 或本地完成。
- 发布回滚通过把 `current` 指回上一个 `releases/<sha>` 完成；历史 release 可保留用于快速回退。
- 构建产物是自包含的：`dist/index.html`、`dist/404.html`、各页面目录下的 `index.html`、`dist/_astro/` 静态资源、`dist/pagefind/` 搜索索引、`dist/sitemap-index.xml` 等。
- 当前 `README.md` 记录的本地开发/构建基线仍为 Node.js 22.23.4（最低要求），CI 使用 Node.js 22.24.0。

## 维护提示

- 站点图标统一为 <https://res.25y.cn/favicon.ico>：修改时同步 `astro.config.mjs`（Starlight `favicon`）与 `SiteTitle.astro`、`Hero.astro`、`Footer.astro`（页面内图标）；不要在 `public/` 添加本地 favicon 或手绘 SVG logo。
- 修改主色、间距、圆角、语义色、深浅色背景时，优先改 `src/styles/custom.css` 顶部 tokens；Starlight 组件与首页会一起跟随。
- 首页入口卡片与快速开始的链接在 `src/components/landing/HomeContent.astro`；首屏按钮与文案在 `src/content/docs/index.mdx` 的 `hero` frontmatter 与 `src/components/Hero.astro`。
- 新增一级导航分组时修改 `astro.config.mjs` 的 `navigation`；二级页面只需按约定目录与 `sidebar.order` 增加文件。
- `dist/`、`.astro/`、`node_modules/` 均已在 `.gitignore` 中忽略。`.github/workflows/publish.yml` 会将 `dist/` 复制到独立临时目录后强推 `deploy` 分支，无需在 `main` 中提交构建产物。
