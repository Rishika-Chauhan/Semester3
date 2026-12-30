import React from 'react';

interface BrandLogoMarkProps {
  size?: number;
  className?: string;
}

/**
 * Handmade, sketchbook-inspired GenAmigo emblem:
 * A tilted cream-paper riso stamp with a smiling open-notebook "amigo",
 * coral bookmark ribbon, hand-painted highlighter washes, and ink idea sparks.
 */
export const BrandLogoMark: React.FC<BrandLogoMarkProps> = ({
  size = 40,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Offset risograph drop shadow (screen-printed stamp depth) */}
      <path
        d="M11.5 13.5C12.2 8.2 18.8 7.6 32.5 7.4C46.2 7.2 52.8 8.3 53.9 14.1C55.1 20.5 55.6 36.2 54.4 47.6C53.5 55.2 47.6 56.6 32.2 57.1C17.4 57.5 10.6 55.8 9.9 48.2C9.2 40.3 10.4 21.8 11.5 13.5Z"
        transform="translate(-2.2 2.4) rotate(-3 32 32)"
        fill="#4338CA"
      />

      {/* Tilted hand-cut cream paper sticker base */}
      <g transform="rotate(-3 32 32)">
        <path
          d="M11.8 12.6C12.4 7.7 19.2 6.8 32.6 6.7C46.1 6.6 52.7 7.8 53.9 13.5C55.1 19.8 55.4 35.8 54.2 46.9C53.3 54.4 47.2 55.9 32.1 56.2C17.4 56.5 10.9 54.8 10.1 47.3C9.4 39.6 10.7 20.6 11.8 12.6Z"
          fill="#FFF8EB"
          stroke="#1E1B4B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Soft hand-painted gouache / highlighter washes on the paper */}
        <path
          d="M13.6 24.5C12.9 18.8 14.8 13.4 20.4 11.6C24.8 10.2 28.4 12.8 27.6 17.5C26.9 21.8 21.1 26.8 13.6 24.5Z"
          fill="#C7D2FE"
          opacity="0.72"
        />
        <path
          d="M36.5 51.8C42.8 51.9 48.9 50.8 50.8 45.2C52.1 41.2 49.4 37.8 45.2 38.6C40.1 39.6 33.4 44.5 36.5 51.8Z"
          fill="#FDE68A"
          opacity="0.82"
        />
        <ellipse
          cx="18.5"
          cy="48.5"
          rx="4.6"
          ry="2.6"
          transform="rotate(-12 18.5 48.5)"
          fill="#FECDD3"
          opacity="0.75"
        />

        {/* Hand-inked recycled paper speckles */}
        <circle cx="15.2" cy="14.2" r="0.95" fill="#1E1B4B" opacity="0.28" />
        <circle cx="49.1" cy="50.4" r="1.05" fill="#1E1B4B" opacity="0.24" />
        <circle cx="48.6" cy="14.8" r="0.85" fill="#D97706" opacity="0.45" />

        {/* Little idea-spark doodle ticks above the left page */}
        <path
          d="M18.2 13.8L18.4 18.2M16.1 16.1L20.6 15.9"
          stroke="#F59E0B"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Tiny playful accent dot */}
        <circle cx="24.2" cy="12.9" r="1.3" fill="#FB7185" />

        {/* Hand-drawn radiating spark tucked beside the bookmark corner */}
        <path
          d="M47.2 11.8L46.5 14.1M50.0 13.3L48.2 15.1M51.2 16.2L49.1 16.7"
          stroke="#F59E0B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Coral bookmark ribbon peeking out behind the right page */}
        <path
          d="M38.8 23.1L40.4 15.2C41.5 14.6 43.9 14.8 45.1 15.8L43.5 23.8Z"
          fill="#FB7185"
          stroke="#1E1B4B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Book hard cover / shadow ledge peeking beneath open pages */}
        <path
          d="M14.1 42.6C18.5 45.2 25.1 46.1 29.8 45.4C31.1 46.8 33.4 46.9 34.7 45.4C39.8 46.2 45.9 45.1 49.9 42.4L50.8 45.1C46.3 48.1 39.6 49.1 34.5 48.4C33.1 49.6 31.1 49.6 29.8 48.3C24.5 49.1 18.1 48.1 13.3 45.2Z"
          fill="#6366F1"
          stroke="#1E1B4B"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Open handmade notebook — left page */}
        <path
          d="M32.1 25.4C28.8 21.6 21.6 20.6 14.9 22.8C13.9 29.2 13.6 35.4 14.3 41.8C20.5 44.3 26.9 44.7 32.1 42.7Z"
          fill="#FFFDF9"
          stroke="#1E1B4B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Open handmade notebook — right page (slightly taller/asymmetric) */}
        <path
          d="M32.1 25.4C35.8 21.1 43.1 20.2 49.4 22.1C50.4 28.6 50.6 35.1 49.8 41.6C43.7 44.1 37.5 44.7 32.1 42.7Z"
          fill="#FFFFFF"
          stroke="#1E1B4B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Soft hand-sketched inner spine fold */}
        <path
          d="M32.1 25.4C31.7 31.1 32.5 36.8 32.1 42.7"
          stroke="#1E1B4B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Tiny hand-drawn ruled margin lines tucked at top of pages */}
        <path
          d="M18.4 26.6C21.1 25.8 24.4 25.8 27.2 26.5"
          stroke="#A5B4FC"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M37.2 26.3C40.1 25.5 43.4 25.5 46.1 26.2"
          stroke="#A5B4FC"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Rosy hand-dabbed cheeks */}
        <ellipse cx="19.6" cy="36.2" rx="2.6" ry="1.6" fill="#FDA4AF" opacity="0.85" />
        <ellipse cx="44.7" cy="35.6" rx="2.6" ry="1.6" fill="#FDA4AF" opacity="0.85" />

        {/* Friendly hand-inked left eye with tiny sparkle */}
        <circle cx="23.9" cy="32.4" r="2.2" fill="#1E1B4B" />
        <circle cx="23.2" cy="31.6" r="0.7" fill="#FFFDF9" />

        {/* Playful hand-drawn wink arc for the right eye */}
        <path
          d="M37.6 32.9C38.6 30.8 41.3 30.6 42.5 32.4"
          stroke="#1E1B4B"
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* Warm, slightly jaunty hand-sketched smile across the fold */}
        <path
          d="M27.6 36.8C29.4 39.7 34.4 39.8 36.7 36.4"
          stroke="#1E1B4B"
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        {/* Subtle hand-inked sketch hatch marks on the lower cover */}
        <path
          d="M19.5 45.6L18.4 47.4M23.6 46.1L22.6 47.8"
          stroke="#FFF8EB"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.75"
        />
      </g>
    </svg>
  );
};

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'auto' | 'dark';
  showBadge?: boolean;
  tagline?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'auto',
  showBadge = false,
  tagline,
  className = '',
}) => {
  const markSize = size === 'lg' ? 58 : size === 'sm' ? 34 : 44;

  const titleClasses =
    size === 'lg'
      ? 'text-3xl sm:text-4xl'
      : size === 'sm'
      ? 'text-base'
      : 'text-xl';

  const textColor =
    variant === 'dark' ? 'text-white' : 'text-slate-900 dark:text-white';

  const amigoColor =
    variant === 'dark'
      ? 'text-amber-300'
      : 'text-indigo-700 dark:text-amber-300';

  const underlineColor = variant === 'dark' ? '#FB7185' : '#F59E0B';

  const taglineColor =
    variant === 'dark'
      ? 'text-slate-400'
      : 'text-slate-500 dark:text-slate-400';

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <BrandLogoMark
        size={markSize}
        className="flex-shrink-0 transition-transform duration-200 group-hover:rotate-3 group-hover:scale-105"
      />
      <div className="leading-none">
        <div className="flex items-center gap-2">
          <span
            className={`${titleClasses} font-black tracking-tight ${textColor} inline-flex items-baseline`}
          >
            <span>Gen</span>
            <span className={`relative inline-block ${amigoColor}`}>
              Amigo
              {/* Hand-drawn marker underline squiggle */}
              <svg
                viewBox="0 0 88 10"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="pointer-events-none absolute left-0 right-0 -bottom-1.5 w-full h-2 overflow-visible"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M2 6.2C18 2.4 39 8.2 58 4.4C69 2.2 79 4.8 86 3.5"
                  stroke={underlineColor}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              </svg>
            </span>
          </span>
          {showBadge && (
            <span className="rounded-full bg-amber-100/90 dark:bg-amber-950/70 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/70 -rotate-2 shadow-2xs">
              AI TUTOR
            </span>
          )}
        </div>
        {tagline && (
          <p className={`text-xs sm:text-sm font-semibold mt-2 ${taglineColor}`}>
            {tagline}
          </p>
        )}
      </div>
    </div>
  );
};
