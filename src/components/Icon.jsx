// Every icon is drawn on a 24x24 grid and uses the current text colour.
const paths = {
  arrow: (
    <>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 12h16m-6-6 6 6-6 6"
      />
    </>
  ),
  chevron: (
    <>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
        d="m4 8 8 8 8-8"
      />
    </>
  ),
  search: (
    <>
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
      >
        <circle cx="10.5" cy="10.5" r="7" />
        <path d="m16 16 5.5 5.5" />
      </g>
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7" r="5" />
      <path d="M2 21c0-6 4-8 10-8s10 2 10 8z" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="4.5" />
      <path d="M1 20c0-5 3-6.5 8-6.500s8 1.5 8 6.500z" />
      <path d="M15 4.300a4 4 0 0 1 0 7.400M17.5 13.500C21 14 23 15.5 23 20h-4c0-3-.5-5-1.5-6.500z" />
    </>
  ),
  mail: (
    <>
      <path d="M2 5h20l-10 8zM2 7.500l10 8 10-8V19H2z" />
    </>
  ),
  mailOutline: (
    <>
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="4" width="19" height="16" rx="2" />
        <path d="m6 8.5 6 5 6-5" />
      </g>
    </>
  ),
  subject: (
    <>
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 8h18M8 12h8M8 16h5" />
      </g>
    </>
  ),
  message: (
    <>
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 20V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v9H6zM8 9h8M8 13h8" />
      </g>
    </>
  ),
  pin: (
    <>
      <path
        fillRule="evenodd"
        d="M12 1a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"
      />
    </>
  ),
  phone: (
    <>
      <path d="M6 2 2.5 4.500C2 13 11 22 19.5 21.500L22 18l-5-4-3 2c-2-1-5-4-6-6l2-3z" />
    </>
  ),
  heart: (
    <>
      <path d="M12 21C4 15 1.5 11.5 1.5 7.8 1.5 4.6 4 2.5 6.8 2.5 9 2.5 11 3.8 12 6c1-2.2 3-3.5 5.2-3.5 2.8 0 5.3 2.1 5.3 5.3 0 3.7-2.5 7.2-10.5 13.200z" />
    </>
  ),
  star: (
    <>
      <path d="m12 1.5 3.2 7 7.6.8-5.7 5.1 1.6 7.500L12 18.100l-6.7 3.8 1.6-7.500L1.2 9.300l7.6-.8z" />
    </>
  ),
  youtube: (
    <>
      <path
        fillRule="evenodd"
        d="M6 4h12a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5zm4 4.500v7l6-3.500z"
      />
    </>
  ),
  linkedin: (
    <>
      <path
        fillRule="evenodd"
        d="M4 1h16a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3zm1 9v9h3v-9zm1.5-5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.400zM10 10v9h3v-5c0-2 3-2 3 0v5h3v-6c0-4-4.5-4-6-1.700V10z"
      />
    </>
  ),
  tag: (
    <>
      <path fillRule="evenodd" d="M2 3.500A1.500 1.500 0 0 1 3.500 2h7.300c.4 0 .8.2 1.100.4l9.600 9.600a1.500 1.500 0 0 1 0 2.100l-7.300 7.300a1.500 1.500 0 0 1-2.100 0L2.400 11.900A1.500 1.500 0 0 1 2 10.800zM7.500 5.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />
    </>
  ),
  login: (
    <>
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 3h4.500A2.500 2.500 0 0 1 21 5.500v13a2.500 2.500 0 0 1-2.500 2.500H14" />
        <path d="M3 12h11M10 8l4 4-4 4" />
      </g>
    </>
  ),
  userPlus: (
    <>
      <circle cx="9" cy="7.500" r="4.200" />
      <path d="M1.500 20.500c0-4 3.400-6.800 7.500-6.800s7.500 2.800 7.500 6.800z" />
      <path d="M19 7.500v6M16 10.500h6" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
  instagram: (
    <>
      <g fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.3" />
      </g>
      <circle cx="17.6" cy="6.4" r="1.4" />
    </>
  ),
  tiktok: (
    <>
      <path d="M16.6 2h-3.4v13.3a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9a6.300 6.300 0 1 0 5.400 6.300V8.600a8 8 0 0 0 4.600 1.500V6.700A4.700 4.700 0 0 1 16.600 2z" />
    </>
  ),
  facebook: (
    <>
      <path d="M23 12a11 11 0 1 0-12.7 10.900v-7.700H7.500V12h2.800V9.600c0-2.8 1.6-4.3 4.2-4.3 1.2 0 2.4.2 2.4.2v2.700h-1.400c-1.3 0-1.8.8-1.8 1.700V12h3l-.5 3.200h-2.500v7.700A11 11 0 0 0 23 12z" />
    </>
  ),
  x: (
    <>
      <path d="M2 2h6.500l5 7L19.5 2h2.600l-7.4 8.600L23 22h-6.500l-5.3-7.500L4.7 22H2l8-9.300zm3.8 2 11.6 16h2L7.9 4z" />
    </>
  ),
  home: (
    <>
      <path d="M12 2 1.5 11l1.5 1.7 1.5-1.200V21H10v-6h4v6h5.500v-9.500l1.5 1.2 1.5-1.700z" />
    </>
  ),
  book: (
    <>
      <path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
      <path d="m8 5 4 3 4-3v8l-4-2.500L8 13z" fill="#0c3e1b" />
    </>
  ),
  certificate: (
    <>
      <path d="M12 1 3 4v9c0 5 4 8 9 10 5-2 9-5 9-10V4z" />
      <path d="M12 7v7m-3.5-3 3.5 3.5 3.5-3.5" stroke="#0c3e1b" strokeWidth="2" fill="none" />
    </>
  ),
  bell: (
    <>
      <path d="M12 1.500c.9 0 1.5.6 1.5 1.500v.7c3 .7 5 3.2 5 6.300v5l2.5 3v1H3v-1l2.5-3v-5c0-3.1 2-5.6 5-6.300V3c0-.9.6-1.5 1.5-1.500zM9.5 20.500h5a2.5 2.5 0 0 1-5 0z" />
    </>
  ),
  logout: (
    <>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.8"
        d="M10 3.500H6a2.5 2.5 0 0 0-2.5 2.500v12A2.5 2.5 0 0 0 6 20.500h4M9 12h12m-4.5-4.500L21 12l-4.5 4.5"
      />
    </>
  ),
  chart: (
    <>
      <path d="m12 1 10 5v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6z" />
      <path d="M7.5 17v-4M12 17V9m4.5 8v-6" stroke="#0c3e1b" strokeWidth="2.2" />
    </>
  ),
  chat: (
    <>
      <path d="M6 2h12a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z" />
      <path d="m6.5 9.5 5.5 4 5.5-4" stroke="#0c3e1b" strokeWidth="2.4" fill="none" />
    </>
  ),
  gear: (
    <>
      <path
        fillRule="evenodd"
        d="M10 1h4l.7 3 2 .9L19.4 3.300l2.3 3.3-1.9 2.3.3 2L23 12.300l-1 4-3 .1-1.5 1.6.6 3-3.7 1.700L12 20.500l-2.4 2.200L6 21l.5-3L5 16.400l-3-.1-1-4L3.9 11l.3-2.100L2.3 6.600l2.3-3.3 2.7 1.6 2-.9zm2 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"
      />
    </>
  ),
  play: (
    <>
      <path d="M7 4.500v15L20 12z" />
    </>
  ),
  playRound: (
    <>
      <path d="M6 4.500c0-2 2-2.5 4-1.500l9 6.200c2 1.6 2 4 0 5.600L10 21c-2 1-4 .5-4-1.500z" />
      <path d="m9.5 8.5 6 3.5-6 3.500z" fill="var(--tick, #fff)" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="11" />
      <path
        d="m7 12.5 3.5 3.5 6.5-7"
        stroke="var(--tick, #fff)"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  calendar: (
    <>
      <path d="M3 4h18v17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M7 1.500V6m10-4.500V6" stroke="currentColor" strokeWidth="3" />
      <path d="M3 9h18M7.5 13h2m2 0h2m2 0h2M7.5 17.500h2m2 0h2m2 0h2" stroke="var(--tick, #fff)" strokeWidth="2" />
    </>
  ),
  bolt: (
    <>
      <path d="M14.5 1 4 13.500h6.500L8.5 23 20 9.500h-7z" />
    </>
  ),
  cap: (
    <>
      <path d="M12 4 .5 9 12 14.5 23.5 9zM5 12.500V17c2 2 4.5 2.8 7 2.800s5-.8 7-2.800v-4.500L12 16zM1.5 10.500h1.400V17l1 2.500H.5l1-2.500z" />
    </>
  ),
  edit: (
    <>
      <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4" />
    </>
  ),
  plus: (
    <>
      <circle cx="12" cy="12" r="11" />
      <path d="M12 7v10M7 12h10" stroke="var(--tick, #fff)" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  playCircle: (
    <>
      <circle cx="12" cy="12" r="11" />
      <path d="M9.5 7.500v9l7-4.500z" fill="var(--tick, #fff)" />
    </>
  ),
  bars: (
    <>
      <rect x="2" y="13" width="5" height="8" rx="1" />
      <rect x="9.5" y="8" width="5" height="13" rx="1" />
      <rect x="17" y="3" width="5" height="18" rx="1" />
    </>
  ),
  arrowUp: (
    <>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.6"
        d="M12 21V4m-6 6 6-6 6 6"
      />
    </>
  ),
  menu: (
    <>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 6h18M3 12h18M3 18h18"
      />
    </>
  ),
  target: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="13" r="8.5" />
      <circle cx="11" cy="13" r="4.5" />
      <path d="M11 13 20 4m-3.5.5L20 4l-.5 3.5" />
    </g>
  ),
  eye: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7S18.5 19 12 19 1.5 12 1.5 12z" />
      <circle cx="12" cy="12" r="3.2" fill="currentColor" />
    </g>
  ),
  image: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="2.5" y="4" width="19" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.8" />
      <path d="m3.5 18 5.5-5.5 4 4 2.5-2.5 5 5" />
    </g>
  ),
  upload: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V4m-4.5 4.5L12 4l4.5 4.5" />
      <path d="M4 14.5v3A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-3" />
    </g>
  ),
  lock: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </g>
  ),
  globe: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19M12 2.5c2.6 2.6 3.9 5.8 3.9 9.5s-1.3 6.9-3.9 9.5c-2.6-2.6-3.9-5.8-3.9-9.5s1.3-6.9 3.9-9.5z" />
    </g>
  ),
  moon: (
    <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  ),
  sun: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </g>
  ),
  courseTile: (
    <>
      <rect x="1" y="1" width="22" height="22" rx="5" fill="url(#gv)" />
      <path d="M6 6.500h12v2.300H6zM6 17.500v-4l4 1.5 2-3 2 2h4v3.500z" fill="#fff" />
    </>
  ),
};

export default function Icon({ name, className = '', style }) {
  return (
    <svg className={`i ${className}`} style={style} viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
