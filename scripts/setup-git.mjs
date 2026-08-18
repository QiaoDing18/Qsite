#!/usr/bin/env node
/**
 * 一键初始化 git 仓库
 *
 * 为 Qsite 根目录和 apps.mjs 中注册的每个子项目：
 *   1. git init（默认分支 main，已是仓库则跳过）
 *   2. 设置仓库级提交身份（user.name / user.email，取自 apps.mjs 的 gitUser）
 *
 * 用法：
 *   node scripts/setup-git.mjs
 *   或 npm run setup:git
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apps, gitUser } from './apps.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 根目录 + 所有子项目
const repos = [
  { label: 'qsite (root)', dir: rootDir },
  ...apps.map((a) => ({ label: a.name, dir: path.join(rootDir, a.dir) })),
];

function run(cmd, cmdArgs, cwd) {
  const r = spawnSync(cmd, cmdArgs, { cwd, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`命令失败: ${cmd} ${cmdArgs.join(' ')} (cwd: ${cwd})`);
    process.exit(r.status ?? 1);
  }
}

for (const repo of repos) {
  if (!fs.existsSync(repo.dir)) {
    console.log(`[${repo.label}] 目录不存在，跳过: ${repo.dir}`);
    continue;
  }

  if (fs.existsSync(path.join(repo.dir, '.git'))) {
    console.log(`[${repo.label}] 已是 git 仓库，跳过 init`);
  } else {
    console.log(`[${repo.label}] git init (默认分支 main)...`);
    run('git', ['init', '-b', 'main'], repo.dir);
  }

  // 只写当前仓库的 .git/config，不影响全局配置
  run('git', ['config', 'user.name', gitUser.name], repo.dir);
  run('git', ['config', 'user.email', gitUser.email], repo.dir);
  console.log(`[${repo.label}] 提交身份: ${gitUser.name} <${gitUser.email}>\n`);
}

console.log('全部完成 ✅');
console.log('提示：子项目是独立仓库，根目录仓库已通过 .gitignore 忽略子项目目录，互不干扰。');
