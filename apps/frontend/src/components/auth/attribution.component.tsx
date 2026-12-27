import { useCallback } from 'react';

export const useAttribution = () => {
  return useCallback((): Record<string, string> => ({}), []);
};
