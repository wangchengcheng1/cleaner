import express from 'express';
import trash from 'trash';
import { broadcast } from '../server.js';

const router = express.Router();

// POST /api/clean  body: { paths: ['C:\\...', 'C:\\...'] }
router.post('/', async (req, res) => {
  const { paths } = req.body;
  const wss = req.app.get('wss');

  if (!Array.isArray(paths) || paths.length === 0) {
    return res.status(400).json({ error: 'No file paths provided' });
  }

  let successCount = 0;
  let failedCount  = 0;
  const successPaths = [];
  const failedDetails = [];

  // Process one-by-one for reliable per-file feedback
  // (batch mode can mask individual failures and produces huge responses)
  for (let i = 0; i < paths.length; i++) {
    const p = paths[i];

    // Broadcast real-time progress every 10 files
    if (i % 10 === 0) {
      broadcast(wss, {
        type: 'progress',
        message: `Moving to Recycle Bin... (${i}/${paths.length})`,
        percent: Math.round((i / paths.length) * 100),
      });
    }

    try {
      await trash([p]);
      successPaths.push(p);
      successCount++;
    } catch (e) {
      failedCount++;
      failedDetails.push({ path: p, error: e.message });
      // Log first few failures for diagnostics
      if (failedDetails.length <= 5) {
        console.warn(`[trash] failed: ${p} — ${e.message}`);
      }
    }
  }

  broadcast(wss, {
    type: 'progress',
    message: `Done. ${successCount} moved, ${failedCount} skipped.`,
    percent: 100,
  });

  // Only return the success paths so the frontend can remove them from the list
  // (don't return failed paths to keep the response small)
  res.json({
    successCount,
    failedCount,
    success: successPaths,    // needed to remove files from UI list
    // first 10 failures for display only
    failedSample: failedDetails.slice(0, 10).map(f => ({
      name: f.path.split(/[\\/]/).pop(),
      error: f.error,
    })),
  });
});

export default router;
