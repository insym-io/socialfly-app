'use client';

import {
  PostComment,
  withProvider,
} from '@gitroom/frontend/components/new-launch/providers/high.order.provider';
import {
  FacebookDto,
  FACEBOOK_PRESET_MAX_CHARS,
  FACEBOOK_PRESETS,
} from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/facebook.dto';
import { getPresetBackground } from '@gitroom/frontend/components/new-launch/providers/facebook/facebook.background';
import { Input } from '@gitroom/react/form/input';
import { Checkbox } from '@gitroom/react/form/checkbox';
import { useSettings } from '@gitroom/frontend/components/launches/helpers/use.values';
import { useIntegration } from '@gitroom/frontend/components/launches/helpers/use.integration';
import { FacebookPreview } from '@gitroom/frontend/components/new-launch/providers/facebook/facebook.preview';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { FC, useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  AutoLinkPreviewNote,
  useAutoLinkPreviewUrl,
} from '@gitroom/frontend/components/new-launch/providers/link.preview.card';

const isVideo = (path?: string) =>
  /\.(mp4|mov|m4v|webm)(\?|$)/i.test(path || '');

// plain colors first: the drawings can only be shown roughly
const plain = FACEBOOK_PRESETS.filter((p) => /^(solid|gradient)/i.test(p.name));
const drawings = FACEBOOK_PRESETS.filter((p) => !plain.includes(p));

const Backgrounds: FC<{ value: string; onChange: (id: string) => void }> = ({
  value,
  onChange,
}) => {
  const t = useT();
  const [all, setAll] = useState(drawings.some((p) => p.id === value));
  const swatch =
    'w-[36px] h-[36px] mobile:w-[44px] mobile:h-[44px] rounded-[10px] border-2 transition-[border-color]';
  return (
    <div>
      <div className="pb-[8px] text-[14px] font-[600]">
        {t('facebook_background', 'Background')}
      </div>
      <div
        role="radiogroup"
        aria-label={t('facebook_background', 'Background')}
        className="flex flex-wrap gap-[8px]"
      >
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          onClick={() => onChange('')}
          className={clsx(
            'h-[36px] mobile:h-[44px] px-[12px] rounded-[10px] border-2 bg-btnSimple text-btnText text-[13px] font-[600]',
            value ? 'border-transparent' : 'border-btnPrimary'
          )}
        >
          {t('facebook_background_no', 'None')}
        </button>
        {(all ? [...plain, ...drawings] : plain).map((item) => (
          <button
            type="button"
            role="radio"
            key={item.id}
            title={item.name}
            aria-label={item.name}
            aria-checked={value === item.id}
            onClick={() => onChange(item.id)}
            className={clsx(
              swatch,
              value === item.id ? 'border-newTextColor' : 'border-transparent'
            )}
            style={{ background: getPresetBackground(item.id)?.background }}
          />
        ))}
        {!all && (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="h-[36px] mobile:h-[44px] px-[12px] rounded-[10px] text-[13px] font-[600] text-textItemFocused hover:underline"
          >
            {t('facebook_background_more', '{{total}} with drawings', {
              total: drawings.length,
            })}
          </button>
        )}
      </div>
      <div className="pt-[8px] text-[13px] font-[400] text-textItemBlur">
        {t(
          'facebook_background_hint',
          'Colors are close, not exact. If Facebook refuses one, the post goes out as plain text.'
        )}
      </div>
    </div>
  );
};

// Only what can apply to this post: the pictures, the text and the type decide
export const FacebookSettings = () => {
  const t = useT();
  const { register, watch, setValue } = useSettings();
  const { value } = useIntegration();
  const type = watch('post_type') || 'post';
  const preset = watch('text_format_preset_id') || '';
  const url = watch('url');
  const story = type === 'story';
  const autoLink = useAutoLinkPreviewUrl(!story);

  const media = (value || []).flatMap((p) => p.image || []);
  const hasMedia = !!media.length;
  const text = (value?.[0]?.content || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .trim();
  const presetAvailable = !story && !hasMedia;
  const tooLong = text.length > FACEBOOK_PRESET_MAX_CHARS;

  useEffect(() => {
    register('post_type', { value: 'post' });
    register('text_format_preset_id');
  }, [register]);

  // a background never reaches a story or a post with pictures
  useEffect(() => {
    if (!presetAvailable && preset) {
      setValue('text_format_preset_id', '');
    }
  }, [presetAvailable, preset, setValue]);

  const choose = (name: string, chosen: string) =>
    setValue(name, chosen, { shouldDirty: true, shouldValidate: true });

  return (
    <div className="flex flex-col gap-[20px] pt-[20px] pb-[8px]">
      <div>
        <div
          role="radiogroup"
          aria-label={t('facebook_type', 'Publish as')}
          className="inline-flex mobile:flex p-[3px] gap-[2px] rounded-[11px] bg-btnSimple text-[14px] font-[600]"
        >
          {[
            ['post', t('facebook_type_post', 'Post')],
            ['story', t('facebook_type_story', 'Story')],
          ].map(([id, label]) => (
            <button
              type="button"
              role="radio"
              key={id}
              aria-checked={type === id}
              onClick={() => choose('post_type', id)}
              className={clsx(
                'h-[36px] mobile:h-[44px] mobile:flex-1 px-[20px] rounded-[8px] transition-colors',
                type === id
                  ? 'text-textItemFocused bg-newBgColorInner shadow-sm'
                  : 'text-textItemBlur hover:text-newTextColor'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {story && !hasMedia && (
          <div className="pt-[8px] text-[13px] font-[400] text-textItemBlur">
            {t(
              'facebook_story_media',
              'A story is one photo or video. Add it under the text.'
            )}
          </div>
        )}
      </div>

      {!story && !hasMedia && (
        <div>
          <Input
            label={t('facebook_link', 'Link shown as a card')}
            placeholder="https://"
            {...register('url')}
          />
          {autoLink && <AutoLinkPreviewNote />}
        </div>
      )}

      {!story && media.some((p) => isVideo(p?.path)) && (
        <Input
          label={t('facebook_video_title', 'Title of the video')}
          {...register('title')}
        />
      )}

      {presetAvailable &&
        !url &&
        (tooLong ? (
          !!preset && (
            <div className="text-[13px] font-[400] text-textItemBlur">
              {t(
                'facebook_background_long',
                'The background is left out: it needs a text of at most {{max}} characters, this one has {{total}}.',
                { max: FACEBOOK_PRESET_MAX_CHARS, total: text.length }
              )}
            </div>
          )
        ) : (
          <Backgrounds
            value={preset}
            onChange={(id) => choose('text_format_preset_id', id)}
          />
        ))}

      <Checkbox
        label={t('label_made_with_ai', 'Made with AI')}
        {...register('made_with_ai')}
      />
    </div>
  );
};

export default withProvider<FacebookDto>({
  sharedSettings: true,
  postComment: PostComment.COMMENT,
  minimumCharacters: [],
  SettingsComponent: FacebookSettings,
  CustomPreviewComponent: FacebookPreview,
  dto: FacebookDto,
  maximumCharacters: 63206,
});
