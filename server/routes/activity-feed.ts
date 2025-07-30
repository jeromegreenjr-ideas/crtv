import { Router } from 'express';
import { activityFeedService } from '../services/activity-feed-service';
import { requireAuth } from '../auth-v2';

const router = Router();

// Get activity feed
router.get('/api/activity-feed', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    const type = req.query.type ? (req.query.type as string).split(',') : undefined;
    const global = req.query.global === 'true';

    const options: any = {
      userId: global ? undefined : userId,
      limit,
      offset,
      type,
    };

    if (req.query.startDate && req.query.endDate) {
      options.dateRange = {
        start: new Date(req.query.startDate as string),
        end: new Date(req.query.endDate as string),
      };
    }

    const result = await activityFeedService.getActivityFeed(options);

    res.json(result);
  } catch (error) {
    console.error('Error fetching activity feed:', error);
    res.status(500).json({ message: 'Failed to fetch activity feed' });
  }
});

// Get activity summary
router.get('/api/activity-feed/summary', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const days = parseInt(req.query.days as string) || 7;

    const summary = await activityFeedService.getActivitySummary(userId, days);

    res.json(summary);
  } catch (error) {
    console.error('Error fetching activity summary:', error);
    res.status(500).json({ message: 'Failed to fetch activity summary' });
  }
});

export default router;