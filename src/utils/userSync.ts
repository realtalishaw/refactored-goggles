// Removed useUser import since we'll pass user data as parameter

const API_BASE_URL = 'http://localhost:3001/api';

export interface UserData {
  id: number;
  clerk_user_id: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  created_at: string;
  updated_at: string;
}

// Sync user with database (pass user data as parameter)
export const syncUserWithDatabase = async (user: any): Promise<UserData | null> => {
  try {
    if (!user) {
      console.warn('No Clerk user provided for sync');
      return null;
    }

    const userData = {
      clerk_user_id: user.id,
      email: user.primaryEmailAddress?.emailAddress,
      first_name: user.firstName,
      last_name: user.lastName,
    };

    const response = await fetch(`${API_BASE_URL}/users/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      throw new Error(`Failed to sync user: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('User synced successfully:', result);
    return result.user;
  } catch (error) {
    console.error('Error syncing user:', error);
    return null;
  }
};

// Get user from database by Clerk ID
export const getUserFromDatabase = async (clerkUserId: string): Promise<UserData | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/users/${clerkUserId}`);
    
    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch user: ${response.statusText}`);
    }

    const result = await response.json();
    return result.user;
  } catch (error) {
    console.error('Error fetching user:', error);
    return null;
  }
};

// Check if user exists in database
export const checkUserExists = async (clerkUserId: string): Promise<boolean> => {
  try {
    const user = await getUserFromDatabase(clerkUserId);
    return user !== null;
  } catch (error) {
    console.error('Error checking user existence:', error);
    return false;
  }
};
