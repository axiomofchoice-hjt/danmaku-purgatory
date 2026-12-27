#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDesignServer } from './design-server.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const buildScript = resolve(root, 'scripts/build-design-page.mjs');
const port = Number(process.env.PORT) || 8123;

const { reload } = startDesignServer({ root, port, liveReload: true });

let timer;
function build() {
  const result = spawnSync(process.execPath, [buildScript], { stdio: 'inherit' });
  if (result.status !== 0) {
    console.error('[design] 构建失败');
    return;
  }
  reload();
}

function scheduleBuild() {
  clearTimeout(timer);
  timer = setTimeout(build, 60);
}

build();
watch(root, (_event, filename) => {
  if (filename === 'design.md') scheduleBuild();
});

console.log('[design] 正在监听 design.md，改动后自动重新生成并刷新页面');
