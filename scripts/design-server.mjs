// 只提供设计视图和设计文档的本地只读服务；开发模式下附带自动刷新。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const routes = new Map([
  ['/', 'design.html'],
  ['/index.html', 'design.html'],
  ['/design.html', 'design.html'],
  ['/design.md', 'design.md'],
]);

const reloadScript = `<script>
(() => {
  if (!('EventSource' in window)) return;
  const source = new EventSource('/__reload');
  source.addEventListener('reload', () => location.reload());
})();
</script>`;

export function startDesignServer({ root, port = 8123, host = '127.0.0.1', liveReload = false }) {
  const clients = new Set();

  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url ?? '/', `http://${host}`).pathname;

    if (liveReload && pathname === '/__reload') {
      response.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive',
      });
      response.write('retry: 1000\n\n');
      clients.add(response);
      response.on('close', () => clients.delete(response));
      response.on('error', () => clients.delete(response));
      return;
    }

    const filename = routes.get(pathname);
    if (!filename) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }

    try {
      let body = await readFile(resolve(root, filename), 'utf8');
      if (liveReload && filename === 'design.html') {
        body = body.includes('</body>')
          ? body.replace('</body>', `${reloadScript}\n</body>`)
          : `${body}\n${reloadScript}`;
      }
      response.writeHead(200, {
        'content-type': filename.endsWith('.md')
          ? 'text/plain; charset=utf-8'
          : 'text/html; charset=utf-8',
        'cache-control': 'no-store',
      });
      response.end(body);
    } catch {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end(`${filename} 不存在，请先运行 npm run build`);
    }
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[design] 端口 ${port} 已被占用，可用 PORT=其他端口 重试`);
      process.exit(1);
    }
    throw error;
  });

  server.listen(port, host, () => {
    console.log(`[design] http://${host}:${port}/`);
  });

  return {
    server,
    reload() {
      for (const response of [...clients]) {
        try {
          response.write('event: reload\ndata: reload\n\n');
        } catch {
          clients.delete(response);
        }
      }
    },
  };
}
