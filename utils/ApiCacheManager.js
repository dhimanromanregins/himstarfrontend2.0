/**
 * API Cache Manager
 * Handles caching of API responses to prevent unnecessary repeated calls
 */

class ApiCacheManager {
  constructor() {
    this.cache = new Map();
    this.defaultCacheDuration = 5 * 60 * 1000; // 5 minutes
  }

  /**
   * Generate cache key from endpoint and parameters
   */
  generateKey(endpoint, params = {}) {
    const paramString = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    return `${endpoint}${paramString ? `?${paramString}` : ''}`;
  }

  /**
   * Check if cached data is valid
   */
  isValid(key, customDuration = null) {
    const item = this.cache.get(key);
    if (!item) return false;
    
    const duration = customDuration || this.defaultCacheDuration;
    return (Date.now() - item.timestamp) < duration;
  }

  /**
   * Get cached data
   */
  get(key) {
    const item = this.cache.get(key);
    return item ? item.data : null;
  }

  /**
   * Set cache data
   */
  set(key, data, customDuration = null) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      duration: customDuration || this.defaultCacheDuration
    });
  }

  /**
   * Remove specific cache entry
   */
  remove(key) {
    this.cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Clear expired entries
   */
  clearExpired() {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if ((now - item.timestamp) >= (item.duration || this.defaultCacheDuration)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const totalEntries = this.cache.size;
    const now = Date.now();
    let validEntries = 0;
    let expiredEntries = 0;

    for (const [key, item] of this.cache.entries()) {
      if ((now - item.timestamp) < (item.duration || this.defaultCacheDuration)) {
        validEntries++;
      } else {
        expiredEntries++;
      }
    }

    return {
      totalEntries,
      validEntries,
      expiredEntries,
      cacheHitRate: totalEntries > 0 ? (validEntries / totalEntries * 100).toFixed(2) : 0
    };
  }

  /**
   * Cache-aware API wrapper
   */
  async fetchWithCache(key, apiCall, options = {}) {
    const {
      forceRefresh = false,
      cacheDuration = null,
      onCache = null,
      onFetch = null
    } = options;

    // Check cache first unless force refresh
    if (!forceRefresh && this.isValid(key, cacheDuration)) {
      const cachedData = this.get(key);
      if (onCache) onCache(cachedData);
      return cachedData;
    }

    // Fetch new data
    if (onFetch) onFetch();
    try {
      const result = await apiCall();
      
      // Cache successful results
      if (result && result[0] === 200) {
        this.set(key, result, cacheDuration);
      }
      
      return result;
    } catch (error) {
      console.error('API fetch error:', error);
      
      // Return cached data if available, even if expired
      const cachedData = this.get(key);
      if (cachedData) {
        console.warn('Using expired cache due to API error');
        return cachedData;
      }
      
      throw error;
    }
  }
}

// Singleton instance
const apiCache = new ApiCacheManager();

export default apiCache;