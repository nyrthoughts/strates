import { useId } from 'react'

const globe = 'M31 101C31 83 4 79 4 47a46 45 0 0 1 92 0c0 32-27 36-27 54Q50 106 31 101Z'
const filament = 'M30 45l7 16L44 41l6 16 6-16 7 20 7-16'

export function Lamp({ on }: { on: boolean }) {
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`

  return (
    <svg className="fbLamp" viewBox="0 0 100 140" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id + '-glass'} cx="50" cy="50" r="54" gradientUnits="userSpaceOnUse">
          <stop stopColor={on ? '#fff4ac' : '#213342'} />
          <stop offset=".42" stopColor={on ? '#ffbc42' : '#233849'} />
          <stop offset=".74" stopColor={on ? '#ec7215' : '#39536a'} />
          <stop offset=".88" stopColor={on ? '#ffb340' : '#607c93'} />
          <stop offset="1" stopColor={on ? '#ac4714' : '#2d465a'} />
        </radialGradient>
        <linearGradient id={id + '-rim'} x2="0" y2="1">
          <stop stopColor={on ? '#fffadd' : '#c6dfed'} />
          <stop offset=".38" stopColor={on ? '#ffe29b' : '#829bad'} />
          <stop offset=".78" stopColor={on ? '#ffc466' : '#517089'} />
          <stop offset="1" stopColor={on ? '#ffc58d' : '#8faabe'} />
        </linearGradient>
        <linearGradient id={id + '-steel'}>
          <stop stopColor="#303f4c" />
          <stop offset=".11" stopColor="#98a6b2" />
          <stop offset=".26" stopColor="#eef3f4" />
          <stop offset=".39" stopColor="#a4afba" />
          <stop offset=".65" stopColor="#465464" />
          <stop offset=".86" stopColor="#92a1ac" />
          <stop offset="1" stopColor="#36414d" />
        </linearGradient>
        <radialGradient id={id + '-heat'}>
          <stop stopColor="#fffed9" />
          <stop offset=".48" stopColor="#ffec8e" stopOpacity=".65" />
          <stop offset="1" stopColor="#ffce54" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={globe} fill={paint('glass')} stroke={paint('rim')} strokeWidth="2.2" />
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Glass stem, lead wires and the coil they suspend. */}
        <path
          d="M36 102Q45 93 45 82V70Q40 64 50 64T55 70V82Q55 93 64 102Z"
          fill={paint('rim')}
          fillOpacity=".26"
          stroke={paint('rim')}
          strokeWidth="1.5"
        />
        <path d="M45 101V78L30 45M55 101V78L70 45M50 64V57" stroke={on ? '#985121' : '#11222f'} strokeWidth="2" />
        <path d="M47 90V74M43 97l2-3" stroke="#fff" strokeOpacity=".52" strokeWidth="1.8" />
        {on && <ellipse cx="50" cy="51" rx="41" ry="34" fill={paint('heat')} />}
        <path d={filament} stroke={on ? '#ff8d0c' : '#102030'} strokeWidth="6" strokeOpacity=".72" />
        <path d={filament} stroke={on ? '#fffff6' : '#9cabb4'} strokeWidth={on ? 3.8 : 1.9} />

        {/* Curved reflections keep the unlit glass visible on the dark stage. */}
        <path d="M12 47Q12 22 34 12Q19 25 12 47Z" fill="white" fillOpacity=".65" />
        <path d="M18 28Q25 16 37 12" stroke="white" strokeWidth="4.5" strokeOpacity=".74" />
        <path d="M44 10l4-.5M15 63l2 4" stroke="white" strokeWidth="3" strokeOpacity=".4" />
        <path d="M81 24Q101 50 74 77Q93 50 81 24Z" fill="white" fillOpacity=".44" />
        <path d="M21 73Q34 86 37 95" stroke="white" strokeWidth="2.5" strokeOpacity=".36" />
      </g>

      {/* Threaded nickel shell and brass contact. */}
      <rect x="42" y="131" width="16" height="8" rx="4" fill="#cea460" />
      <path d="M32 115H68V125L58 135H42L32 125Z" fill="#23303b" stroke="#8693a0" />
      <rect x="31" y="101" width="38" height="25" fill="#1a242e" />
      <rect x="29" y="99" width="42" height="8" rx="3" fill={paint('steel')} stroke="#273749" />
      {on && <rect x="30" y="99" width="40" height="3" rx="1.5" fill="#ffcb7b" fillOpacity=".88" />}
      {[106, 113, 120].map((y) => (
        <g key={y} transform={`translate(30 ${y}) rotate(-5 20 4)`}>
          <rect width="40" height="7" rx="3.5" fill={paint('steel')} stroke="#182633" />
          <path d="M3 1.8H37" stroke="white" strokeOpacity=".45" />
          <path d="M3 5.5H37" stroke="#101e29" strokeOpacity=".4" />
        </g>
      ))}
    </svg>
  )
}
