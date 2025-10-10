const Database = require('better-sqlite3');

class IntegrationService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Get all cached integrations
   */
  async getCachedIntegrations() {
    try {
      const query = `
        SELECT integration_id, slug, name, description, logo, category, raw_data, updated_at
        FROM integrations 
        ORDER BY name ASC
      `;
      
      const rows = this.db.prepare(query).all();

      const apps = rows.map(row => ({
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
      const query = `
        SELECT COUNT(*) as count, MAX(updated_at) as last_updated
        FROM integrations
      `;
      
      const row = this.db.prepare(query).get();

      if (row.count === 0) {
        return false;
      }

      const lastUpdated = new Date(row.last_updated);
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
      // Start transaction
      const transaction = this.db.transaction(() => {
        // Clear existing cache
        this.db.prepare('DELETE FROM integrations').run();
        
        // Insert new integrations
        const insertQuery = this.db.prepare(`
          INSERT INTO integrations (integration_id, slug, name, description, logo, category, raw_data)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        integrations.forEach((integration) => {
          const values = [
            integration.id || integration.slug || integration.name,
            integration.slug || integration.id,
            integration.name || integration.title || 'Unknown App',
            integration.description || integration.summary || null,
            integration.logo || integration.icon || null,
            integration.category || 'other-/-miscellaneous',
            JSON.stringify(integration)
          ];

          insertQuery.run(values);
        });
      });

      // Execute transaction
      transaction();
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
      const query = 'SELECT COUNT(*) as count FROM integrations';
      const row = this.db.prepare(query).get();
      return row.count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Search integrations by name or category
   */
  async searchIntegrations(searchTerm) {
    try {
      const query = `
        SELECT integration_id, slug, name, description, logo, category
        FROM integrations 
        WHERE name LIKE ? OR description LIKE ? OR category LIKE ?
        ORDER BY name ASC
      `;
      
      const searchPattern = `%${searchTerm}%`;
      
      const rows = this.db.prepare(query).all([searchPattern, searchPattern, searchPattern]);

      const apps = rows.map(row => ({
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
