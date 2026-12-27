'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

// Shown instead of a page that crashed. Hard-coded words: the translations
// may be what crashed.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="min-h-dvh w-full bg-newBgColor text-newTextColor flex flex-col items-center justify-center text-center gap-[16px] p-[24px]">
      <img
        src="/brand.svg"
        width="48"
        height="48"
        alt="SocialFLy"
        className="rounded-[13px]"
      />
      <h1 className="text-[22px] font-[700]">This page stopped working</h1>
      <p className="max-w-[40ch] text-[15px] leading-[1.5] text-textItemBlur">
        Your scheduled posts are not affected. Try again, or go back to the
        calendar.
      </p>
      <div className="flex gap-[8px] mt-[8px]">
        <button
          type="button"
          onClick={reset}
          className="h-[44px] px-[20px] rounded-[10px] bg-btnPrimary text-white text-[14px] font-[600]"
        >
          Try again
        </button>
        <a
          href="/launches"
          className="h-[44px] px-[20px] rounded-[10px] bg-btnSimple text-[14px] font-[600] flex items-center"
        >
          Calendar
        </a>
      </div>
    </div>
  );
}
