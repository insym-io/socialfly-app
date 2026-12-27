'use client';

import { EventEmitter } from 'events';
import React, {
  FC,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import {
  MediaBox,
  mediaLibrarySize,
} from '@gitroom/frontend/components/media/media.component';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { Button } from '@gitroom/react/form/button';
const postUrlEmitter = new EventEmitter();

export const MediaSettingsLayout = () => {
  const [showPostSelector, setShowPostSelector] = useState(false);
  const [media, setMedia] = useState(undefined);
  const [callback, setCallback] = useState<{
    callback: (tag: {
      id: string;
      name: string;
      path: string;
      thumbnail: string;
      alt: string;
    }) => void;
    // eslint-disable-next-line @typescript-eslint/no-empty-function
  } | null>({
    callback: (params: {
      id: string;
      name: string;
      path: string;
      thumbnail: string;
      alt: string;
    }) => {},
  } as any);
  useEffect(() => {
    postUrlEmitter.on(
      'show',
      (params: {
        media: any;
        callback: (url: {
          id: string;
          name: string;
          path: string;
          thumbnail: string;
          alt: string;
        }) => void;
      }) => {
        setCallback(params);
        setMedia(params.media);
        setShowPostSelector(true);
      }
    );
    return () => {
      setShowPostSelector(false);
      setCallback(null);
      setMedia(undefined);
      postUrlEmitter.removeAllListeners();
    };
  }, []);
  const close = useCallback(() => {
    setShowPostSelector(false);
    setCallback(null);
    setMedia(undefined);
  }, []);
  if (!showPostSelector) {
    return <></>;
  }
  return (
    <MediaComponentInner
      media={media}
      onClose={close}
      onSelect={callback?.callback!}
    />
  );
};

export const useMediaSettings = () => {
  return useCallback((media: any) => {
    return new Promise((resolve) => {
      postUrlEmitter.emit('show', {
        media,
        callback: (value: any) => {
          resolve(value);
        },
      });
    });
  }, []);
};

export const CreateThumbnail: FC<{
  onSelect: (blob: Blob, timestampMs: number) => void;
  media:
    | {
        id: string;
        name: string;
        path: string;
        thumbnail?: string;
        alt?: string;
      }
    | undefined;
  altText?: string;
  onAltTextChange?: (altText: string) => void;
  onCancel?: () => void;
}> = (props) => {
  const { onSelect, media, onCancel } = props;
  const t = useT();
  const toaster = useToaster();
  const { backendUrl } = useVariables();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const handleLoadedMetadata = useCallback(() => {
    setDuration(videoRef?.current?.duration);
    setIsLoaded(true);
  }, []);

  const handleTimeUpdate = useCallback(() => {
    setCurrentTime(videoRef?.current?.currentTime);
  }, []);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  const captureFrame = useCallback(async () => {
    setIsCapturing(true);

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        setIsCapturing(false);
        return;
      }

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw current frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Get timestamp in milliseconds
      const timestampMs = Math.round(currentTime * 1000);

      // Convert canvas to blob
      canvas.toBlob(
        (blob: Blob | null) => {
          if (blob) {
            onSelect(blob, timestampMs);
          }
          setIsCapturing(false);
        },
        'image/jpeg',
        0.8
      );
    } catch (error) {
      console.error('Error capturing frame:', error);
      setIsCapturing(false);

      // Fallback: try to capture using a different approach
      try {
        const video = videoRef.current;
        if (video) {
          // Create a temporary canvas element
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');

          if (tempCtx) {
            tempCanvas.width = video.videoWidth;
            tempCanvas.height = video.videoHeight;
            tempCtx.drawImage(video, 0, 0);

            // Get timestamp in milliseconds
            const timestampMs = Math.round(currentTime * 1000);

            tempCanvas.toBlob(
              (blob: Blob | null) => {
                if (blob) {
                  onSelect(blob, timestampMs);
                }
                setIsCapturing(false);
              },
              'image/jpeg',
              0.8
            );
          }
        }
      } catch (fallbackError) {
        console.error('Fallback capture also failed:', fallbackError);
        toaster.show(
          t(
            'could_not_use_frame',
            'We could not use this frame. Choose an image from your media instead.'
          ),
          'warning'
        );
        setIsCapturing(false);
      }
    }
  }, [onSelect, currentTime]);

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  if (!media) return null;

  return (
    <div className="flex flex-col gap-[12px]">
      <div className="bg-black rounded-[14px] overflow-hidden">
        <video
          ref={videoRef}
          src={
            backendUrl + '/public/stream?url=' + encodeURIComponent(media.path)
          }
          className="w-full h-[260px] object-contain"
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          muted
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
        />
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {isLoaded && (
        <div>
          <input
            type="range"
            min="0"
            max={duration}
            step="0.1"
            value={currentTime}
            onChange={handleSeek}
            aria-label={t('video_position', 'Position in the video')}
            aria-valuetext={formatTime(currentTime)}
            className="block w-full h-[44px] cursor-pointer accent-btnPrimary rounded-[10px] focus-visible:!outline focus-visible:!outline-2 focus-visible:!outline-btnPrimary"
          />
          <div className="flex justify-between text-[13px] text-textItemBlur tabular-nums">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      )}

      <div className="mt-[12px] flex justify-end gap-[10px] mobile:flex-col-reverse">
        {!!onCancel && (
          <Button secondary={true} className="!h-[44px]" onClick={onCancel}>
            {t('back', 'Back')}
          </Button>
        )}
        {isLoaded && (
          <Button
            className="!h-[44px]"
            onClick={captureFrame}
            loading={isCapturing}
          >
            {t('use_this_frame', 'Use this frame')}
          </Button>
        )}
      </div>
    </div>
  );
};

export const MediaComponentInner: FC<{
  onClose: () => void;
  onSelect: (media: {
    id: string;
    name: string;
    path: string;
    thumbnail: string;
    alt: string;
  }) => void;
  media:
    | {
        id: string;
        name: string;
        path: string;
        thumbnail: string;
        alt: string;
        thumbnailTimestamp?: number;
      }
    | undefined;
}> = (props) => {
  const { onClose, onSelect, media } = props;
  const t = useT();
  const altId = useId();
  const setActivateExitButton = useLaunchStore((e) => e.setActivateExitButton);
  const newFetch = useFetch();
  const modals = useModals();
  const [newThumbnail, setNewThumbnail] = useState<string | null>(null);
  const [isEditingThumbnail, setIsEditingThumbnail] = useState(false);
  const [altText, setAltText] = useState<string>(media?.alt || '');
  const [loading, setLoading] = useState(false);
  const [thumbnail, setThumbnail] = useState<string | null>(
    props.media?.thumbnail || null
  );
  const [thumbnailTimestamp, setThumbnailTimestamp] = useState<number | null>(
    props.media?.thumbnailTimestamp || null
  );

  useEffect(() => {
    setActivateExitButton(false);
    return () => {
      setActivateExitButton(true);
    };
  }, []);

  const save = useCallback(async () => {
    setLoading(true);
    let path = thumbnail || '';
    if (newThumbnail) {
      const blob = await (await fetch(newThumbnail)).blob();
      const formData = new FormData();
      formData.append('file', blob, 'media.jpg');
      formData.append('preventSave', 'true');
      const data = await (
        await newFetch('/media/upload-simple', {
          method: 'POST',
          body: formData,
        })
      ).json();
      path = data.path;
    }

    const media = await (
      await newFetch('/media/information', {
        method: 'POST',
        body: JSON.stringify({
          id: props.media.id,
          alt: altText,
          thumbnail: path,
          thumbnailTimestamp: thumbnailTimestamp,
        }),
      })
    ).json();

    onSelect(media);
    onClose();
  }, [altText, newThumbnail, thumbnail, thumbnailTimestamp]);

  const isVideo = hasExtension(media?.path, 'mp4');

  if (isVideo && isEditingThumbnail) {
    return (
      <CreateThumbnail
        onSelect={(blob: Blob, timestampMs: number) => {
          setNewThumbnail(URL.createObjectURL(blob));
          setThumbnailTimestamp(timestampMs);
          setIsEditingThumbnail(false);
        }}
        onCancel={() => setIsEditingThumbnail(false)}
        media={media}
        altText={altText}
        onAltTextChange={setAltText}
      />
    );
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[6px]">
        <label htmlFor={altId} className="text-[14px] font-[600]">
          {t('alt_text_label', 'Alt text')}
        </label>
        <input
          id={altId}
          type="text"
          value={altText}
          onChange={(e) => setAltText(e.target.value)}
          aria-describedby={`${altId}-help`}
          className="w-full h-[44px] px-[16px] bg-newBgColorInner border border-newTableBorder rounded-[10px] text-[14px] mobile:text-[16px] text-newTextColor focus:border-btnPrimary transition-colors"
        />
        <div
          id={`${altId}-help`}
          className="text-[13px] leading-[1.5] text-textItemBlur"
        >
          {isVideo
            ? t(
                'alt_text_help_video',
                'Say what the video shows, for people who cannot see it.'
              )
            : t(
                'alt_text_help_image',
                'Say what the picture shows, for people who cannot see it.'
              )}
        </div>
      </div>

      {isVideo && (
        <div className="flex flex-col gap-[10px]">
          <div className="text-[14px] font-[600]">
            {t('video_thumbnail', 'Thumbnail')}
          </div>
          {newThumbnail || thumbnail ? (
            <img
              src={newThumbnail || thumbnail}
              alt={t('current_thumbnail', 'Current thumbnail')}
              className="self-start max-w-full max-h-[320px] object-contain rounded-[14px] border border-newTableBorder"
            />
          ) : (
            <div className="text-[13px] leading-[1.5] text-textItemBlur">
              {t(
                'no_thumbnail_yet',
                'No thumbnail chosen. The channel picks one by itself.'
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-[10px] mobile:flex-col">
            <Button
              secondary={true}
              className="!h-[44px]"
              disabled={loading}
              onClick={() => setIsEditingThumbnail(true)}
            >
              {t('choose_a_frame', 'Choose a frame')}
            </Button>
            <Button
              secondary={true}
              className="!h-[44px]"
              disabled={loading}
              onClick={() =>
                modals.openModal({
                  title: t('media_library', 'Media Library'),
                  askClose: false,
                  closeOnEscape: true,
                  fullScreen: true,
                  size: mediaLibrarySize(),
                  height: mediaLibrarySize(),
                  children: (close) => (
                    <MediaBox
                      type="image-static"
                      closeModal={close}
                      setMedia={(m) => {
                        const [first] = m || [];
                        if (first) {
                          setNewThumbnail(null);
                          setThumbnail(first.path);
                          setThumbnailTimestamp(null);
                        }
                      }}
                    />
                  ),
                })
              }
            >
              {t('choose_from_media', 'Choose from media')}
            </Button>
            {(thumbnail || newThumbnail) && (
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setNewThumbnail(null);
                  setThumbnail(null);
                  setThumbnailTimestamp(null);
                }}
                className="h-[44px] px-[16px] rounded-[10px] text-[14px] font-[600] text-[#c4281c] dark:text-[#ff8a80] hover:bg-boxHover disabled:opacity-50 transition-colors"
              >
                {t('remove_thumbnail', 'Remove thumbnail')}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-[10px] mobile:flex-col-reverse">
        <Button
          secondary={true}
          className="!h-[44px]"
          disabled={loading}
          onClick={onClose}
        >
          {t('cancel', 'Cancel')}
        </Button>
        <Button className="!h-[44px]" loading={loading} onClick={save}>
          {t('save', 'Save')}
        </Button>
      </div>
    </div>
  );
};
