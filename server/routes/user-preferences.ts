import { Router } from 'express';
import { requireAuth } from '../auth-v2';
import { storage } from '../storage-v2';

const router = Router();

interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: 'en' | 'es' | 'fr' | 'de';
  timezone: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  soundEnabled: boolean;
  weeklyDigest: boolean;
  projectUpdates: boolean;
  taskAssignments: boolean;
  comments: boolean;
  mentions: boolean;
  marketing: boolean;
  twoFactorEnabled: boolean;
  profileVisibility: 'public' | 'team' | 'private';
  activityVisible: boolean;
  onlineStatus: boolean;
}

// Default preferences
const defaultPreferences: UserPreferences = {
  theme: 'system',
  language: 'en',
  timezone: 'UTC',
  emailNotifications: true,
  pushNotifications: true,
  soundEnabled: false,
  weeklyDigest: false,
  projectUpdates: true,
  taskAssignments: true,
  comments: true,
  mentions: true,
  marketing: false,
  twoFactorEnabled: false,
  profileVisibility: 'team',
  activityVisible: true,
  onlineStatus: true,
};

// Get user preferences
router.get('/api/user/preferences', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    
    // Try to get preferences from storage
    let preferences = await storage.getUserPreferences(userId);
    
    // If no preferences exist, return defaults
    if (!preferences) {
      preferences = defaultPreferences;
    }
    
    res.json(preferences);
  } catch (error) {
    console.error('Error fetching user preferences:', error);
    // Return defaults on error
    res.json(defaultPreferences);
  }
});

// Update user preferences
router.patch('/api/user/preferences', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const updates = req.body;
    
    // Validate preference keys
    const validKeys = Object.keys(defaultPreferences);
    const invalidKeys = Object.keys(updates).filter(key => !validKeys.includes(key));
    
    if (invalidKeys.length > 0) {
      return res.status(400).json({ 
        message: `Invalid preference keys: ${invalidKeys.join(', ')}` 
      });
    }
    
    // Get current preferences
    let currentPreferences = await storage.getUserPreferences(userId);
    if (!currentPreferences) {
      currentPreferences = defaultPreferences;
    }
    
    // Merge updates with current preferences
    const updatedPreferences = { ...currentPreferences, ...updates };
    
    // Save to storage
    await storage.updateUserPreferences(userId, updatedPreferences);
    
    res.json(updatedPreferences);
  } catch (error) {
    console.error('Error updating user preferences:', error);
    res.status(500).json({ message: 'Failed to update preferences' });
  }
});

// Reset preferences to defaults
router.post('/api/user/preferences/reset', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    
    await storage.updateUserPreferences(userId, defaultPreferences);
    
    res.json({
      message: 'Preferences reset to defaults',
      preferences: defaultPreferences
    });
  } catch (error) {
    console.error('Error resetting user preferences:', error);
    res.status(500).json({ message: 'Failed to reset preferences' });
  }
});

// Get user activity feed
router.get('/api/user/activity', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    
    // Get user's recent activity
    const activities = await storage.getUserActivity(userId, limit, offset);
    
    res.json({
      activities,
      hasMore: activities.length === limit
    });
  } catch (error) {
    console.error('Error fetching user activity:', error);
    res.status(500).json({ message: 'Failed to fetch activity' });
  }
});

// Change password
router.post('/api/auth/change-password', requireAuth, async (req: any, res) => {
  try {
    const userId = req.session.userId;
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        message: 'Current password and new password are required' 
      });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({ 
        message: 'New password must be at least 8 characters long' 
      });
    }
    
    // Get user
    const user = await storage.getUser(userId);
    if (!user || !user.passwordHash) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify current password
    const { comparePasswords, hashPassword } = await import('../auth-v2');
    const isCurrentPasswordValid = await comparePasswords(currentPassword, user.passwordHash);
    
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);
    
    // Update password
    await storage.updateUserPassword(userId, newPasswordHash);
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ message: 'Failed to change password' });
  }
});

export default router;