import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from './useAuth';

interface NotificationData {
  id: string;
  userId: number;
  type: 'project_update' | 'task_assigned' | 'comment_added' | 'status_change' | 'system_alert';
  title: string;
  message: string;
  metadata?: Record<string, any>;
  timestamp: Date;
  read: boolean;
}

interface NotificationPreferences {
  email: boolean;
  realTime: boolean;
  categories: string[];
  quietHours?: {
    start: string;
    end: string;
  };
}

interface NotificationsResponse {
  notifications: NotificationData[];
  unreadCount: number;
  hasMore: boolean;
}

export function useNotifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  
  // Fetch notifications
  const { data: notificationsData, isLoading } = useQuery<NotificationsResponse>({
    queryKey: ['/api/notifications'],
    enabled: !!user,
    refetchInterval: 30000, // Fallback polling every 30s
  });

  // Fetch preferences
  const { data: preferences } = useQuery<NotificationPreferences>({
    queryKey: ['/api/notifications/preferences'],
    enabled: !!user,
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: async (newPreferences: NotificationPreferences) => {
      await apiRequest('PATCH', '/api/notifications/preferences', newPreferences);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/preferences'] });
    },
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      await apiRequest('PATCH', `/api/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
  });

  // Test notification mutation
  const testNotificationMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/notifications/test');
    },
  });

  // WebSocket connection management
  const connectWebSocket = useCallback(() => {
    if (!user || wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        
        // Authenticate with user ID
        ws.send(JSON.stringify({
          type: 'auth',
          userId: user.id
        }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'notification') {
            // Add new notification to cache
            queryClient.setQueryData(['/api/notifications'], (oldData: NotificationsResponse | undefined) => {
              if (!oldData) return oldData;
              
              return {
                ...oldData,
                notifications: [data.data, ...oldData.notifications],
                unreadCount: oldData.unreadCount + 1
              };
            });

            // Show browser notification if permitted
            if (Notification.permission === 'granted' && preferences?.realTime) {
              new Notification(data.data.title, {
                body: data.data.message,
                icon: '/favicon.ico',
                tag: data.data.id
              });
            }
          } else if (data.type === 'auth_success') {
            console.log('WebSocket authentication successful');
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        
        // Attempt reconnection after 5 seconds
        setTimeout(connectWebSocket, 5000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      };
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
    }
  }, [user, queryClient, preferences]);

  // Request notification permission
  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return Notification.permission === 'granted';
  }, []);

  // Initialize WebSocket connection
  useEffect(() => {
    if (user && preferences?.realTime) {
      connectWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user, preferences?.realTime, connectWebSocket]);

  // Disconnect WebSocket when component unmounts
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    notifications: notificationsData?.notifications || [],
    unreadCount: notificationsData?.unreadCount || 0,
    hasMore: notificationsData?.hasMore || false,
    preferences,
    isLoading,
    isConnected,
    
    // Actions
    markAsRead: markAsReadMutation.mutate,
    updatePreferences: updatePreferencesMutation.mutate,
    testNotification: testNotificationMutation.mutate,
    requestNotificationPermission,
    
    // Loading states
    isMarkingAsRead: markAsReadMutation.isPending,
    isUpdatingPreferences: updatePreferencesMutation.isPending,
    isSendingTest: testNotificationMutation.isPending,
  };
}