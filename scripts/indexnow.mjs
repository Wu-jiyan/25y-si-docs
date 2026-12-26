#!/usr/bin/env node
/**
 * 在构建产物已由生产 cron 切换到线上后，把 dist/sitemap-0.xml 里的全部 URL 提交给 IndexNow。
 *
 * 由 .github/workflows/publish.yml 的 indexnow job 在 deploy 之后调用，也可本地手动运行：
 *   GITHUB_SHA=<当前 main 的 commit> node scripts/indexnow.mjs   # 等生产切到该构建后再提交
 *   node scripts/indexnow.mjs                                    # 只确认 key 文件在线，立即提交
 *
 * key 是公开的 IndexNow 校验文件内容（不是秘密）；轮换时同时更新 public/<key>.txt 与本常量。
 * 在 GitHub Actions 中任何失败只输出 ::warning:: 并以 0 退出，不阻断文档部署；本地运行失败时退出码为 1。
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const ORIGIN = 'https://docs.25y.si';
const HOST = 'docs.25y.si';
const KEY = '153ae594ae3052eb79881620ed91abef';
const KEY_LOCATION = `${ORIGIN}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS = 10_000;
const POLL_MS = 10_000;
const SITEMAP_FILE = resolve(process.cwd(), 'dist/sitemap-0.xml');
const DEPLOY_SHA = process.env.GITHUB_SHA?.trim() ?? '';
const SOFT_FAIL = process.env.GITHUB_ACTIONS === 'true';
const parsedWait = Number.parseInt(process.env.INDEXNOW_WAIT_SECONDS ?? '', 10);
const WAIT_SECONDS = Number.isFinite(parsedWait) && parsedWait >= 0 ? parsedWait : 300;

function warn(message) {
  if (SOFT_FAIL) {
    const escaped = message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
    console.log(`::warning title=IndexNow::${escaped}`);
  } else {
    console.warn(`WARN: ${message}`);
  }
}

function fail(message) {
  warn(message);
  process.exitCode = SOFT_FAIL ? 0 : 1;
}

function decodeXml(value) {
  return value
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&amp;', '&');
}

/** 从本次构建的 sitemap 读取同 host 的 URL，去重并排除 404。 */
async function readSitemapUrls() {
  const xml = await readFile(SITEMAP_FILE, 'utf8');
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) =>
    decodeXml(match[1].trim()),
  );
  const urls = [];
  const seen = new Set();
  for (const loc of locs) {
    let parsed;
    try {
      parsed = new URL(loc);
    } catch {
      continue;
    }
    const isNotFound = ['/404', '/404/', '/404.html'].includes(parsed.pathname);
    if (parsed.protocol !== 'https:' || parsed.host !== HOST || isNotFound) continue;
    if (seen.has(parsed.href)) continue;
    seen.add(parsed.href);
    urls.push(parsed.href);
  }
  return { urls, totalLocs: locs.length };
}

/**
 * 轮询公网，直到 key 文件内容正确，且（CI 中）生产 deploy-sha.txt 等于本次 GITHUB_SHA。
 * 每次请求都带 cache-busting 查询串：nginx 对所有静态文件都返回 Cache-Control: max-age=300。
 */
async function isProductionLive() {
  let lastNote = '';
  const deadline = Date.now() + WAIT_SECONDS * 1000;
  for (;;) {
    let keyReady = false;
    let keyNote = 'unreachable';
    let markerReady = !DEPLOY_SHA;
    let markerNote = DEPLOY_SHA ? 'unreachable' : 'not-required';

    try {
      const response = await fetch(`${KEY_LOCATION}?cachebust=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
        signal: AbortSignal.timeout(15_000),
      });
      const body = response.ok ? (await response.text()).trim() : '';
      keyReady = response.ok && body === KEY;
      keyNote = response.ok ? (keyReady ? 'ok' : 'content mismatch') : `HTTP ${response.status}`;
    } catch (error) {
      keyNote = `error: ${error.message}`;
    }

    if (DEPLOY_SHA) {
      try {
        const response = await fetch(`${ORIGIN}/deploy-sha.txt?cachebust=${Date.now()}`, {
          headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
          signal: AbortSignal.timeout(15_000),
        });
        const body = response.ok ? (await response.text()).trim() : '';
        markerReady = response.ok && body === DEPLOY_SHA;
        markerNote = markerReady ? 'match' : response.ok ? `mismatch (${body.slice(0, 12)})` : `HTTP ${response.status}`;
      } catch (error) {
        markerNote = `error: ${error.message}`;
      }
    }

    if (keyReady && markerReady) return true;

    const note = `keyLocation=${keyNote}; deploy=${markerNote}`;
    if (note !== lastNote) {
      console.log(`等待生产环境上线（${DEPLOY_SHA || '仅检查 key 文件'}）：${note}`);
      lastNote = note;
    }
    if (Date.now() >= deadline) return false;
    await sleep(POLL_MS);
  }
}

async function main() {
  let localKeyFile = '';
  try {
    localKeyFile = (await readFile(resolve(process.cwd(), 'dist', `${KEY}.txt`), 'utf8')).trim();
  } catch {
    // 下面的失败提示会说明缺少 key 文件。
  }
  if (localKeyFile !== KEY) {
    fail(`构建产物 dist/${KEY}.txt 缺失或内容不等于脚本中的公开 key，跳过 IndexNow（检查 public/${KEY}.txt）`);
    return;
  }

  const { urls: allUrls, totalLocs } = await readSitemapUrls();
  if (allUrls.length === 0) {
    fail(`dist/sitemap-0.xml 中没有可提交的 ${HOST} URL（sitemap loc 总数 ${totalLocs}），跳过 IndexNow`);
    return;
  }
  if (allUrls.length > MAX_URLS) {
    warn(`sitemap 有 ${allUrls.length} 个 URL，超过 IndexNow 单次上限 ${MAX_URLS}，仅提交前 ${MAX_URLS} 个`);
  }
  const urlList = allUrls.slice(0, MAX_URLS);

  if (!(await isProductionLive())) {
    fail(
      `公网在 ${WAIT_SECONDS}s 内未就绪（keyLocation=${KEY_LOCATION}${DEPLOY_SHA ? `，deploy-sha=${DEPLOY_SHA}` : ''}），跳过本次 IndexNow 提交；部署不受影响`,
    );
    return;
  }

  let response;
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    fail(`IndexNow 请求异常：${error.message}`);
    return;
  }

  const responseBody = (await response.text()).slice(0, 500).trim();
  if (response.status === 200 || response.status === 202) {
    console.log(
      `IndexNow accepted: HTTP ${response.status}; submitted ${urlList.length} URLs (sitemap locs ${totalLocs}); keyLocation=${KEY_LOCATION}`,
    );
    if (responseBody) console.log(`IndexNow response: ${responseBody}`);
    return;
  }
  fail(`IndexNow 提交失败：HTTP ${response.status}${responseBody ? ` — ${responseBody}` : ''}`);
}

try {
  await main();
} catch (error) {
  fail(`IndexNow 脚本异常：${error instanceof Error ? error.message : String(error)}`);
}
