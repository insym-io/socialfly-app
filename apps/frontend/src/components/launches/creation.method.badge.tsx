import { FC } from 'react';
import clsx from 'clsx';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

type CreationMethod = 'UNKNOWN' | 'WEB' | 'API' | 'MCP' | 'AUTOPOST' | 'CLI';

interface Props {
  creationMethod?: CreationMethod | string | null;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  ringColor?: string;
}

// Where a post was made: a quiet label, the full sentence is in the tooltip
export const CreationMethodBadge: FC<Props> = ({
  creationMethod,
  size = 'xs',
  className,
  ringColor,
}) => {
  const t = useT();
  if (!creationMethod || creationMethod === 'UNKNOWN') return null;

  const label =
    creationMethod === 'WEB'
      ? t('made_in_web', 'Web')
      : creationMethod === 'AUTOPOST'
      ? t('made_in_auto', 'Auto')
      : creationMethod;

  const tooltip =
    creationMethod === 'WEB'
      ? t('made_in_web_tooltip', 'Made on the website')
      : creationMethod === 'AUTOPOST'
      ? t('made_in_auto_tooltip', 'Posted automatically')
      : t('made_in_tooltip', 'Made through {{method}}', {
          method: creationMethod,
        });

  return (
    <span
      className={clsx(
        'inline-flex items-center justify-center whitespace-nowrap font-[600] leading-none cursor-default bg-newBgColorInner text-textItemBlur border border-newTableBorder',
        size === 'xs'
          ? 'h-[16px] px-[4px] rounded-[5px] text-[10px]'
          : size === 'md'
          ? 'h-[26px] px-[10px] rounded-[8px] text-[13px]'
          : 'h-[22px] px-[8px] rounded-[6px] text-[12px]',
        className
      )}
      style={ringColor ? { boxShadow: `0 0 0 2px ${ringColor}` } : undefined}
      data-tooltip-id="tooltip"
      data-tooltip-content={tooltip}
    >
      {label}
    </span>
  );
};
