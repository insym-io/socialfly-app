import { TrackEnum } from '@gitroom/nestjs-libraries/user/track.enum';
import { useCallback } from 'react';

export const usePixelsEnabled = () => false;

export const usePixelEvent = () => {
  return useCallback(
    (
      track: TrackEnum,
      additional: Record<string, any> | undefined,
      eventId: string
    ) => {},
    []
  );
};

export const useTrack = () => {
  return useCallback(
    async (track: TrackEnum, additional?: Record<string, any>) => {},
    []
  );
};
