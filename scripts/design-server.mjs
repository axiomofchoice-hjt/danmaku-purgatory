// 只提供设计视图和设计文档的本地只读服务。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const routes = new Map([
  ['/', 'design.html'],
  ['/index.html', 'design.html'],
  ['/design.html', 'design.html'],
  ['/design.md', 'design.md'],
]);

export function startDesignServer({ root, port = 8123, host = '127.0.0.1' }) {
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url ?? '/', `http://${host}`).pathname;
    const filename = routes.get(pathname);

    if (!filename) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }

    try {
      const body = await readFile(resolve(root, filename));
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

  return server;
}
