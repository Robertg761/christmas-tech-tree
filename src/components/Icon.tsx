const glyphs = {
  expand: 'M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zM1 9h2v4h4v2H1zm12 0h2v6H9v-2h4z',
  plus: 'M7 2h2v5h5v2H9v5H7V9H2V7h5z',
  minus: 'M2 7h12v2H2z',
  grid: 'M1 1h6v6H1zm2 2v2h2V3zm6-2h6v6H9zm2 2v2h2V3zM1 9h6v6H1zm2 2v2h2v-2zm6-2h6v6H9zm2 2v2h2v-2z',
  user: 'M5 1h6v1h1v5h-1v1H5V7H4V2h1zm1 2v3h4V3zM3 9h10v1h2v5h-2v-4H3v4H1v-5h2z',
  help: 'M4 1h7v1h2v1h1v4h-2v1h-2v2H7V7h2V6h2V4H5v2H2V3h2zM7 12h3v3H7z',
  close:
    'M2 2h2v1h1v1h1v1h1v1h2V5h1V4h1V3h1V2h2v2h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1H9v-1H7v1H6v1H5v1H4v1H2v-2h1v-1h1v-1h1V9h1V7H5V6H4V5H3V4H2z',
  volume:
    'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zm9-1h1v1h1v4h-1v1h-1zm2-3h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1V4h-1z',
  muted:
    'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zm9-1h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z',
  sparkle: 'M7 1h2v3h1v2h2v1h3v2h-3v1h-2v2H9v3H7v-3H6v-2H4V9H1V7h3V6h2V4h1z',
  next: 'M4 2h3v1h1v1h1v1h1v1h1v1h1v2h-1v1h-1v1H9v1H8v1H7v1H4v-2h1v-1h1v-1h1V9h1V7H7V6H6V5H5V4H4z',
  down: 'M2 5h2v1h1v1h1v1h1v1h2V8h1V7h1V6h1V5h2v3h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4V9H3V8H2z',
  tick: 'M1 7h2v1h1v1h1v1h1V9h1V8h1V7h1V6h1V5h1V4h1V3h2v3h-1v1h-1v1h-1v1h-1v1H9v1H8v1H7v1H5v-1H4v-1H3v-1H2V9H1z',
  mouse: 'M2 1h2v1h2v1h2v1h2v1h2v1h2v2h-4v2h1v1h1v1h1v2h-1v1h-2v-1H9v-1H8v-1H7v-1H6v2H5v1H4v1H2z',
  snow: 'M7 0h2v3h1V2h2v1h-1v1h-1v1H9v2h2V6h1V5h1V4h1v2h-1v1h3v2h-3v1h1v2h-1v-1h-1v-1h-1V9H9v2h1v1h1v1h1v1h-2v-1H9v3H7v-3H6v1H4v-1h1v-1h1v-1h1V9H5v1H4v1H3v1H2v-2h1V9H0V7h3V6H2V4h1v1h1v1h1v1h2V5H6V4H5V3H4V2h2v1h1z',
  pause: 'M3 2h4v12H3zm6 0h4v12H9z',
  play: 'M3 1h2v1h2v1h2v1h1v1h2v1h1v1h2v2h-2v1h-1v1h-2v1H9v1H7v1H5v1H3z',
}
export type IconId = keyof typeof glyphs
export function Icon({
  name,
  size = 20,
  className = '',
}: {
  name: IconId
  size?: number
  className?: string
}) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
    >
      <path fillRule="evenodd" d={glyphs[name]} />
    </svg>
  )
}
