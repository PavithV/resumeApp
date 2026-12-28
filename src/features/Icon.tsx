const PATHS = {
  profile:
    'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M5 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1',
  work: 'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 13h18',
  education:
    'M12 5L2 10l10 5 10-5zM6 12.5V17c3.5 2.7 8.5 2.7 12 0v-4.5M22 10v6',
  skills: 'M4 6h16M4 12h11M4 18h6',
  projects:
    'M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  awards: 'M6 9a6 6 0 1 0 12 0a6 6 0 1 0-12 0M8.5 14.5L7 22l5-3 5 3-1.5-7.5',
  pdf: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 15l2 2 4-4',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 18l6-6-6-6',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  check: 'M20 6L9 17l-5-5',
  plus: 'M12 5v14M5 12h14',
  copy: 'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM4 16a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 1',
  save: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  delete: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5'
}

/** Only decoration: the button or the text next to it says what it means */
export function Icon({
  name,
  isSmall = false
}: {
  name: keyof typeof PATHS
  isSmall?: boolean
}) {
  return (
    <svg
      className={isSmall ? 'icon small' : 'icon'}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
