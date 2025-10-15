const { getSupabaseClient } = require('../database/supabase.cjs');

class IntegrationService {
  constructor() {
    this.supabase = getSupabaseClient();
  }

  /**
   * Get all cached integrations
   */
  async getCachedIntegrations() {
    try {
      const { data: rows, error } = await this.supabase
        .from('integrations')
        .select('integration_id, slug, name, description, logo, category, raw_data, updated_at')
        .order('name', { ascending: true });

      if (error) {
        throw new Error(`Failed to get cached integrations: ${error.message}`);
      }

      const apps = (rows || []).map(row => ({
        id: row.integration_id,
        name: row.name,
        description: row.description || 'No description available',
        logo: row.logo || '🔧',
        category: row.category || 'other-/-miscellaneous',
        isConnected: false, // Will be updated based on user's connected apps
        slug: row.slug,
      }));

      return apps;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if cache is fresh (less than 24 hours old)
   */
  async isCacheFresh() {
    try {
      const { count, error: countError } = await this.supabase
        .from('integrations')
        .select('*', { count: 'exact', head: true });

      if (countError) {
        throw new Error(`Failed to check cache freshness: ${countError.message}`);
      }

      if (count === 0) {
        return false;
      }

      const { data: lastRow, error } = await this.supabase
        .from('integrations')
        .select('updated_at')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        return false;
      }

      const lastUpdated = new Date(lastRow.updated_at);
      const now = new Date();
      const hoursDiff = (now.getTime() - lastUpdated.getTime()) / (1000 * 60 * 60);
      
      return hoursDiff < 24;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Fetch integrations from Weave API
   */
  async fetchFromAPI() {
    try {
      const response = await fetch('https://api2.weave.cloud/api/integrations?offset=0&use_regular=true');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data.items || [];
    } catch (error) {
      console.error('Error fetching integrations from API:', error);
      throw error;
    }
  }

  /**
   * Cache integrations to database
   */
  async cacheIntegrations(integrations) {
    try {
      // Clear existing cache
      const { error: deleteError } = await this.supabase
        .from('integrations')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows

      if (deleteError) {
        console.error('Error clearing cache:', deleteError);
      }
      
      // Insert new integrations
      const integrationsToInsert = integrations.map((integration) => ({
        integration_id: integration.id || integration.slug || integration.name,
        slug: integration.slug || integration.id,
        name: integration.name || integration.title || 'Unknown App',
        description: integration.description || integration.summary || null,
        logo: integration.logo || integration.icon || null,
        category: integration.category || 'other-/-miscellaneous',
        raw_data: integration
      }));

      const { error: insertError } = await this.supabase
        .from('integrations')
        .insert(integrationsToInsert);

      if (insertError) {
        throw new Error(`Failed to cache integrations: ${insertError.message}`);
      }

      console.log(`✅ Cached ${integrations.length} integrations to database`);
    } catch (error) {
      console.error('Error caching integrations:', error);
      throw error;
    }
  }

  /**
   * Get integrations with caching logic
   * First checks cache, if not fresh or empty, fetches from API and updates cache
   */
  async getIntegrations() {
    try {
      // Check if cache exists and is fresh
      const isFresh = await this.isCacheFresh();
      
      if (isFresh) {
        console.log('📦 Using cached integrations');
        return await this.getCachedIntegrations();
      }

      console.log('🔄 Cache is stale or empty, fetching from API...');
      
      // Fetch from API
      const apiIntegrations = await this.fetchFromAPI();
      
      // Cache the results
      await this.cacheIntegrations(apiIntegrations);
      
      // Return transformed data
      const apps = apiIntegrations.map((integration) => ({
        id: integration.id || integration.slug || integration.name,
        name: integration.name || integration.title || 'Unknown App',
        description: integration.description || integration.summary || 'No description available',
        logo: integration.logo || integration.icon || '🔧',
        category: integration.category || 'other-/-miscellaneous',
        isConnected: false, // Will be updated based on user's connected apps
        slug: integration.slug || integration.id,
      }));

      return apps;
    } catch (error) {
      console.error('Error in getIntegrations:', error);
      
      // Fallback to cached data even if stale
      try {
        const cachedApps = await this.getCachedIntegrations();
        if (cachedApps.length > 0) {
          console.log('⚠️ Using stale cached data due to API error');
          return cachedApps;
        }
      } catch (cacheError) {
        console.error('Error fetching cached data:', cacheError);
      }
      
      throw error;
    }
  }

  /**
   * Force refresh cache from API
   */
  async refreshCache() {
    console.log('🔄 Force refreshing integrations cache...');
    
    try {
      const apiIntegrations = await this.fetchFromAPI();
      await this.cacheIntegrations(apiIntegrations);
      
      return await this.getCachedIntegrations();
    } catch (error) {
      console.error('Error refreshing cache:', error);
      throw error;
    }
  }

  /**
   * Get integration count
   */
  async getIntegrationCount() {
    try {
      const { count, error } = await this.supabase
        .from('integrations')
        .select('*', { count: 'exact', head: true });

      if (error) {
        throw new Error(`Failed to get integration count: ${error.message}`);
      }

      return count || 0;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Search integrations by name or category
   */
  async searchIntegrations(searchTerm) {
    try {
      const searchPattern = `%${searchTerm}%`;
      
      const { data: rows, error } = await this.supabase
        .from('integrations')
        .select('integration_id, slug, name, description, logo, category')
        .or(`name.ilike.${searchPattern},description.ilike.${searchPattern},category.ilike.${searchPattern}`)
        .order('name', { ascending: true });

      if (error) {
        throw new Error(`Failed to search integrations: ${error.message}`);
      }

      const apps = (rows || []).map(row => ({
        id: row.integration_id,
        name: row.name,
        description: row.description || 'No description available',
        logo: row.logo || '🔧',
        category: row.category || 'other-/-miscellaneous',
        isConnected: false,
        slug: row.slug,
      }));

      return apps;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = { IntegrationService };
