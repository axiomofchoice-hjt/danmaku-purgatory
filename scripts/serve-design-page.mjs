#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDesignServer } from './design-server.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

if (!existsSync(resolve(root, 'design.html'))) {
  console.error('[design] design.html 不存在，请先运行 npm run build');
  process.exit(1);
}

startDesignServer({ root, port: Number(process.env.PORT) || 8123 });
