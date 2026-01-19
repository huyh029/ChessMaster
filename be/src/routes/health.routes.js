import express from 'express';

const router = express.Router();

// Simple health check endpoint
router.get('/', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'chess-master-backend'
  });
});

export default router;