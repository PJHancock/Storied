import React from 'react';

export type IconName =
  | "week"
  | "find"
  | "add"
  | "review"
  | "workshop"
  | "book"
  | "search"
  | "plus"
  | "calendar"
  | "settings"
  | "chevron-left"
  | "chevron-right"
  | "edit"
  | "mic"
  | "waveform"
  | "video"
  | "upload"
  | "paperclip"
  | "stop"
  | "text"
  | "play"
  | "cloud-rain"
  | "cloud"
  | "sun"
  | "snowflake"
  | "more"
  | "x"
  | "image"
  | "sparkles"
  | "share"
  | "layers";

const paths: Record<IconName, React.ReactNode> = {
  week: (
    <g>
      <path d="M5.5 3.5H19v17H6.5A2.5 2.5 0 0 0 4 23V5A1.5 1.5 0 0 1 5.5 3.5Z" />
      <path d="M4.5 19.5A2.5 2.5 0 0 1 6.5 18.5H19M7.5 6.5H16" />
    </g>
  ),
  find: (
    <g>
      <path d="M3.2 5.2c3.1-1.4 6.1-1.3 8.8.5v13c-2.7-1.8-5.7-1.9-8.8-.5z" fill="#24452f" stroke="#c7a45b" strokeWidth="1.15" />
      <path d="M12 5.7c2.3-1.5 4.7-1.8 7-1.1" stroke="#f3ead4" strokeWidth=".8" />
      <path d="M5.5 8.2c1.5-.5 3-.3 4.4.4M5.5 11c1.5-.4 3-.2 4.4.5" stroke="#f3ead4" strokeWidth=".85" />
      <circle cx="16.2" cy="15.3" r="4" fill="#f3ead4" stroke="#c7a45b" strokeWidth="1.35" />
      <path d="m19.1 18.2 2.6 2.6" stroke="#24452f" strokeWidth="2" />
      <path d="m19.1 18.2 2.6 2.6" stroke="#d8b45e" strokeWidth="1.1" />
      <circle cx="16.2" cy="15.3" r="1.5" fill="#d8b45e" stroke="none" />
    </g>
  ),
  add: (
    <g>
      <path d="M5.1 3.3h10.1L19 7v13.7H5.1z" fill="#24452f" stroke="#c7a45b" strokeWidth="1.15" />
      <path d="M15.2 3.6V7H19M8 10h4.5" stroke="#f3ead4" strokeWidth=".9" />
      <circle cx="14.8" cy="15.3" r="4.2" fill="#f3ead4" stroke="#c7a45b" strokeWidth="1.1" />
      <path d="M14.8 12.8v5m-2.5-2.5h5" stroke="#24452f" strokeWidth="1.3" />
      <circle cx="14.8" cy="15.3" r=".8" fill="#d8b45e" stroke="none" />
    </g>
  ),
  review: (
    <g>
      <rect x="3.5" y="5" width="17" height="16" rx="2" fill="#24452f" stroke="#c7a45b" strokeWidth="1.15" />
      <path d="M3.8 9h16.4M8 3.5v3M16 3.5v3" stroke="#f3ead4" strokeWidth="1" />
      <path d="M8 12h2.2M14 12h2M8 15.5h2.2" stroke="#d8b45e" strokeWidth="1.25" />
      <path d="m13.2 16.2 1.4 1.3 2.7-3" stroke="#f3ead4" strokeWidth="1.25" />
      <circle cx="6.1" cy="12" r=".65" fill="#d8b45e" stroke="none" />
      <circle cx="6.1" cy="15.5" r=".65" fill="#d8b45e" stroke="none" />
    </g>
  ),
  workshop: (
    <g>
      <path d="M19.5 14.6a7.6 7.6 0 0 0 .05-5.2l-1.7.1a6 6 0 0 0-1-1.7l.8-1.5a7.6 7.6 0 0 0-4.5-2.6l-.8 1.5a6 6 0 0 0-2 0l-.8-1.5A7.6 7.6 0 0 0 5 6.3l.8 1.5a6 6 0 0 0-1 1.7l-1.7-.1a7.6 7.6 0 0 0 .05 5.2l1.7-.1a6 6 0 0 0 1 1.7L5 17.7a7.6 7.6 0 0 0 4.5 2.6l.8-1.5a6 6 0 0 0 2 0l.8 1.5a7.6 7.6 0 0 0 4.5-2.6l-.8-1.5a6 6 0 0 0 1-1.7z" fill="#24452f" stroke="#c7a45b" strokeWidth="1.05" />
      <circle cx="11.3" cy="12" r="3.2" fill="#f3ead4" stroke="#d8b45e" strokeWidth="1.15" />
      <circle cx="11.3" cy="12" r="1.05" fill="#24452f" stroke="none" />
      <path d="m16.3 5.2 1.9 1.9m-3.7-3.1 1.8 1.8" stroke="#f3ead4" strokeWidth=".8" />
    </g>
  ),
  book: (
    <>
      <path d="M3.5 5.5A3.5 3.5 0 0 1 7 2h4v18H7a3.5 3.5 0 0 0-3.5 3.5z" />
      <path d="M20.5 5.5A3.5 3.5 0 0 0 17 2h-4v18h4a3.5 3.5 0 0 1 3.5 3.5z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7.5" />
      <path d="m16.5 16.5 5 5" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4M17 3v4M3 10h18" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.8 1.8 0 0 0 .36 1.98l.06.06-2.78 2.78-.06-.06A1.8 1.8 0 0 0 15 19.4a1.8 1.8 0 0 0-1.1 1.64V21h-3.8v-.08A1.8 1.8 0 0 0 9 19.3a1.8 1.8 0 0 0-1.98.36l-.06.06-2.78-2.78.06-.06A1.8 1.8 0 0 0 4.6 15a1.8 1.8 0 0 0-1.64-1.1H3v-3.8h.08A1.8 1.8 0 0 0 4.7 9a1.8 1.8 0 0 0-.36-1.98l-.06-.06 2.78-2.78.06.06A1.8 1.8 0 0 0 9 4.6a1.8 1.8 0 0 0 1.1-1.64V3h3.8v.08A1.8 1.8 0 0 0 15 4.7a1.8 1.8 0 0 0 1.98-.36l.06-.06 2.78 2.78-.06.06A1.8 1.8 0 0 0 19.4 9a1.8 1.8 0 0 0 1.64 1.1H21v3.8h-.08A1.8 1.8 0 0 0 19.4 15Z" />
    </>
  ),
  "chevron-left": <path d="m15 18-6-6 6-6" />,
  "chevron-right": <path d="m9 18 6-6-6-6" />,
  edit: (
    <>
      <path d="m14 5 5 5L9 20H4v-5z" />
      <path d="m13 6 5 5" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V22M9 22h6" />
    </>
  ),
  waveform: (
    <>
      <path d="M3 10v4m3-7v10m3-13v16m3-11v6m3-9v12m3-8v4m3-6v8" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10 5-3v10l-5-3z" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4M7 9l5-5 5 5" />
      <path d="M4 15v5h16v-5" />
    </>
  ),
  paperclip: (
    <path d="m8.5 12.5 6.4-6.4a3.25 3.25 0 0 1 4.6 4.6l-8.7 8.7a5 5 0 0 1-7.1-7.1l8.3-8.3" />
  ),
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  text: (
    <>
      <path d="M5 5h14M12 5v14M8 19h8" />
    </>
  ),
  play: <path d="m9 6 10 6-10 6z" />,
  cloud: (<>
    <path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.2 9.2 4.5 4.5 0 0 0 7 18Z" />
  </>),
  sun: (<>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
  </>),
  snowflake: (<>
    <path d="M12 2v20M4 7l16 10M4 17 20 7" />
    <path d="m9 4 3-2 3 2m-6 16 3 2 3-2M4 10 4 7l3-1m10 12 3-1v-3M4 14v3l3 1m10-12 3 1v3" />
  </>),
  "cloud-rain": (
    <>
      <path d="M7 17h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.2 8.2 4.5 4.5 0 0 0 7 17Z" />
      <path d="m8 20-1 2m5-2-1 2m5-2-1 2" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m4 17 5-5 4 4 2-2 5 4" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.1 3.4L16.5 8l-3.4 1.1L12 12.5l-1.1-3.4L7.5 8l3.4-1.6zM18 14l.7 2.3L21 17l-2.3.7L18 20l-.7-2.3L15 17l2.3-.7zM6 14l.6 1.9 1.9.6-1.9.6L6 19l-.6-1.9-1.9-.6 1.9-.6z" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="m8.3 10.8 7.4-4.5M8.3 13.2l7.4 4.5" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
};

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

