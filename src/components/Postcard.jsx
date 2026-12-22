// An original illustrated "postcard" per destination, so the demo never shows misleading stock photos.
const SCENES = {
  goa: { sky: ['#FFD9A8', '#FF9F6E'], ground: '#1E7A86', accent: '#F6C453', kind: 'sea' },
  bangalore: { sky: ['#E3E7F5', '#B9C3E6'], ground: '#3A4A7A', accent: '#F2A541', kind: 'city' },
  coorg: { sky: ['#DDEED7', '#A9CF9B'], ground: '#3F7D45', accent: '#E9F5E1', kind: 'hills' },
  pondicherry: { sky: ['#FCE7C8', '#F4B183'], ground: '#2C6E9B', accent: '#F2E8D5', kind: 'sea' },
  rishikesh: { sky: ['#CDE7E2', '#8FC1B5'], ground: '#3C7A6B', accent: '#F2A541', kind: 'river' },
  munnar: { sky: ['#DDEED7', '#A9CF9B'], ground: '#3F7D45', accent: '#E9F5E1', kind: 'hills' },
  jaipur: { sky: ['#FBD3C2', '#EE8F79'], ground: '#C8553D', accent: '#F6D6A8', kind: 'arch' },
  manali: { sky: ['#D6E4F5', '#9DB9DE'], ground: '#2F4B6E', accent: '#FFFFFF', kind: 'snow' },
};

export default function Postcard({ city, seed = 0, label, height = 150 }) {
  const sc = SCENES[city] || SCENES.goa;
  const id = `g-${city}-${seed}`;
  const sunX = 60 + ((seed * 37) % 220);
  return (
    <svg className="postcard" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" style={{ height }} role="img" aria-label={label || `${city} illustration`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sc.sky[0]} />
          <stop offset="1" stopColor={sc.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="320" height="150" fill={`url(#${id})`} />
      <circle cx={sunX} cy="52" r="18" fill={sc.accent} opacity="0.9" />
      {sc.kind === 'sea' && (<>
        <path d="M0 100 Q40 92 80 100 T160 100 T240 100 T320 100 V150 H0Z" fill={sc.ground} />
        <path d="M0 116 Q40 108 80 116 T160 116 T240 116 T320 116 V150 H0Z" fill="#000" opacity="0.12" />
        <path d="M240 100 q6 -30 2 -52 M242 50 q-14 -4 -24 6 M242 50 q12 -8 24 0 M242 50 q-4 -12 -16 -14" stroke="#2D3A2E" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>)}
      {sc.kind === 'river' && (<>
        <path d="M0 80 L70 40 L130 85 L190 35 L260 80 L320 50 V150 H0Z" fill={sc.ground} opacity="0.85" />
        <path d="M120 150 Q160 110 150 95 Q180 120 210 150Z" fill="#6FB3C8" />
      </>)}
      {sc.kind === 'hills' && (<>
        <path d="M0 90 Q80 50 160 85 T320 75 V150 H0Z" fill={sc.ground} opacity="0.7" />
        <path d="M0 115 Q90 80 180 110 T320 105 V150 H0Z" fill={sc.ground} />
        {[...Array(9)].map((_, i) => <path key={i} d={`M${10 + i * 36} ${128 + (i % 2) * 6} q12 -8 24 0`} stroke="#9FD39A" strokeWidth="3" fill="none" />)}
      </>)}
      {sc.kind === 'arch' && (<>
        <rect x="0" y="105" width="320" height="45" fill={sc.ground} />
        <path d="M110 105 V62 Q160 20 210 62 V105 H190 V70 Q160 42 130 70 V105Z" fill="#E7A27F" />
        <rect x="100" y="56" width="120" height="8" fill={sc.accent} />
      </>)}
      {sc.kind === 'city' && (<>
        {[[20, 60, 50], [75, 40, 70], [118, 55, 48], [170, 30, 85], [220, 50, 60], [272, 38, 72]].map(([x, w, h], i) => (
          <rect key={i} x={x} y={150 - h - 20} width={w * 0.7} height={h + 20} rx="3" fill={sc.ground} opacity={0.75 + (i % 2) * 0.25} />
        ))}
        <rect x="0" y="130" width="320" height="20" fill="#2E8B57" />
        {[...Array(7)].map((_, i) => <circle key={i} cx={20 + i * 48} cy="128" r="10" fill="#3FA36B" />)}
      </>)}
      {sc.kind === 'snow' && (<>
        <path d="M0 105 L60 45 L110 95 L170 30 L240 100 L290 60 L320 85 V150 H0Z" fill={sc.ground} />
        <path d="M60 45 L48 57 L72 57Z M170 30 L156 46 L184 46Z M290 60 L281 69 L299 69Z" fill={sc.accent} />
        {[...Array(6)].map((_, i) => <path key={i} d={`M${20 + i * 55} 148 l10 -26 l10 26Z`} fill="#1F3A2E" />)}
      </>)}
    </svg>
  );
}
