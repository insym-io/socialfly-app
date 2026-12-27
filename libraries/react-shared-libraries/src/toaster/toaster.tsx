'use client';

import { useCallback, useEffect, useState } from 'react';
import EventEmitter from 'events';
import clsx from 'clsx';
const toaster = new EventEmitter();
export const Toaster = () => {
  const [showToaster, setShowToaster] = useState(false);
  const [toasterText, setToasterText] = useState('');
  const [toasterType, setToasterType] = useState<'success' | 'warning' | ''>(
    ''
  );
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    toaster.on(
      'show',
      (params: { text: string; type?: 'success' | 'warning' }) => {
        const { text, type } = params;
        // a second message starts its own time, the first one's timer would
        // hide it early
        clearTimeout(timeout);
        setToasterText(text);
        setToasterType(type || 'success');
        setShowToaster(true);
        // long messages stay long enough to be read
        timeout = setTimeout(() => {
          setShowToaster(false);
        }, Math.min(12000, Math.max(4200, String(text || '').length * 65)));
      }
    );
    return () => {
      clearTimeout(timeout);
      toaster.removeAllListeners();
    };
  }, []);
  // the region stays on the page, so screen readers announce what comes in it
  return (
    <div
      role="status"
      aria-live={toasterType === 'warning' ? 'assertive' : 'polite'}
      className="fixed inset-x-0 top-[20px] mobile:top-[calc(12px+env(safe-area-inset-top))] px-[12px] z-[900] flex justify-center pointer-events-none"
    >
      {showToaster && (
        <div className="animate-fadeDown pointer-events-auto max-w-[520px] min-w-0 rounded-[14px] border border-newTableBorder bg-newBgColorInner text-newTextColor shadow-menu px-[16px] py-[14px] flex items-start gap-[12px]">
          <svg
            width="22"
            height="22"
            viewBox="0 0 22 22"
            fill="none"
            aria-hidden="true"
            className={clsx(
              'shrink-0',
              toasterType === 'success'
                ? 'text-[#12805c] dark:text-[#4ade9f]'
                : 'text-[#b45309] dark:text-[#fbbf4b]'
            )}
          >
            {toasterType === 'success' ? (
              <path
                d="M5 11.5L9.25 15.75L17.5 7"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M11 6.5V12M11 15.4V15.5M11 2.5L20 18.5H2L11 2.5Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
          <div className="min-w-0 text-[15px] leading-[22px] font-[500] break-words whitespace-pre-line">
            {toasterText}
          </div>
        </div>
      )}
    </div>
  );
};
export const useToaster = () => {
  return {
    show: useCallback((text: string, type?: 'success' | 'warning') => {
      toaster.emit('show', {
        text,
        type,
      });
    }, []),
  };
};
