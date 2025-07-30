import { Router } from 'express';
import { notificationService, type NotificationPreferences } from '../services/notification-service';
import { requireAuth } from '../auth-v2';

const router = Router();

// Get user notifications
router.get('/api/notifications', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const notifications = await notificationService.getUserNotifications(userId, limit);
    const unreadCount = await notificationService.getUnreadCount(userId);

    res.json({
      notifications,
      unreadCount,
      hasMore: notifications.length === limit
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
});

// Mark notification as read
router.patch('/api/notifications/:id/read', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const notificationId = req.params.id;

    await notificationService.markAsRead(userId, notificationId);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Failed to mark notification as read' });
  }
});

// Get user notification preferences
router.get('/api/notifications/preferences', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const preferences = notificationService.getUserPreferences(userId);
    
    res.json(preferences);
  } catch (error) {
    console.error('Error fetching notification preferences:', error);
    res.status(500).json({ message: 'Failed to fetch preferences' });
  }
});

// Update user notification preferences
router.patch('/api/notifications/preferences', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const preferences: NotificationPreferences = req.body;

    // Validate preferences
    if (typeof preferences.email !== 'boolean' || 
        typeof preferences.realTime !== 'boolean' ||
        !Array.isArray(preferences.categories)) {
      return res.status(400).json({ message: 'Invalid preferences format' });
    }

    notificationService.setUserPreferences(userId, preferences);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    res.status(500).json({ message: 'Failed to update preferences' });
  }
});

// Test notification endpoint (development only)
router.post('/api/notifications/test', requireAuth, async (req: any, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ message: 'Not found' });
  }

  try {
    const userId = req.session.userId;
    
    await notificationService.sendNotification({
      userId,
      type: 'system_alert',
      title: 'Test Notification',
      message: 'This is a test notification to verify the system is working.',
      metadata: { test: true }
    });
    
    res.json({ success: true, message: 'Test notification sent' });
  } catch (error) {
    console.error('Error sending test notification:', error);
    res.status(500).json({ message: 'Failed to send test notification' });
  }
});

export default router;