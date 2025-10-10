import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserButton, useUser } from '@clerk/clerk-react';
import { 
  Grid3X3, 
  Store, 
  Activity, 
  Menu, 
  X,
  Diamond,
  MessageCircle,
  Plus
} from 'lucide-react';

interface Chat {
  id: number;
  user_id: number;
  name: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
  last_message_at?: string;
}

const Sidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useUser();

  const navigation = [
    { name: 'Apps', href: '/apps', icon: Grid3X3 },
    { name: 'Marketplace', href: '/marketplace', icon: Store },
    { name: 'Activity Logs', href: '/activity', icon: Activity },
    { name: 'Threads', href: '/threads', icon: MessageCircle },
    { name: 'Admin', href: '/admin', icon: Diamond },
  ];

  const isActive = (href: string) => {
    return location.pathname === href;
  };

  // Helper function to get user ID (returns Clerk user ID for API calls)
  const getUserId = async (): Promise<string | null> => {
    if (!user?.id) return null;

    try {
      // First try to get the user from the database
      const response = await fetch(`http://localhost:3001/api/users/clerk/${user.id}`);
      if (response.ok) {
        const userData = await response.json();
        return userData.clerk_user_id; // Return Clerk ID for API calls
      }
      
      // If user doesn't exist, create them
      const createResponse = await fetch('http://localhost:3001/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerk_user_id: user.id,
          email: user.primaryEmailAddress?.emailAddress,
          first_name: user.firstName,
          last_name: user.lastName
        })
      });
      
      if (createResponse.ok) {
        const newUser = await createResponse.json();
        return newUser.clerk_user_id; // Return Clerk ID for API calls
      }
      
      return null;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return null;
    }
  };

  // Load recent chats
  const loadRecentChats = async () => {
    if (!user?.id) return;
    
    try {
      setLoadingChats(true);
      console.log('Getting user ID for Clerk user:', user.id);
      const userId = await getUserId();
      console.log('Retrieved user ID:', userId);
      
      if (userId) {
        console.log('Fetching chats for user ID:', userId);
        const response = await fetch(`http://localhost:3001/api/users/${userId}/chats`);
        console.log('Chats response status:', response.status);
        if (response.ok) {
          const data = await response.json();
          console.log('Loaded chats:', data);
          setRecentChats(data.chats || []);
        } else {
          console.error('Failed to fetch chats:', response.status, response.statusText);
        }
      } else {
        console.error('No user ID found');
      }
    } catch (error) {
      console.error('Error loading recent chats:', error);
    } finally {
      setLoadingChats(false);
    }
  };

  // Load chats when component mounts or user changes
  useEffect(() => {
    if (user?.id) {
      console.log('Loading recent chats for user:', user.id);
      loadRecentChats();
    }
  }, [user?.id]);

  // Handle chat click
  const handleChatClick = (chatId: number) => {
    navigate(`/chat/${chatId}`);
  };

  // Handle new chat click
  const handleNewChat = () => {
    navigate('/home');
  };

  return (
    <div className={`bg-[#F8F8F8] h-screen transition-all duration-300 flex flex-col ${
      isCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Header */}
      <div className={`p-4 ${isCollapsed ? 'flex flex-col items-center space-y-3' : 'flex items-center justify-between'}`}>
        {!isCollapsed ? (
          <>
            {/* Logo - black circle with three lines (no navigation) */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center">
                <div className="flex space-x-1">
                  <div className="w-1 h-2 bg-white rounded-full"></div>
                  <div className="w-1 h-3 bg-white rounded-full"></div>
                  <div className="w-1 h-4 bg-white rounded-full"></div>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </>
        ) : (
          <>
            {/* Logo - black circle with three lines (no navigation) */}
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center">
              <div className="flex space-x-1">
                <div className="w-1 h-2 bg-white rounded-full"></div>
                <div className="w-1 h-3 bg-white rounded-full"></div>
                <div className="w-1 h-4 bg-white rounded-full"></div>
              </div>
            </div>
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {/* New Chat Button */}
        <button
          onClick={handleNewChat}
          className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
            location.pathname === '/home'
              ? 'bg-[#EEEEEE] text-black'
              : 'text-black hover:bg-gray-100'
          }`}
        >
          <Plus className="w-5 h-5 flex-shrink-0" />
          {!isCollapsed && <span className="font-medium">New Chat</span>}
        </button>

        {/* Other Navigation Items */}
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                isActive(item.href)
                  ? 'bg-[#EEEEEE] text-black'
                  : 'text-black hover:bg-gray-100'
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!isCollapsed && <span className="font-medium">{item.name}</span>}
            </Link>
          );
        })}
        
        {/* Recents Section - Only show when not collapsed */}
        {!isCollapsed && (
          <div className="pt-4">
            <h3 className="text-sm font-medium text-gray-500 mb-2">Recents</h3>
            {loadingChats ? (
              <div className="text-sm text-gray-500">Loading chats...</div>
            ) : recentChats.length > 0 ? (
              <div className="space-y-1 max-h-[280px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
                {recentChats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => handleChatClick(chat.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      location.pathname === `/chat/${chat.id}`
                        ? 'bg-[#EEEEEE] text-black'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <div className="truncate">{chat.name}</div>
                    {chat.message_count && (
                      <div className="text-xs text-gray-500 mt-1">
                        {chat.message_count} message{chat.message_count !== 1 ? 's' : ''}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-sm text-gray-500">No recent chats</div>
            )}
          </div>
        )}
      </nav>

      {/* User Menu - At bottom */}
      <div className="p-4 mt-auto">
        <div className="flex items-center space-x-3">
          <UserButton 
            appearance={{
              elements: {
                avatarBox: "w-8 h-8"
              }
            }}
          />
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-black truncate">
                {user?.fullName || user?.firstName || 'User'}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.primaryEmailAddress?.emailAddress || 'user@example.com'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;

