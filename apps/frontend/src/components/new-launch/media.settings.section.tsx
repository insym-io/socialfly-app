'use client';

import { FC, useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { useMediaDirectory } from '@gitroom/react/helpers/use.media.directory';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { VideoFrame } from '@gitroom/react/helpers/video.frame';
import { MediaSettingsIcon } from '@gitroom/frontend/components/ui/icons';
import { MediaComponentInner } from '@gitroom/frontend/components/launches/helpers/media.settings.component';

// the values the editor lets the user change: the global ones, or the ones
// of a channel that was customized
export const useMediaSettingsValues = () => {
  return useLaunchStore(
    useShallow((state) => {
      const internal = state.internal.find(
        (p) => p.integration.id === state.current
      );
      if (internal) {
        return internal.integrationValue;
      }

      return state.current === 'global' ? state.global : [];
    })
  );
};

export const MediaSettingsSection: FC = () => {
  const t = useT();
  const modals = useModals();
  const mediaDirectory = useMediaDirectory();
  const values = useMediaSettingsValues();
  const { current, internal, setGlobalValueMedia, setInternalValueMedia } =
    useLaunchStore(
      useShallow((state) => ({
        current: state.current,
        internal: state.internal.find(
          (p) => p.integration.id === state.current
        ),
        setGlobalValueMedia: state.setGlobalValueMedia,
        setInternalValueMedia: state.setInternalValueMedia,
      }))
    );

  const openSettings = useCallback(
    (index: number, media: any) => {
      modals.openModal({
        title: t('media_settings_title', 'Media settings'),
        children: (close) => (
          <MediaComponentInner
            media={media}
            onClose={close}
            onSelect={(value: any) => {
              const newMedia = values[index].media.map((p) =>
                p.id === media.id ? { ...p, ...value } : p
              );
              if (internal) {
                return setInternalValueMedia(current, index, newMedia);
              }

              return setGlobalValueMedia(index, newMedia);
            }}
          />
        ),
      });
    },
    [values, internal, current]
  );

  if (!values.some((p) => p.media?.length)) {
    return null;
  }

  return (
    <div className="flex flex-col gap-[12px] m-[12px] mobile:mx-[16px] p-[16px] bg-newBgColorInner rounded-[14px]">
      <div className="flex flex-col gap-[4px]">
        <div className="flex items-center text-[14px] font-[600]">
          {t('thumbnails_and_alt_text_title', 'Thumbnails and alt text')}
          <button
            type="button"
            aria-label={t('more_about_thumbnails', 'More about thumbnails')}
            data-tooltip-id="tooltip"
            data-tooltip-class-name="!max-w-[min(400px,90vw)] break-words"
            data-tooltip-content={t(
              'media_settings_section_tooltip',
              'Thumbnails apply to videos in the main post and are sent to every channel that supports them. YouTube may ignore them on videos it treats as Shorts (vertical, up to 3 minutes) without failing the publish, and requires a phone-verified channel for custom thumbnails. If YouTube rejects the thumbnail the video is still published, and SocialFLy cannot check eligibility in advance.'
            )}
            className="w-[44px] h-[44px] -my-[12px] rounded-[10px] flex items-center justify-center text-textItemBlur hover:text-newTextColor"
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
          </button>
        </div>
        <div className="text-[13px] leading-[1.5] text-textItemBlur">
          {t(
            'media_settings_section_help',
            'Choose a photo or video to add its alt text. A video can also have its own thumbnail.'
          )}
        </div>
      </div>
      {values.map((value, index) =>
        !value.media?.length ? null : (
          <div key={value.id} className="flex flex-col gap-[6px]">
            {values.length > 1 && (
              <div className="text-[13px] text-textItemBlur">
                {index === 0
                  ? t('post', 'Post')
                  : `${t('comment', 'Comment')} ${index}`}
              </div>
            )}
            <div className="flex flex-wrap gap-[10px]">
              {value.media.map((media) => (
                <button
                  type="button"
                  key={media.id}
                  aria-label={
                    hasExtension(media.path, 'mp4')
                      ? t(
                          'edit_alt_and_thumbnail',
                          'Edit alt text and thumbnail'
                        )
                      : t('edit_alt_text', 'Edit alt text')
                  }
                  onClick={() => openSettings(index, media)}
                  className="relative w-[60px] h-[60px] rounded-[10px] overflow-hidden border border-newTableBorder hover:border-btnPrimary transition-colors"
                >
                  {hasExtension(media.path, 'mp4') ? (
                    <VideoFrame url={mediaDirectory.set(media.path)} />
                  ) : (
                    <img
                      alt=""
                      className="w-full h-full object-cover"
                      src={mediaDirectory.set(media.path)}
                    />
                  )}
                  <span className="absolute bottom-[2px] end-[2px] w-[24px] h-[24px] rounded-[6px] bg-black/70 text-white flex items-center justify-center overflow-hidden">
                    <MediaSettingsIcon size={34} className="shrink-0" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
};
