import { useState, useEffect, useCallback, useRef } from 'react';
import apiCache from '../utils/ApiCacheManager';

/**
 * Custom hook for cached API calls with loading states and error handling
 */
export const useApiCache = (key, apiCall, options = {}) => {
  const {
    dependencies = [],
    cacheDuration = null,
    immediate = true,
    onSuccess = null,
    onError = null
  } = options;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const isMountedRef = useRef(true);
  const loadingRef = useRef(false);

  const fetchData = useCallback(async (forceRefresh = false) => {
    // Prevent multiple simultaneous calls
    if (loadingRef.current) {
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const result = await apiCache.fetchWithCache(
        key,
        apiCall,
        {
          forceRefresh,
          cacheDuration,
          onCache: (cachedData) => {
            if (isMountedRef.current) {
              setData(cachedData[1]);
              setLastUpdated(new Date());
              setLoading(false);
              if (onSuccess) onSuccess(cachedData[1]);
            }
          },
          onFetch: () => {
            if (isMountedRef.current) {
              setLoading(true);
            }
          }
        }
      );

      if (isMountedRef.current && result) {
        if (result[0] === 200) {
          setData(result[1]);
          setLastUpdated(new Date());
          if (onSuccess) onSuccess(result[1]);
        } else {
          const errorMsg = result[1] || 'API call failed';
          setError(errorMsg);
          if (onError) onError(errorMsg);
        }
      }
    } catch (err) {
      if (isMountedRef.current) {
        const errorMsg = err.message || 'Network error';
        setError(errorMsg);
        if (onError) onError(errorMsg);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
      loadingRef.current = false;
    }
  }, [key, apiCall, cacheDuration, onSuccess, onError]);

  const refresh = useCallback(() => {
    return fetchData(true);
  }, [fetchData]);

  const clearCache = useCallback(() => {
    apiCache.remove(key);
  }, [key]);

  useEffect(() => {
    if (immediate && key && apiCall) {
      fetchData();
    }
    
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchData, immediate, ...dependencies]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return {
    data,
    loading,
    error,
    lastUpdated,
    refetch: fetchData,
    refresh,
    clearCache,
    isFromCache: apiCache.isValid(key)
  };
};

/**
 * Custom hook for managing multiple related API calls with caching
 */
export const useMultiApiCache = (apiConfigs, options = {}) => {
  const { immediate = true, parallel = true } = options;
  const [globalLoading, setGlobalLoading] = useState(immediate);
  const [hasErrors, setHasErrors] = useState(false);
  const loadingCountRef = useRef(0);
  
  const apiHooks = apiConfigs.map(config => 
    useApiCache(config.key, config.apiCall, {
      ...config.options,
      immediate: false, // We'll control loading manually
      onSuccess: (data) => {
        loadingCountRef.current = Math.max(0, loadingCountRef.current - 1);
        if (loadingCountRef.current === 0) {
          setGlobalLoading(false);
        }
        if (config.options?.onSuccess) {
          config.options.onSuccess(data);
        }
      },
      onError: (error) => {
        loadingCountRef.current = Math.max(0, loadingCountRef.current - 1);
        setHasErrors(true);
        if (loadingCountRef.current === 0) {
          setGlobalLoading(false);
        }
        if (config.options?.onError) {
          config.options.onError(error);
        }
      }
    })
  );

  const fetchAll = useCallback(async (forceRefresh = false) => {
    setGlobalLoading(true);
    setHasErrors(false);
    loadingCountRef.current = apiConfigs.length;

    if (parallel) {
      // Execute all API calls in parallel
      await Promise.allSettled(
        apiHooks.map(hook => hook.refetch(forceRefresh))
      );
    } else {
      // Execute API calls sequentially
      for (const hook of apiHooks) {
        await hook.refetch(forceRefresh);
      }
    }
  }, [apiHooks, apiConfigs.length, parallel]);

  const refreshAll = useCallback(() => {
    return fetchAll(true);
  }, [fetchAll]);

  useEffect(() => {
    if (immediate) {
      fetchAll();
    }
  }, [fetchAll, immediate]);

  return {
    apis: apiHooks.reduce((acc, hook, index) => {
      acc[apiConfigs[index].name] = hook;
      return acc;
    }, {}),
    globalLoading,
    hasErrors,
    fetchAll,
    refreshAll,
    clearAllCache: () => {
      apiConfigs.forEach(config => apiCache.remove(config.key));
    }
  };
};

export default { useApiCache, useMultiApiCache };