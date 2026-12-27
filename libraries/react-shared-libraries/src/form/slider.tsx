'use client';

import { FC, useCallback } from 'react';
import clsx from 'clsx';
export const Slider: FC<{
  value: 'on' | 'off';
  fill?: boolean;
  // what is turned on and off, for screen readers
  label?: string;
  onChange: (value: 'on' | 'off') => void;
}> = (props) => {
  const { value, onChange, fill, label } = props;
  const change = useCallback(() => {
    onChange(value === 'on' ? 'off' : 'on');
  }, [value]);
  return (
    <div
      role="switch"
      aria-checked={value === 'on'}
      aria-label={label}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          change();
        }
      }}
      className={clsx(
        'w-[46px] h-[28px] p-[3px] shrink-0 cursor-pointer rounded-full transition-colors',
        value === 'on' ? 'bg-btnPrimary' : 'bg-newSep'
      )}
      onClick={change}
    >
      <div className="w-full h-full relative rounded-[100px]">
        <div
          className={clsx(
            'absolute left-0 top-0 w-[22px] h-[22px] bg-white shadow-sm rounded-full transition-all cursor-pointer',
            value === 'on' ? 'left-[100%] -translate-x-[100%]' : 'left-0'
          )}
        />
      </div>
    </div>
  );
};
