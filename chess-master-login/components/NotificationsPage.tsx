import React, { useEffect, useState } from 'react';
import Layout from './Layout';
import Avatar from './Avatar';
import { notificationApi } from '../utils/api';

type ViewState =
  | 'login'
  | 'game'
  | 'active-game'
  | 'profile'
  | 'settings'
  | 'leaderboard'
  | 'match-history'
  | 'notifications'
  | 'new-match'
  | 'analysis'
  | 'learn'
  | 'puzzles'
  | 'broadcast'
  | 'watch';

interface NotificationsPageProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
}

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  actionRequired: boolean;
  actionTaken: boolean;
  createdAt: string;
  senderId?: {
    _id: string;
    name: string;
    avatar?: string;
    rating: number;
  };
  data?: any;
}

interface Friend {
  _id: string;
  name: string;
  avatar?: string;
  rating: number;
}

const NotificationsPage: React.FC<NotificationsPageProps> = ({
  currentView,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'notifications' | 'friends'>('notifications');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const authToken = localStorage.getItem("authToken");

  const loadNotifications = async () => {
    if (!authToken) return;
    
    setLoading(true);
    setError(null);

    try {
      const result = await notificationApi.getNotifications({ limit: 50 }, authToken);
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
      console.error('Load notifications error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadFriends = async () => {
    if (!authToken) return;
    
    try {
      const result = await notificationApi.getFriends(authToken);
      setFriends(result.friends);
    } catch (err) {
      console.error('Load friends error:', err);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    if (!authToken) return;
    
    try {
      await notificationApi.markAsRead(notificationId, authToken);
      setNotifications(prev => 
        prev.map(n => n._id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Mark as read error:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!authToken) return;
    
    try {
      await notificationApi.markAllAsRead(authToken);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Mark all as read error:', err);
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    if (!authToken) return;
    
    try {
      await notificationApi.deleteNotification(notificationId, authToken);
      setNotifications(prev => prev.filter(n => n._id !== notificationId));
      // Update unread count if the deleted notification was unread
      const deletedNotification = notifications.find(n => n._id === notificationId);
      if (deletedNotification && !deletedNotification.read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Delete notification error:', err);
    }
  };

  const handleFriendRequestResponse = async (friendshipId: string, action: 'accept' | 'decline') => {
    if (!authToken) return;
    
    try {
      await notificationApi.respondToFriendRequest(friendshipId, action, authToken);
      
      // Mark the notification as action taken
      setNotifications(prev => 
        prev.map(n => 
          n.data?.friendshipId === friendshipId 
            ? { ...n, actionTaken: true, read: true }
            : n
        )
      );
      
      // Reload friends list if accepted
      if (action === 'accept') {
        loadFriends();
      }
    } catch (err) {
      console.error('Friend request response error:', err);
    }
  };

  useEffect(() => {
    loadNotifications();
    loadFriends();
  }, [authToken]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'friend_request':
        return 'person_add';
      case 'friend_request_accepted':
        return 'check_circle';
      case 'friend_request_declined':
        return 'cancel';
      case 'match_invitation':
        return 'sports_esports';
      case 'match_result':
        return 'emoji_events';
      case 'achievement':
        return 'military_tech';
      case 'system_announcement':
        return 'campaign';
      default:
        return 'notifications';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'friend_request':
        return 'text-blue-500';
      case 'friend_request_accepted':
        return 'text-green-500';
      case 'friend_request_declined':
        return 'text-red-500';
      case 'match_invitation':
        return 'text-purple-500';
      case 'match_result':
        return 'text-yellow-500';
      case 'achievement':
        return 'text-orange-500';
      case 'system_announcement':
        return 'text-indigo-500';
      default:
        return 'text-slate-500';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-6 lg:py-10">
          <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1152d4] uppercase tracking-[0.2em]">
                  Social
                </p>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Notifications & Friends
                </h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">
                  Stay connected with your chess community
                </p>
              </div>
              <div className="flex gap-2">
                {activeTab === 'friends' && (
                  <button
                    onClick={() => setShowAddFriend(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 text-sm font-semibold shadow-sm"
                  >
                    <span className="material-symbols-outlined text-base">person_add</span>
                    Add Friend
                  </button>
                )}
                {activeTab === 'notifications' && unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1152d4] text-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:bg-[#0f48b9]"
                  >
                    <span className="material-symbols-outlined text-base">done_all</span>
                    Mark All Read
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center border-b border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setActiveTab('notifications')}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === 'notifications'
                    ? 'border-[#1152d4] text-[#1152d4]'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                <span className="material-symbols-outlined text-lg">notifications</span>
                Notifications
                {unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5 min-w-[20px] text-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('friends')}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === 'friends'
                    ? 'border-[#1152d4] text-[#1152d4]'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                <span className="material-symbols-outlined text-lg">group</span>
                Friends ({friends.length})
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-200 px-4 py-3">
                {error}
              </div>
            )}

            {/* Content */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111318] shadow-sm">
              {activeTab === 'notifications' ? (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {loading ? (
                    <div className="p-6 text-center text-slate-500 dark:text-slate-400">
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <span className="material-symbols-outlined text-4xl text-slate-300 dark:text-slate-600 mb-3 block">
                        notifications_off
                      </span>
                      <p className="text-slate-500 dark:text-slate-400">No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification._id}
                        className={`p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                          !notification.read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          {/* Notification Icon */}
                          <div className={`mt-1 ${getNotificationColor(notification.type)}`}>
                            <span className="material-symbols-outlined text-xl">
                              {getNotificationIcon(notification.type)}
                            </span>
                          </div>

                          {/* Sender Avatar (if exists) */}
                          {notification.senderId && (
                            <Avatar
                              src={notification.senderId.avatar}
                              name={notification.senderId.name}
                              size="sm"
                              className="size-10 mt-0.5"
                            />
                          )}

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                  {notification.title}
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                                  {notification.message}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                                  {formatTimeAgo(notification.createdAt)}
                                </p>
                              </div>
                              
                              {/* Actions */}
                              <div className="flex items-center gap-2">
                                {!notification.read && (
                                  <button
                                    onClick={() => handleMarkAsRead(notification._id)}
                                    className="text-slate-400 hover:text-[#1152d4] p-1"
                                    title="Mark as read"
                                  >
                                    <span className="material-symbols-outlined text-sm">done</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDeleteNotification(notification._id)}
                                  className="text-slate-400 hover:text-red-500 p-1"
                                  title="Delete"
                                >
                                  <span className="material-symbols-outlined text-sm">delete</span>
                                </button>
                              </div>
                            </div>

                            {/* Friend Request Actions */}
                            {notification.type === 'friend_request' && 
                             notification.actionRequired && 
                             !notification.actionTaken && (
                              <div className="flex gap-2 mt-3">
                                <button
                                  onClick={() => handleFriendRequestResponse(notification.data.friendshipId, 'accept')}
                                  className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-lg transition-colors"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={() => handleFriendRequestResponse(notification.data.friendshipId, 'decline')}
                                  className="px-3 py-1.5 bg-slate-500 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Unread Indicator */}
                          {!notification.read && (
                            <div className="w-2 h-2 bg-[#1152d4] rounded-full mt-2"></div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                /* Friends Tab */
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {friends.length === 0 ? (
                    <div className="p-8 text-center">
                      <span className="material-symbols-outlined text-4xl text-slate-300 dark:text-slate-600 mb-3 block">
                        group_off
                      </span>
                      <p className="text-slate-500 dark:text-slate-400">No friends yet</p>
                      <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
                        Send friend requests to connect with other players
                      </p>
                    </div>
                  ) : (
                    friends.map((friend) => (
                      <div key={friend._id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <div className="flex items-center gap-4">
                          <Avatar
                            src={friend.avatar}
                            name={friend.name}
                            size="md"
                            className="size-12"
                          />
                          <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                              {friend.name}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              Rating: {friend.rating}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button className="px-3 py-1.5 bg-[#1152d4] hover:bg-[#0f48b9] text-white text-sm font-medium rounded-lg transition-colors">
                              Challenge
                            </button>
                            <button className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-lg transition-colors">
                              Message
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Friend Modal */}
      {showAddFriend && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#1e232e] rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Add Friend</h3>
              <button
                onClick={() => {
                  setShowAddFriend(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="p-4">
              <div className="relative mb-4">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search players by name..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg py-2.5 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1152d4]/50"
                />
                <button
                  onClick={() => {/* TODO: Implement search */}}
                  className="absolute right-2 top-2 text-slate-400 hover:text-[#1152d4]"
                >
                  <span className="material-symbols-outlined text-xl">search</span>
                </button>
              </div>
              
              <div className="text-center text-slate-500 dark:text-slate-400 py-8">
                <span className="material-symbols-outlined text-3xl mb-2 block">search</span>
                <p>Search functionality coming soon!</p>
                <p className="text-sm mt-1">Players will be able to find and add friends by username</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default NotificationsPage;
