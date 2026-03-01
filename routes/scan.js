import express from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { broadcast } from '../server.js';

const router = express.Router();

// Helper: get all files recursively with size
async function getFilesRecursive(dir, files = [], maxDepth = 3, currentDepth = 0) {
  if (currentDepth > maxDepth) return files;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    try {
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        await getFilesRecursive(fullPath, files, maxDepth, currentDepth + 1);
      } else {
        const stat = await fs.stat(fullPath);
        files.push({ path: fullPath, size: stat.size, mtime: stat.mtime });
      }
    } catch {
      // skip inaccessible files
    }
  }
  return files;
}

// Helper: format bytes
function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

// Scan categories
const SCAN_TARGETS = {
  wintemp: {
    label: 'Windows 临时文件',
    dirs: ['C:\\Windows\\Temp'],
  },
  usertemp: {
    label: '用户临时文件',
    dirs: [os.tmpdir(), path.join(os.homedir(), 'AppData', 'Local', 'Temp')],
  },
  chrome: {
    label: 'Chrome 缓存',
    dirs: [
      path.join(os.homedir(), 'AppData', 'Local', 'Google', 'Chrome', 'User Data', 'Default', 'Cache'),
      path.join(os.homedir(), 'AppData', 'Local', 'Google', 'Chrome', 'User Data', 'Default', 'Code Cache'),
    ],
  },
  edge: {
    label: 'Edge 缓存',
    dirs: [
      path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'Edge', 'User Data', 'Default', 'Cache'),
      path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'Edge', 'User Data', 'Default', 'Code Cache'),
    ],
  },
  firefox: {
    label: 'Firefox 缓存',
    dirs: [
      path.join(os.homedir(), 'AppData', 'Local', 'Mozilla', 'Firefox', 'Profiles'),
    ],
  },
  wupdate: {
    label: 'Windows Update 缓存',
    dirs: ['C:\\Windows\\SoftwareDistribution\\Download'],
  },
  logs: {
    label: '系统日志文件',
    dirs: ['C:\\Windows\\Logs', 'C:\\Windows\\debug'],
  },
  prefetch: {
    label: '预读取文件 (Prefetch)',
    dirs: ['C:\\Windows\\Prefetch'],
  },
  thumbcache: {
    label: '缩略图缓存',
    dirs: [
      path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'Windows', 'Explorer'),
    ],
  },
};

// POST /api/scan  body: { type: 'wintemp' }
router.post('/', async (req, res) => {
  const { type } = req.body;
  const wss = req.app.get('wss');

  if (type === 'largefile') {
    return scanLargeFiles(req, res, wss);
  }

  const target = SCAN_TARGETS[type];
  if (!target) {
    return res.status(400).json({ error: '未知扫描类型' });
  }

  broadcast(wss, { type: 'progress', message: `开始扫描: ${target.label}...`, percent: 0 });

  const allFiles = [];
  for (const dir of target.dirs) {
    broadcast(wss, { type: 'progress', message: `扫描目录: ${dir}`, percent: 10 });
    await getFilesRecursive(dir, allFiles, 3);
  }

  const totalSize = allFiles.reduce((sum, f) => sum + f.size, 0);

  broadcast(wss, {
    type: 'progress',
    message: `扫描完成，找到 ${allFiles.length} 个文件，共 ${formatSize(totalSize)}`,
    percent: 100,
  });

  res.json({
    type,
    label: target.label,
    files: allFiles.map(f => ({
      path: f.path,
      size: f.size,
      sizeFormatted: formatSize(f.size),
      mtime: f.mtime,
    })),
    totalSize,
    totalSizeFormatted: formatSize(totalSize),
    count: allFiles.length,
  });
});

// GET /api/scan/types
router.get('/types', (req, res) => {
  const types = Object.entries(SCAN_TARGETS).map(([key, val]) => ({
    key,
    label: val.label,
  }));
  types.push({ key: 'largefile', label: '大文件 (>50MB)' });
  res.json(types);
});

// Large file scanner
async function scanLargeFiles(req, res, wss) {
  const MIN_SIZE = 50 * 1024 * 1024; // 50 MB
  const SCAN_DIRS = [
    path.join(os.homedir(), 'Downloads'),
    path.join(os.homedir(), 'Desktop'),
    path.join(os.homedir(), 'Documents'),
    path.join(os.homedir(), 'Videos'),
    path.join(os.homedir(), 'AppData', 'Local'),
    'C:\\Program Files',
    'C:\\Program Files (x86)',
  ];

  broadcast(wss, { type: 'progress', message: '开始扫描大文件...', percent: 0 });

  const allFiles = [];
  let count = 0;
  for (const dir of SCAN_DIRS) {
    broadcast(wss, { type: 'progress', message: `扫描: ${dir}`, percent: Math.min(90, count * 15) });
    count++;
    await getFilesRecursive(dir, allFiles, 4);
  }

  const largeFiles = allFiles.filter(f => f.size >= MIN_SIZE);
  largeFiles.sort((a, b) => b.size - a.size);

  const totalSize = largeFiles.reduce((sum, f) => sum + f.size, 0);

  broadcast(wss, {
    type: 'progress',
    message: `找到 ${largeFiles.length} 个大文件，共 ${formatSize(totalSize)}`,
    percent: 100,
  });

  res.json({
    type: 'largefile',
    label: '大文件 (>50MB)',
    files: largeFiles.map(f => ({
      path: f.path,
      size: f.size,
      sizeFormatted: formatSize(f.size),
      mtime: f.mtime,
    })),
    totalSize,
    totalSizeFormatted: formatSize(totalSize),
    count: largeFiles.length,
  });
}

export default router;
