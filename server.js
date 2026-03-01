import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import diskRouter from './routes/disk.js';
import scanRouter from './routes/scan.js';
import cleanRouter from './routes/clean.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

// Make wss available to routers
app.set('wss', wss);

app.use(express.json({ limit: '10mb' }));
app.use(express.static(join(__dirname, 'public')));

// API routes
app.use('/api/disk', diskRouter);
app.use('/api/scan', scanRouter);
app.use('/api/clean', cleanRouter);

// WebSocket - broadcast helper
export function broadcast(wss, data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(msg);
  });
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'connected', message: 'WebSocket 已连接' }));
});

const PORT = 3399;
server.listen(PORT, () => {
  console.log(`\n🧹 C盘清理工具已启动！`);
  console.log(`👉 请在浏览器打开: http://localhost:${PORT}\n`);
});
