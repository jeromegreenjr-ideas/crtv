import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MessageCircle, 
  Bell, 
  Send, 
  Clock, 
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Eye,
  MessageSquare,
  Users,
  Lightbulb,
  FileText
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";

interface NotificationThread {
  id: number;
  type: 'task' | 'project' | 'idea' | 'comment';
  title: string;
  description: string;
  entityId: number;
  entityTitle: string;
  status: 'unread' | 'read' | 'replied';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    role: string;
  };
  threadCount: number;
  lastReply?: {
    message: string;
    createdAt: string;
    createdBy: string;
  };
}

interface ThreadReply {
  id: number;
  threadId: number;
  message: string;
  createdAt: string;
  createdBy: {
    id: string;
    name: string;
    role: string;
  };
}

const typeIcons = {
  task: CheckCircle,
  project: FileText,
  idea: Lightbulb,
  comment: MessageSquare,
};

const typeColors = {
  task: "bg-blue-100 text-blue-800",
  project: "bg-purple-100 text-purple-800",
  idea: "bg-green-100 text-green-800",
  comment: "bg-gray-100 text-gray-800",
};

const priorityColors = {
  low: "bg-gray-100 text-gray-700",
  medium: "bg-yellow-100 text-yellow-700",
  high: "bg-red-100 text-red-700",
};

function NotificationCard({ 
  thread, 
  onSelect 
}: { 
  thread: NotificationThread; 
  onSelect: (thread: NotificationThread) => void;
}) {
  const Icon = typeIcons[thread.type];
  
  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-md ${
        thread.status === 'unread' ? 'border-primary/50 bg-primary/5' : ''
      }`}
      onClick={() => onSelect(thread)}
    >
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className={`p-2 rounded-lg ${typeColors[thread.type]}`}>
            <Icon className="h-4 w-4" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h4 className="font-medium text-sm text-gray-900 line-clamp-1">
                  {thread.title}
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  {thread.type === 'task' ? 'Task' : 
                   thread.type === 'project' ? 'Project' : 
                   thread.type === 'idea' ? 'Idea' : 'Comment'}: {thread.entityTitle}
                </p>
              </div>
              <Badge className={`text-xs ${priorityColors[thread.priority]}`}>
                {thread.priority}
              </Badge>
            </div>
            
            <p className="text-sm text-gray-600 line-clamp-2 mb-3">
              {thread.description}
            </p>
            
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-4 text-gray-500">
                <div className="flex items-center space-x-1">
                  <Clock className="h-3 w-3" />
                  <span>{formatDistanceToNow(new Date(thread.createdAt), { addSuffix: true })}</span>
                </div>
                {thread.threadCount > 0 && (
                  <div className="flex items-center space-x-1">
                    <MessageCircle className="h-3 w-3" />
                    <span>{thread.threadCount} replies</span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                {thread.status === 'unread' && (
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                )}
                <ArrowRight className="h-3 w-3 text-gray-400" />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ThreadView({ 
  thread, 
  onClose,
  onReply
}: { 
  thread: NotificationThread; 
  onClose: () => void;
  onReply: (message: string) => void;
}) {
  const [replyMessage, setReplyMessage] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const { user } = useAuth();
  
  // Mock thread replies - in real app, fetch from API
  const replies: ThreadReply[] = [
    {
      id: 1,
      threadId: thread.id,
      message: "I'll take a look at this right away.",
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      createdBy: {
        id: "user2",
        name: "Jane Smith",
        role: "project_manager"
      }
    }
  ];
  
  const handleReply = () => {
    if (replyMessage.trim()) {
      onReply(replyMessage);
      setReplyMessage("");
      setIsReplying(false);
    }
  };
  
  const Icon = typeIcons[thread.type];
  
  return (
    <div className="h-full flex flex-col">
      {/* Thread Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-start space-x-3">
            <div className={`p-2 rounded-lg ${typeColors[thread.type]}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{thread.title}</h3>
              <p className="text-sm text-gray-500 mt-1">
                {thread.type === 'task' ? 'Task' : 
                 thread.type === 'project' ? 'Project' : 
                 thread.type === 'idea' ? 'Idea' : 'Comment'}: {thread.entityTitle}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>
        
        <div className="flex items-center space-x-4 text-sm">
          <Badge className={`${priorityColors[thread.priority]}`}>
            {thread.priority} priority
          </Badge>
          <Link href={`/${thread.type}-details/${thread.entityId}`}>
            <a className="text-primary hover:underline flex items-center space-x-1">
              <Eye className="h-3 w-3" />
              <span>View {thread.type}</span>
            </a>
          </Link>
        </div>
      </div>
      
      {/* Thread Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {/* Original Message */}
          <div className="flex items-start space-x-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">
                {thread.createdBy.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-medium text-sm">{thread.createdBy.name}</span>
                <span className="text-xs text-gray-500">
                  {formatDistanceToNow(new Date(thread.createdAt), { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm text-gray-700">{thread.description}</p>
            </div>
          </div>
          
          {/* Replies */}
          {replies.map((reply) => (
            <div key={reply.id} className="flex items-start space-x-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs">
                  {reply.createdBy.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="font-medium text-sm">{reply.createdBy.name}</span>
                  <span className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm text-gray-700">{reply.message}</p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      
      {/* Reply Section */}
      <div className="p-4 border-t border-gray-200">
        {isReplying ? (
          <div className="space-y-3">
            <Textarea
              placeholder="Type your reply..."
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              className="min-h-[80px]"
              autoFocus
            />
            <div className="flex justify-end space-x-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  setIsReplying(false);
                  setReplyMessage("");
                }}
              >
                Cancel
              </Button>
              <Button 
                size="sm"
                onClick={handleReply}
                disabled={!replyMessage.trim()}
              >
                <Send className="h-3 w-3 mr-1" />
                Send Reply
              </Button>
            </div>
          </div>
        ) : (
          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => setIsReplying(true)}
          >
            <MessageCircle className="h-4 w-4 mr-2" />
            Reply to thread
          </Button>
        )}
      </div>
    </div>
  );
}

export default function Communication() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedThread, setSelectedThread] = useState<NotificationThread | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  
  // Mock data - in real app, fetch from API
  const mockThreads: NotificationThread[] = [
    {
      id: 1,
      type: 'task',
      title: 'Review needed for UI mockups',
      description: 'The latest UI mockups for the dashboard redesign are ready for review. Please provide feedback by EOD.',
      entityId: 123,
      entityTitle: 'Dashboard Redesign',
      status: 'unread',
      priority: 'high',
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      updatedAt: new Date(Date.now() - 7200000).toISOString(),
      createdBy: {
        id: 'user1',
        name: 'John Doe',
        role: 'director'
      },
      threadCount: 3,
      lastReply: {
        message: 'Looks good overall, just a few minor tweaks needed.',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        createdBy: 'Jane Smith'
      }
    },
    {
      id: 2,
      type: 'project',
      title: 'Project kickoff meeting scheduled',
      description: 'The kickoff meeting for the new mobile app project has been scheduled for next Monday at 10 AM.',
      entityId: 456,
      entityTitle: 'Mobile App Development',
      status: 'read',
      priority: 'medium',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
      createdBy: {
        id: 'user2',
        name: 'Jane Smith',
        role: 'project_manager'
      },
      threadCount: 5,
    },
    {
      id: 3,
      type: 'idea',
      title: 'New feature suggestion received',
      description: 'A stakeholder has submitted a new feature idea for AI-powered content recommendations.',
      entityId: 789,
      entityTitle: 'AI Content Recommendations',
      status: 'unread',
      priority: 'low',
      createdAt: new Date(Date.now() - 172800000).toISOString(),
      updatedAt: new Date(Date.now() - 172800000).toISOString(),
      createdBy: {
        id: 'user3',
        name: 'Mike Johnson',
        role: 'source'
      },
      threadCount: 0,
    }
  ];
  
  const filteredThreads = mockThreads.filter(thread => {
    if (activeTab === "all") return true;
    if (activeTab === "unread") return thread.status === "unread";
    if (activeTab === "high-priority") return thread.priority === "high";
    return thread.type === activeTab;
  });
  
  const handleReply = (message: string) => {
    toast({
      title: "Reply sent",
      description: "Your reply has been sent successfully.",
    });
    // In real app, send reply via API
  };
  
  const stats = {
    total: mockThreads.length,
    unread: mockThreads.filter(t => t.status === 'unread').length,
    highPriority: mockThreads.filter(t => t.priority === 'high').length,
  };
  
  return (
    <div className="container-grid responsive-padding">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Communication Center</h1>
          <p className="text-gray-600">Manage notifications, comments, and project updates in one place</p>
        </div>
        
        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Messages</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
                <div className="p-3 bg-gray-100 rounded-lg">
                  <MessageCircle className="h-5 w-5 text-gray-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Unread</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.unread}</p>
                </div>
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Bell className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">High Priority</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.highPriority}</p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Thread List */}
          <div className="lg:col-span-2">
            <Card className="h-[calc(100vh-24rem)]">
              <CardHeader className="pb-3">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid grid-cols-6 w-full">
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="unread">Unread</TabsTrigger>
                    <TabsTrigger value="high-priority">High</TabsTrigger>
                    <TabsTrigger value="task">Tasks</TabsTrigger>
                    <TabsTrigger value="project">Projects</TabsTrigger>
                    <TabsTrigger value="idea">Ideas</TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent className="p-4">
                <ScrollArea className="h-[calc(100%-4rem)] pr-4">
                  <div className="space-y-3">
                    {filteredThreads.length > 0 ? (
                      filteredThreads.map((thread) => (
                        <NotificationCard
                          key={thread.id}
                          thread={thread}
                          onSelect={setSelectedThread}
                        />
                      ))
                    ) : (
                      <div className="text-center py-12">
                        <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">No messages found</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
          
          {/* Thread Detail */}
          <div className="lg:col-span-1">
            <Card className="h-[calc(100vh-24rem)]">
              {selectedThread ? (
                <ThreadView
                  thread={selectedThread}
                  onClose={() => setSelectedThread(null)}
                  onReply={handleReply}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-center p-8">
                  <div>
                    <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-sm">
                      Select a message to view details and reply
                    </p>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}