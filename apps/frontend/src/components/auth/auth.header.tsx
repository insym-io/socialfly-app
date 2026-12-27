import { FC, ReactNode } from 'react';

// The logo, the title and one line under it, on every page before signing in.
// The dotted line is the way the plane of the logo came.
export const AuthHeader: FC<{ title: string; children?: ReactNode }> = ({
  title,
  children,
}) => {
  return (
    <div className="flex flex-col items-center text-center mb-[32px]">
      <div className="relative">
        <svg
          viewBox="0 0 560 260"
          className="absolute end-[calc(100%+10px)] top-[34px] w-[560px] h-[260px] hidden lg:block pointer-events-none rtl:-scale-x-100"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="flight" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#1f5eff" stopOpacity="0" />
              <stop offset="1" stopColor="#1f5eff" />
            </linearGradient>
          </defs>
          <path
            d="M558 2 C 420 12 280 70 2 256"
            stroke="url(#flight)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="0.5 11"
          />
        </svg>
        <img
          src="/brand.svg"
          width="60"
          height="60"
          alt="SocialFLy"
          className="rounded-[16px]"
        />
      </div>
      <h1 className="mt-[24px] text-[28px] leading-[1.2] font-[700] tracking-[-0.02em] text-balance">
        {title}
      </h1>
      {!!children && (
        <div className="mt-[8px] text-[15px] leading-[1.5] text-textItemBlur text-balance">
          {children}
        </div>
      )}
    </div>
  );
};

export const authLink =
  'font-[600] text-textItemFocused hover:underline underline-offset-2';
