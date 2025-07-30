import { Router } from 'express';
import { searchService } from '../services/search-service';
import { requireAuth } from '../auth-v2';

const router = Router();

// Global search endpoint
router.get('/api/search', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const query = req.query.q as string;

    if (!query || query.trim().length < 2) {
      return res.status(400).json({ message: 'Query must be at least 2 characters long' });
    }

    const options = {
      query: query.trim(),
      userId,
      limit: parseInt(req.query.limit as string) || 20,
      offset: parseInt(req.query.offset as string) || 0,
      types: req.query.types ? (req.query.types as string).split(',') : undefined,
      filters: {
        status: req.query.status as string,
        priority: req.query.priority as string,
        role: req.query.role as string,
        assigneeId: req.query.assigneeId ? parseInt(req.query.assigneeId as string) : undefined,
        projectId: req.query.projectId ? parseInt(req.query.projectId as string) : undefined,
      },
    };

    const results = await searchService.search(options);

    res.json(results);
  } catch (error) {
    console.error('Error performing search:', error);
    res.status(500).json({ message: 'Search failed' });
  }
});

// Quick search for autocomplete
router.get('/api/search/quick', requireAuth, async (req: any, res) => {
  try {
    const query = req.query.q as string;

    if (!query || query.trim().length < 2) {
      return res.json({ results: [] });
    }

    const results = await searchService.quickSearch(query.trim(), 5);

    res.json({ results });
  } catch (error) {
    console.error('Error performing quick search:', error);
    res.status(500).json({ message: 'Quick search failed' });
  }
});

export default router;