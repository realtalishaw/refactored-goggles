// NOTE: This file cannot import backend database services directly
// Database queries should be done via API calls from the backend

/**
 * Check which apps the user has connected
 * This should be called from the backend, not the frontend
 * @param userId - The user's ID
 * @returns Promise<string[]> - Array of connected app slugs
 */
export async function checkUserAppConnections(userId: string): Promise<string[]> {
  try {
    // Make API call to backend to get connected accounts
    const response = await fetch(`/api/connected-accounts?userId=${userId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch connected accounts');
    }
    const connectedAccounts = await response.json();
    
    // Extract toolkit slugs from connected accounts
    const connectedAppSlugs = connectedAccounts
      .filter((account: any) => account.status === 'active')
      .map((account: any) => account.toolkit_slug);
    
    console.log(`User ${userId} has connected apps:`, connectedAppSlugs);
    return connectedAppSlugs;
  } catch (error) {
    console.error('Error checking user app connections:', error);
    return [];
  }
}
