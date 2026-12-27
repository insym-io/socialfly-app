import { FC, ReactNode } from 'react';

// A page with nothing in it yet, or a page outside the app with one message:
// the plane of the logo, what is going on, and the one thing to do next.
export const EmptyState: FC<{
  title: string;
  text?: ReactNode;
  children?: ReactNode;
}> = ({ title, text, children }) => {
  return (
    <div className="m-auto w-full max-w-[400px] px-[20px] py-[40px] flex flex-col items-center text-center">
      <svg
        width="148"
        height="72"
        viewBox="0 0 148 72"
        fill="none"
        aria-hidden="true"
        className="rtl:-scale-x-100"
      >
        <path
          d="M4 66C40 66 62 58 88 38"
          className="stroke-textItemBlur"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="0.5 9"
        />
        <path d="M144 4L98 25L115 34L144 4Z" fill="#1f5eff" />
        <path d="M144 4L115 34L124 52L144 4Z" fill="#1f5eff" />
        <path d="M144 4L115 34L114 47L120 43Z" fill="#b9ccff" />
      </svg>
      <h2 className="mt-[24px] text-[22px] leading-[1.25] font-[700] tracking-[-0.01em] text-balance">
        {title}
      </h2>
      {!!text && (
        <div className="mt-[8px] text-[15px] leading-[1.5] text-textItemBlur text-balance">
          {text}
        </div>
      )}
      {!!children && <div className="mt-[24px] w-full">{children}</div>}
    </div>
  );
};

// The same message on a page of its own, for the links people open from an
// email or a message without being in the app
export const MessagePage: FC<{
  title: string;
  text?: ReactNode;
  children?: ReactNode;
}> = (props) => (
  <div className="min-h-dvh w-full flex flex-col bg-newBgColor text-newTextColor">
    <a
      href="/"
      className="self-start m-[20px] flex items-center gap-[10px] text-[18px] font-[700]"
    >
      <img
        src="/brand.svg"
        width="36"
        height="36"
        alt=""
        className="rounded-[10px]"
      />
      SocialFLy
    </a>
    <EmptyState {...props} />
    <div className="h-[76px]" />
  </div>
);
