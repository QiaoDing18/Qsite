#!/usr/bin/env node
/**
 * 统一构建 + 部署脚本
 *
 * 用法：
 *   node scripts/deploy.mjs                  构建全部应用并推送到 GitHub Pages
 *   node scripts/deploy.mjs --only=qodo      只构建并部署 qodo（可逗号分隔多个）
 *   node scripts/deploy.mjs --no-push        只构建，不推送（产物在 dist/）
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apps, defaultRedirect, pagesRepo, pagesBranch, siteOrigin, gitUser } from './apps.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');

const args = process.argv.slice(2);
const noPush = args.includes('--no-push');
const onlyArg = args.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.split('=')[1].split(',').map((s) => s.trim()) : null;

const targets = apps.filter((a) => !only || only.includes(a.name));
if (targets.length === 0) {
  console.error(`没有匹配的应用。可用: ${apps.map((a) => a.name).join(', ')}`);
  process.exit(1);
}

function run(cmd, cmdArgs, cwd) {
  console.log(`\n>>> ${cmd} ${cmdArgs.join(' ')}`);
  const r = spawnSync(cmd, cmdArgs, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  return r.status ?? 1;
}

function runOrExit(cmd, cmdArgs, cwd) {
  const status = run(cmd, cmdArgs, cwd);
  if (status !== 0) {
    console.error(`\n命令执行失败（exit ${status}）：${cmd} ${cmdArgs.join(' ')}`);
    process.exit(status);
  }
}

// 部分子项目存在 peerDependencies 冲突（如 react-json-view），安装失败时降级重试
function installDeps(appDir) {
  const status = run('npm', ['install'], appDir);
  if (status !== 0) {
    console.log('npm install 失败，使用 --legacy-peer-deps 重试...');
    runOrExit('npm', ['install', '--legacy-peer-deps'], appDir);
  }
}

// ---------- 1. 逐个构建子项目 ----------
for (const app of targets) {
  const appDir = path.join(rootDir, app.dir);
  const outDir = path.join(distDir, app.name);

  if (!fs.existsSync(appDir)) {
    console.error(`[${app.name}] 目录不存在: ${appDir}`);
    process.exit(1);
  }
  if (!fs.existsSync(path.join(appDir, 'node_modules'))) {
    console.log(`[${app.name}] node_modules 不存在，先安装依赖...`);
    installDeps(appDir);
  }

  // 用 CLI 参数覆盖 vite 配置的 base 和 outDir，子项目代码零改动
  console.log(`[${app.name}] 构建中（base=/${app.name}/）...`);
  runOrExit(
    'npm',
    ['run', 'build', '--', '--base', `/${app.name}/`, '--outDir', outDir, '--emptyOutDir'],
    appDir,
  );
}

// ---------- 2. 生成站点级文件 ----------
fs.mkdirSync(distDir, { recursive: true });

// 根路径重定向页 + 404 兜底（GitHub Pages 对不存在的路径会返回 404.html）
const redirectHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="refresh" content="0; url=${defaultRedirect}" />
  <link rel="canonical" href="${defaultRedirect}" />
  <title>Redirecting...</title>
</head>
<body>
  <p>正在跳转到 <a href="${defaultRedirect}">${defaultRedirect}</a> ...</p>
</body>
</html>
`;
fs.writeFileSync(path.join(distDir, 'index.html'), redirectHtml);
fs.writeFileSync(path.join(distDir, '404.html'), redirectHtml);

// 关闭 Jekyll 处理，保证下划线开头的文件也能被访问
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

console.log(`\n构建完成，产物目录: ${distDir}`);
for (const app of targets) {
  console.log(`  - /${app.name}/  （来自 ${app.dir}）`);
}

// ---------- 3. 推送到 GitHub Pages 仓库 ----------
if (noPush) {
  console.log('\n--no-push 模式，跳过推送。');
  process.exit(0);
}

const { default: ghpages } = await import('gh-pages');
await new Promise((resolve, reject) => {
  ghpages.publish(
    distDir,
    {
      branch: pagesBranch,
      repo: pagesRepo,
      user: gitUser, // 部署提交使用 GitHub 身份，不读本机 git config
      message: `deploy: ${targets.map((t) => t.name).join(', ')} @ ${new Date().toISOString()}`,
      dotfiles: true, // 确保 .nojekyll 被推送
    },
    (err) => (err ? reject(err) : resolve()),
  );
});

console.log(`\n部署成功 🚀  ${pagesRepo} (${pagesBranch})`);
for (const app of targets) {
  console.log(`  ${siteOrigin}/${app.name}/`);
}
