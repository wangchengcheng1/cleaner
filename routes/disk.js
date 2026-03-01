import express from 'express';
import si from 'systeminformation';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const fsData = await si.fsSize();
    // Find the C: drive
    const cDrive = fsData.find(d =>
      d.mount === 'C:' || d.mount === 'C:\\' || d.fs?.startsWith('C:')
    ) || fsData[0];

    if (!cDrive) {
      return res.status(404).json({ error: '找不到 C 盘信息' });
    }

    const total = cDrive.size;
    const used = cDrive.used;
    const free = total - used;

    res.json({
      total: total,
      used: used,
      free: free,
      totalGB: (total / 1e9).toFixed(1),
      usedGB: (used / 1e9).toFixed(1),
      freeGB: (free / 1e9).toFixed(1),
      usedPercent: ((used / total) * 100).toFixed(1),
    });
  } catch (err) {
    console.error('磁盘信息获取失败:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
