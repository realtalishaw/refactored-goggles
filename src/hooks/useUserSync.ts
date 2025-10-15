import { useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { syncUserWithDatabase, getUserFromDatabase, type UserData } from '../utils/userSync';

export const useUserSync = () => {
  const { user, isLoaded } = useUser();
  const [dbUser, setDbUser] = useState<UserData | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncUser = async () => {
    if (!user || !isLoaded) return;

    setIsSyncing(true);
    setError(null);

    try {
      console.log('📤 Syncing user to database:', user.id);
      const syncedUser = await syncUserWithDatabase(user);
      console.log('✅ User sync result:', syncedUser);
      setDbUser(syncedUser);
    } catch (err) {
      console.error('❌ User sync error:', err);
      setError(err instanceof Error ? err.message : 'Failed to sync user');
    } finally {
      setIsSyncing(false);
    }
  };

  const refreshUser = async () => {
    if (!user || !isLoaded) return;

    try {
      const userData = await getUserFromDatabase(user.id);
      setDbUser(userData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch user');
    }
  };

  // Auto-sync when user loads
  useEffect(() => {
    if (user && isLoaded) {
      console.log('🔄 Auto-syncing user:', user.id, user.emailAddresses?.[0]?.emailAddress);
      syncUser();
    }
  }, [user, isLoaded]);

  return {
    dbUser,
    isSyncing,
    error,
    syncUser,
    refreshUser,
    isUserLoaded: isLoaded,
    clerkUser: user,
  };
};
