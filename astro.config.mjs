import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';

const docsDir = fileURLToPath(new URL('./src/content/docs/', import.meta.url));
const docExtensions = /\.(?:md|mdx|mdown|mkdn|mkd|mdwn)$/i;

/**
 * Checks whether a docs directory already contains authored Markdown/MDX.
 * Empty or missing directories are omitted from the sidebar instead of
 * rendering blank groups. As soon as a content file lands in one of the
 * conventions below, Starlight picks it up automatically.
 */
function hasDocs(directory = '') {
  const target = join(docsDir, directory);
  if (!existsSync(target)) return false;

  return readdirSync(target, { withFileTypes: true }).some((entry) => {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) return false;
    if (entry.isDirectory()) return hasDocs(join(directory, entry.name));
    return docExtensions.test(entry.name);
  });
}

const locales = {
  root: { label: '简体中文', lang: 'zh-CN' },
  // `/en` is reserved for the English edition. It is activated automatically
  // once the first English document is added under `src/content/docs/en/`,
  // so the first Chinese-only release does not expose untranslated routes.
  ...(hasDocs('en') ? { en: { label: 'English', lang: 'en' } } : {}),
};

const navigation = [
  {
    label: '开始使用',
    translations: { en: 'Getting Started' },
    items: [{ autogenerate: { directory: 'start' } }],
  },
  {
    label: '开发指南',
    translations: { en: 'Guides' },
    items: [{ autogenerate: { directory: 'guide' } }],
  },
  {
    label: 'API 参考',
    translations: { en: 'API Reference' },
    items: [
      {
        label: '文本生成',
        translations: { en: 'Text' },
        items: [{ autogenerate: { directory: 'api/text' } }],
      },
      {
        label: '图像生成',
        translations: { en: 'Images' },
        items: [{ autogenerate: { directory: 'api/image' } }],
      },
      {
        label: '视频生成',
        translations: { en: 'Video' },
        items: [{ autogenerate: { directory: 'api/video' } }],
      },
      {
        label: '音频生成',
        translations: { en: 'Audio' },
        items: [{ autogenerate: { directory: 'api/audio' } }],
      },
      {
        label: '工具',
        translations: { en: 'Tools' },
        items: [{ autogenerate: { directory: 'api/tools' } }],
      },
      {
        label: '异步任务',
        translations: { en: 'Async Tasks' },
        items: [{ autogenerate: { directory: 'api/tasks' } }],
      },
    ],
  },
  {
    label: '模型与定价',
    translations: { en: 'Models & Pricing' },
    items: [{ autogenerate: { directory: 'api/models' } }],
  },
  {
    label: 'Cookbook 示例',
    translations: { en: 'Cookbook' },
    items: [{ autogenerate: { directory: 'cookbook' } }],
  },
];

function existingNavigationItem(item) {
  if ('items' in item) {
    const items = item.items.map(existingNavigationItem).filter(Boolean);
    return items.length > 0 ? { ...item, items } : null;
  }
  if ('autogenerate' in item) {
    return hasDocs(item.autogenerate.directory) ? item : null;
  }
  return item;
}

const sidebar = [
  { label: '文档首页', translations: { en: 'Home' }, link: '/' },
  ...navigation.map(existingNavigationItem).filter(Boolean),
];

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://docs.25y.si',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  integrations: [
    starlight({
      title: '二五云SI 文档',
      description:
        '二五云SI API 接入与使用文档：统一 OpenAI、Claude、Gemini 等多协议，覆盖文本、图像、视频与音频接口。',
      // 浏览器 favicon 与页面内站点图标统一使用同一远程 ico。
      // 页头/移动端站标由自定义 SiteTitle.astro 直接渲染该地址。
      favicon: 'https://res.25y.cn/favicon.ico',
      locales,
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/Wu-jiyan/25y-si-docs',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/Wu-jiyan/25y-si-docs/edit/main/',
      },
      lastUpdated: false,
      pagination: true,
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      credits: false,
      customCss: ['./src/styles/custom.css'],
      components: {
        Head: './src/components/Head.astro',
        Header: './src/components/Header.astro',
        SiteTitle: './src/components/SiteTitle.astro',
        Hero: './src/components/Hero.astro',
        MobileMenuFooter: './src/components/MobileMenuFooter.astro',
        Footer: './src/components/Footer.astro',
      },
      expressiveCode: {
        themes: ['github-dark', 'github-light'],
        useStarlightUiThemeColors: true,
        styleOverrides: {
          borderRadius: '0.75rem',
          borderWidth: '1px',
          codeFontSize: '0.875rem',
        },
      },
      sidebar,
      head: [
        {
          tag: 'meta',
          attrs: {
            name: 'theme-color',
            content: '#ffffff',
            media: '(prefers-color-scheme: light)',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'theme-color',
            content: '#0c1117',
            media: '(prefers-color-scheme: dark)',
          },
        },
        // og:title/description/url/site_name/type 与 twitter:card 已由 Starlight 默认输出，
        // 这里只补它没有的分享图；图片固定为 public/og-cover.png（1200×630）。
        {
          tag: 'meta',
          attrs: {
            property: 'og:image',
            content: 'https://docs.25y.si/og-cover.png',
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:type',
            content: 'image/png',
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:width',
            content: '1200',
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:height',
            content: '630',
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:alt',
            content: '二五云SI API 文档：25y.si 开发者文档',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:image',
            content: 'https://docs.25y.si/og-cover.png',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:image:alt',
            content: '二五云SI API 文档：25y.si 开发者文档',
          },
        },
      ],
    }),
  ],
});
