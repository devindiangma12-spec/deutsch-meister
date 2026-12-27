"use client";
/** Hand-rolled SVG icon set — replaces every UI emoji.
 *  No dependency, tree-shaken by name, colored via currentColor or
 *  the built-in brand tints below. Flags are real SVG stripes. */
const PATHS: Record<string, React.ReactNode> = {
  check: <path d="M20 6 9 17l-5-5" />,
  x: <><path d="M18 6 6 18M6 6l12 12" /></>,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  volume: <><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>,
  star: <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z" />,
  crown: <path d="m3 18 1.5-9L10 13l2-7 2 7 5.5-4L21 18z" />,
  party: <><path d="m5 21 3.5-10L18 7.5 14.5 17z" /><path d="M17 3v2M21 6h-2M20 2l-1.5 1.5" /></>,
  bulb: <><path d="M9 18h6M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z" /></>,
  chat: <path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z" />,
  headphones: <><path d="M4 15v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="7" rx="2" /><rect x="17" y="14" width="4" height="7" rx="2" /></>,
  trophy: <><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0z" /><path d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1" /></>,
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 19v3" /></>,
  book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></>,
  game: <><rect x="2" y="7" width="20" height="11" rx="5" /><path d="M7 11v4M5 13h4" /><circle cx="16" cy="11" r="1" fill="currentColor" /><circle cx="18.5" cy="14" r="1" fill="currentColor" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></>,
  muscle: <path d="M6 20v-6a6 6 0 1 1 12 0v6M6 14H3v6h3M18 14h3v6h-3" />,
  wave: <path d="M8 12V6a1.5 1.5 0 0 1 3 0v5V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v7c0 5-3 9-8 9S4 18 3 14l-1-4c-.2-1.2 1.4-1.8 2-.7L5.5 12" />,
  point: <path d="M9 11V5a1.5 1.5 0 0 1 3 0v6l4.5 1.5c1 .3 1.5 1.5 1 2.5l-2 4c-.6 1.2-1.8 2-3.2 2H9a4 4 0 0 1-3.2-1.6L3 15c-.6-.8-.3-2 .7-2.3.6-.2 1.3 0 1.8.5L7 14.5V7a1.5 1.5 0 0 1 2-1.4" />,
  pen: <path d="m17 3 4 4L8 20l-5 1 1-5zM15 5l4 4" />,
  books: <><path d="M4 3v18M8 3v18M4 7h4M4 17h4" /><path d="m11 5 4-1.5L20 19l-4 1.5z" /></>,
  blocks: <><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /><rect x="8" y="3" width="8" height="8" rx="1" /></>,
  letters: <><path d="M4 20 9 5l5 15M5.8 15h6.4" /><path d="M16 20v-9a3 3 0 0 1 6 0" /></>,
  alert: <><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17.5v.5" /></>,
  route: <><circle cx="6" cy="19" r="3" /><circle cx="18" cy="5" r="3" /><path d="M9 19h7a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8" strokeDasharray="3 3" /></>,
  cards: <><rect x="3" y="6" width="13" height="16" rx="2" transform="rotate(-6 9 14)" /><rect x="9" y="3" width="13" height="16" rx="2" transform="rotate(6 15 11)" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></>,
  ear: <path d="M6 10a6 6 0 0 1 12 0c0 4-3 5-3 8a3 3 0 0 1-6 0" />,
  gear: <><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" /></>,
  phone: <rect x="7" y="2" width="10" height="20" rx="2" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>,
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />,
  bot: <><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 8V4M8 4h8" /><circle cx="9" cy="14" r="1" fill="currentColor" /><circle cx="15" cy="14" r="1" fill="currentColor" /></>,
  thumb: <path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM7 11l4-7c1.5 0 2.5 1 2.3 2.5L12.5 10H20a2 2 0 0 1 2 2.4l-1.2 6A2 2 0 0 1 18.8 20H7" />,
  home: <path d="m3 11 9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.6M17.5 14.4A6.5 6.5 0 0 1 21.5 20" /></>,
  flask: <path d="M10 2v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8V2M8 2h8M7.5 15h9" />,
  heart: <path d="M12 20.5S3.5 15.5 3.5 9.3A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.5 3.3c0 6.2-8.5 11.2-8.5 11.2z" />,
  flame: <path d="M12 22c4 0 7-2.8 7-7 0-3-2-5.5-3.5-7C14 6.5 13 4.5 13 2c-3 2-5 5-5 8-1-.5-1.8-1.5-2.2-3C5 8.5 5 10.5 5 13c0 5 3 9 7 9z" />,
  refresh: <path d="M21 12a9 9 0 1 1-2.6-6.3M21 3v6h-6" />,
  shuffle: <path d="M3 6h4l10 12h4M3 18h4l2.5-3M13.5 9 17 6h4M18 3l3 3-3 3M18 15l3 3-3 3" />,
  key: <><circle cx="8" cy="15" r="5" /><path d="m11.5 11.5 9-9M17 4l3 3M14 7l2.5 2.5" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  puzzle: <path d="M9 4a2 2 0 1 1 4 0h7v7a2 2 0 1 0 0 4v5h-7a2 2 0 1 1-4 0H4v-7a2 2 0 1 0 0-4V4z" />,
  flag: <path d="M5 21V4m0 1h12l-2.5 3.5L17 12H5" />,
  sprout: <><path d="M12 21v-8" /><path d="M12 13C12 9 9 6 4.5 6c0 4.5 3 7 7.5 7zM12 11c0-4 3-7 7.5-7 0 4.5-3 7-7.5 7z" /></>,
  cart: <><circle cx="9" cy="20" r="1.6" /><circle cx="18" cy="20" r="1.6" /><path d="M2 3h3l2.6 12.5a2 2 0 0 0 2 1.5h8.7a2 2 0 0 0 2-1.6L22 7H6" /></>,
  briefcase: <><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M9 8V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v2M3 13h18" /></>,
  grad: <path d="m12 4 10 5-10 5L2 9zM6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5M22 9v6" />,
  coffee: <><path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2.5 2.5 0 0 1 0 5h-2M7 5c0-1 .8-1 .8-2M11 5c0-1 .8-1 .8-2" /></>,
  map: <path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2-6-2zM9 4v14M15 6v14" />,
  smile: <><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" /><circle cx="9" cy="10" r="1" fill="currentColor" /><circle cx="15" cy="10" r="1" fill="currentColor" /></>,
  turtle: <><path d="M4 16a8 6 0 0 1 16 0zM20 16l3-2M7 20h.01M17 20h.01M9 12h6" /></>,
  fox: <path d="M5 3l4 3h6l4-3-1 7c0 5-2.7 8-6 11-3.3-3-6-6-6-11zM9 12h.01M15 12h.01M12 17l-1.2-1.4h2.4z" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5A2.5 2.5 0 1 1 12 12.5V14M12 17.5v.5" /></>,
  play: <path d="M7 4.5v15l13-7.5z" />,
  arrow: <path d="M4 12h15M13 5l7 7-7 7" />,
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.5 5.5l3 3M15.5 15.5l3 3M18.5 5.5l-3 3M8.5 15.5l-3 3" />,
  new: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M7 15V9l5 6V9M16 9v6M16 9h3M16 12h2.5M16 15h3" /></>,
  medical: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a3 3 0 0 1 6 0v2M12 11v6M9 14h6" /></>,
  sos: <><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  mirror: <><rect x="6" y="3" width="12" height="15" rx="6" /><path d="M12 18v3M8 21h8" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m4 18 5-5 3 3 3-3 5 5" /></>,
  suitcase: <><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M9 8V6a3 3 0 0 1 6 0v2M4 13h16" /></>,
};
const TINTS: Record<string, string> = {
  check: "#16a34a", x: "#dc2626", lock: "#64748b", volume: "#0284c7", star: "#f59e0b",
  crown: "#f59e0b", party: "#dc2626", bulb: "#f59e0b", chat: "#0284c7", headphones: "#7c3aed",
  trophy: "#f59e0b", mic: "#dc2626", book: "#0284c7", game: "#7c3aed", target: "#dc2626",
  flame: "#ea580c", heart: "#dc2626", fox: "#ea580c", sprout: "#16a34a", bolt: "#f59e0b",
  globe: "#0284c7", route: "#0284c7", cards: "#0891b2", flag: "#dc2626", alert: "#d97706",
};
export function Flag({ code, className = "" }: { code: string; className?: string }) {
  const de = code === "de";
  return (
    <svg viewBox="0 0 24 16" className={`inline-block h-[0.85em] w-[1.25em] shrink-0 rounded-[3px] ring-1 ring-black/15 ${className}`} aria-hidden="true">
      {de ? (<><rect width="24" height="5.4" fill="#1f2937" /><rect y="5.4" width="24" height="5.3" fill="#dc2626" /><rect y="10.7" width="24" height="5.3" fill="#facc15" /></>)
        : (<><rect width="8" height="16" fill="#1d4ed8" /><rect x="8" width="8" height="16" fill="#fff" /><rect x="16" width="8" height="16" fill="#dc2626" /></>)}
    </svg>
  );
}
export default function Icon({ name, className = "h-5 w-5", colored = true }: { name?: string | null; className?: string; colored?: boolean }) {
  if (!name) return null;
  if (name === "flag-de") return <Flag code="de" className={className} />;
  if (name === "flag-fr") return <Flag code="fr" className={className} />;
  const body = PATHS[name] ?? PATHS.spark;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={colored ? (TINTS[name] ?? "currentColor") : "currentColor"}
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className={`inline-block shrink-0 align-[-0.18em] ${className}`} aria-hidden="true">{body}</svg>
  );
}
