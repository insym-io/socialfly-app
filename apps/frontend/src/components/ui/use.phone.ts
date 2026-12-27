import { useSyncExternalStore } from 'react';

// the same limit as the `mobile` screen in tailwind.config.cjs
const query = '(max-width: 1025px)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

export const usePhone = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
