// Deterministic pixel stars, drifting day clouds & falling square snowflakes
const PIXEL_STARS = [
  { left: '4%', top: '8%', size: 2, dur: '4.2s', delay: '0s' },
  { left: '11%', top: '19%', size: 3, dur: '5.1s', delay: '0.8s' },
  { left: '17%', top: '6%', size: 2, dur: '3.6s', delay: '1.4s' },
  { left: '24%', top: '14%', size: 2, dur: '4.8s', delay: '0.4s' },
  { left: '31%', top: '24%', size: 3, dur: '5.6s', delay: '2.1s' },
  { left: '38%', top: '9%', size: 2, dur: '4.0s', delay: '1.2s' },
  { left: '46%', top: '16%', size: 2, dur: '4.9s', delay: '0.6s' },
  { left: '53%', top: '7%', size: 3, dur: '3.8s', delay: '1.9s' },
  { left: '61%', top: '20%', size: 2, dur: '5.2s', delay: '0.2s' },
  { left: '68%', top: '11%', size: 2, dur: '4.4s', delay: '1.6s' },
  { left: '74%', top: '26%', size: 2, dur: '3.9s', delay: '2.5s' },
  { left: '89%', top: '24%', size: 3, dur: '4.7s', delay: '0.9s' },
  { left: '94%', top: '10%', size: 2, dur: '5.4s', delay: '1.3s' },
  { left: '7%', top: '36%', size: 2, dur: '4.5s', delay: '2.0s' },
  { left: '28%', top: '42%', size: 2, dur: '5.0s', delay: '0.5s' },
  { left: '65%', top: '39%', size: 2, dur: '4.3s', delay: '1.1s' },
  { left: '83%', top: '41%', size: 2, dur: '5.5s', delay: '2.2s' },
  { left: '96%', top: '35%', size: 2, dur: '4.1s', delay: '0.7s' },
];

const SNOWFLAKES = Array.from({ length: 46 }, (_, i) => {
  const left = ((i * 37 + 11) % 98) + 1;
  const size = [3, 3, 4, 2, 3, 5, 3, 4][i % 8];
  const dur = 10 + ((i * 7) % 13);
  const delay = -((i * 1.9) % 18);
  const drift = `${(i % 2 === 0 ? 1 : -1) * (14 + ((i * 11) % 28))}px`;
  const opacity = (0.45 + ((i * 13) % 42) / 100).toFixed(2);
  return { id: i, left: `${left}%`, size, dur: `${dur}s`, delay: `${delay}s`, drift, opacity };
});

function PixelTree({ x, y, scale = 1, isDay = false }) {
  const c1 = isDay ? '#0d9488' : '#154c4c';
  const c2 = isDay ? '#0f766e' : '#124143';
  const c3 = isDay ? '#115e59' : '#0f373a';
  const c4 = isDay ? '#134e4a' : '#0d2f33';
  const c5 = isDay ? '#0f4c4c' : '#0a272b';
  const snowHi = isDay ? '#ffffff' : '#e2e8f0';
  const snowMid = isDay ? '#e0f2fe' : '#cbd5e1';
  const trunk = isDay ? '#78350f' : '#451a03';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x="4" y="16" width="2" height="4" fill={trunk} />
      <rect x="4" y="0" width="2" height="2" fill={snowHi} />
      <rect x="3" y="2" width="4" height="2" fill={c1} />
      <rect x="2" y="4" width="6" height="2" fill={c2} />
      <rect x="2" y="4" width="2" height="1" fill={snowHi} />
      <rect x="6" y="4" width="2" height="1" fill={snowMid} />
      <rect x="1" y="6" width="8" height="3" fill={c3} />
      <rect x="3" y="7" width="2" height="1" fill={snowMid} />
      <rect x="0" y="9" width="10" height="3" fill={c4} />
      <rect x="0" y="9" width="3" height="1" fill={snowHi} />
      <rect x="7" y="9" width="3" height="1" fill={snowMid} />
      <rect x="-1" y="12" width="12" height="4" fill={c5} />
      <rect x="-1" y="12" width="2" height="1" fill={snowHi} />
      <rect x="4" y="13" width="2" height="1" fill={snowMid} />
      <rect x="9" y="12" width="2" height="1" fill={snowHi} />
    </g>
  );
}

function PixelCloud({ className, style }) {
  return (
    <svg
      width="84"
      height="28"
      viewBox="0 0 21 7"
      shapeRendering="crispEdges"
      className={className}
      style={style}
    >
      <rect x="5" y="1" width="5" height="2" fill="#ffffff" />
      <rect x="11" y="2" width="5" height="2" fill="#ffffff" />
      <rect x="2" y="3" width="17" height="2" fill="#f8fafc" />
      <rect x="1" y="4" width="19" height="2" fill="#e0f2fe" />
      <rect x="4" y="2" width="12" height="2" fill="#ffffff" />
    </svg>
  );
}

export default function WinterBackdrop({ snowEnabled, theme = 'night' }) {
  const isDay = theme === 'day';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Smoothly crossfading Cozy Night & Snowy Day sky layers */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDay ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 84% 14%, rgba(253, 230, 138, 0.14), transparent 58%), radial-gradient(ellipse 80% 50% at 22% 8%, rgba(56, 189, 248, 0.10), transparent 62%), linear-gradient(180deg, #0b1120 0%, #0f172a 32%, #171a3b 68%, #1e1b4b 100%)',
        }}
      />
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDay ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 55% 40% at 85% 15%, rgba(254, 240, 138, 0.55), transparent 60%), radial-gradient(ellipse 80% 50% at 20% 10%, rgba(186, 230, 253, 0.6), transparent 60%), linear-gradient(180deg, #bae6fd 0%, #e0f2fe 38%, #f0f9ff 72%, #f8fafc 100%)',
        }}
      />

      {/* Twinkling Pixel Stars (Night only) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          isDay ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {PIXEL_STARS.map((star, idx) => (
          <span
            key={idx}
            className="pixel-star"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              '--tw-dur': star.dur,
              '--tw-delay': star.delay,
            }}
          />
        ))}
      </div>

      {/* Soft Pixel Winter Clouds (Day only) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          isDay ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <PixelCloud
          className="pixel-cloud absolute top-16 left-[8%] opacity-85"
          style={{ '--cl-dur': '30s', '--cl-delay': '0s' }}
        />
        <PixelCloud
          className="pixel-cloud absolute top-28 left-[42%] scale-75 opacity-75"
          style={{ '--cl-dur': '38s', '--cl-delay': '-8s' }}
        />
        <PixelCloud
          className="pixel-cloud absolute top-20 right-[24%] scale-90 opacity-80"
          style={{ '--cl-dur': '34s', '--cl-delay': '-14s' }}
        />
      </div>

      {/* Glowing Pixel Moon (Night) / Warm Morning Pixel Sun (Day) */}
      <div className="absolute top-14 right-[7%] sm:top-20 sm:right-[10%]">
        <div
          className="absolute -inset-8 rounded-full blur-2xl transition-colors duration-500"
          style={{
            background: isDay ? 'rgba(253, 224, 71, 0.35)' : 'rgba(254, 243, 199, 0.20)',
          }}
        />
        {isDay ? (
          <svg
            width="56"
            height="56"
            viewBox="0 0 15 15"
            shapeRendering="crispEdges"
            className="relative drop-shadow-[0_0_20px_rgba(251,191,36,0.55)]"
          >
            {/* Pixel sun rays */}
            <rect x="7" y="0" width="1" height="2" fill="#fcd34d" />
            <rect x="7" y="13" width="1" height="2" fill="#fcd34d" />
            <rect x="0" y="7" width="2" height="1" fill="#fcd34d" />
            <rect x="13" y="7" width="2" height="1" fill="#fcd34d" />
            <rect x="2" y="2" width="1" height="1" fill="#fde68a" />
            <rect x="12" y="2" width="1" height="1" fill="#fde68a" />
            <rect x="2" y="12" width="1" height="1" fill="#fde68a" />
            <rect x="12" y="12" width="1" height="1" fill="#fde68a" />
            {/* Sun disc */}
            <rect x="5" y="3" width="5" height="1" fill="#fde047" />
            <rect x="4" y="4" width="7" height="1" fill="#fef08a" />
            <rect x="3" y="5" width="9" height="5" fill="#fef08a" />
            <rect x="4" y="10" width="7" height="1" fill="#fde047" />
            <rect x="5" y="11" width="5" height="1" fill="#fcd34d" />
            <rect x="5" y="5" width="5" height="4" fill="#fef9c3" />
          </svg>
        ) : (
          <svg
            width="52"
            height="52"
            viewBox="0 0 13 13"
            shapeRendering="crispEdges"
            className="relative drop-shadow-[0_0_16px_rgba(253,230,138,0.45)]"
          >
            <rect x="4" y="1" width="5" height="1" fill="#fef3c7" />
            <rect x="2" y="2" width="9" height="1" fill="#fef3c7" />
            <rect x="2" y="3" width="9" height="1" fill="#fde68a" />
            <rect x="1" y="4" width="11" height="5" fill="#fef3c7" />
            <rect x="2" y="9" width="9" height="1" fill="#fde68a" />
            <rect x="2" y="10" width="9" height="1" fill="#fef3c7" />
            <rect x="4" y="11" width="5" height="1" fill="#fde68a" />
            <rect x="4" y="4" width="2" height="2" fill="#f5d07a" />
            <rect x="8" y="6" width="2" height="2" fill="#f5d07a" />
            <rect x="5" y="8" width="1" height="1" fill="#f5d07a" />
          </svg>
        )}
      </div>

      {/* Falling Square Pixel Snow (white-ice at night, soft sky-blue in daylight) */}
      {snowEnabled && (
        <div className="absolute inset-0 overflow-hidden">
          {SNOWFLAKES.map((flake) => (
            <span
              key={flake.id}
              className="pixel-snowflake"
              style={{
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                '--sf-dur': flake.dur,
                '--sf-delay': flake.delay,
                '--sf-drift': flake.drift,
                '--sf-opacity': flake.opacity,
              }}
            />
          ))}
        </div>
      )}

      {/* Pinned Cozy Pixel-Art Winter Horizon */}
      <div className="absolute right-0 bottom-0 left-0 h-44 sm:h-56 lg:h-64">
        <div
          className="cabin-glow absolute right-[13%] bottom-6 h-28 w-44 rounded-full blur-2xl transition-opacity duration-500 sm:right-[18%] sm:h-36 sm:w-56"
          style={{
            background: isDay ? 'rgba(251, 191, 36, 0.14)' : 'rgba(251, 191, 36, 0.24)',
          }}
        />

        <svg
          viewBox="0 0 320 82"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
          className="h-full w-full"
        >
          {/* Distant pixel mountains */}
          <polygon
            points="0,82 0,46 18,32 34,42 56,28 84,46 112,34 142,48 176,30 206,44 238,34 274,46 300,32 320,42 320,82"
            fill={isDay ? '#93c5fd' : '#182042'}
          />
          <polygon
            points="56,28 62,32 54,32 50,35 46,34"
            fill={isDay ? '#ffffff' : '#475569'}
            opacity={isDay ? '0.9' : '0.55'}
          />
          <polygon
            points="176,30 183,35 174,35 170,38 166,35"
            fill={isDay ? '#ffffff' : '#475569'}
            opacity={isDay ? '0.9' : '0.55'}
          />
          <polygon
            points="18,32 24,36 16,36 12,38"
            fill={isDay ? '#f0f9ff' : '#475569'}
            opacity={isDay ? '0.85' : '0'}
          />
          <polygon
            points="300,32 306,36 298,36 293,38"
            fill={isDay ? '#f0f9ff' : '#475569'}
            opacity={isDay ? '0.85' : '0'}
          />

          {/* Far snow-capped rolling hill */}
          <path
            d="M0 54 H40 V52 H72 V50 H112 V52 H148 V55 H188 V52 H232 V50 H282 V53 H320 V82 H0 Z"
            fill={isDay ? '#bae6fd' : '#1e293b'}
          />
          <path
            d="M0 54 H40 V52 H72 V50 H112 V52 H148 V55 H188 V52 H232 V50 H282 V53 H320 V55 H282 V52 H232 V54 H188 V57 H148 V54 H112 V52 H72 V54 H40 V56 H0 Z"
            fill={isDay ? '#f8fafc' : '#94a3b8'}
            opacity={isDay ? '0.92' : '0.48'}
          />

          {/* Left forest pines */}
          <PixelTree x={8} y={40} scale={1.1} isDay={isDay} />
          <PixelTree x={22} y={46} scale={0.9} isDay={isDay} />
          <PixelTree x={36} y={38} scale={1.25} isDay={isDay} />
          <PixelTree x={58} y={47} scale={0.85} isDay={isDay} />
          <PixelTree x={92} y={44} scale={0.95} isDay={isDay} />
          <PixelTree x={118} y={48} scale={0.8} isDay={isDay} />

          {/* Right pines framing the cabin */}
          <PixelTree x={198} y={42} scale={1.1} isDay={isDay} />
          <PixelTree x={274} y={40} scale={1.2} isDay={isDay} />
          <PixelTree x={294} y={44} scale={1.0} isDay={isDay} />
          <PixelTree x={308} y={47} scale={0.85} isDay={isDay} />

          {/* Foreground snowdrifts */}
          <path
            d="M0 64 H32 V62 H68 V60 H108 V62 H152 V64 H196 V62 H256 V61 H296 V63 H320 V82 H0 Z"
            fill={isDay ? '#e0f2fe' : '#cbd5e1'}
          />
          <path
            d="M0 64 H32 V62 H68 V60 H108 V62 H152 V64 H196 V62 H256 V61 H296 V63 H320 V66 H296 V65 H256 V64 H196 V66 H152 V67 H108 V65 H68 V63 H32 V66 H0 Z"
            fill={isDay ? '#ffffff' : '#f1f5f9'}
          />
          <rect
            x="0"
            y="74"
            width="320"
            height="8"
            fill={isDay ? '#bae6fd' : '#94a3b8'}
            opacity={isDay ? '0.6' : '0.35'}
          />

          {/* Warm amber light spill cast from cabin windows */}
          <rect x="218" y="61" width="34" height="5" fill="#fde68a" opacity={isDay ? '0.24' : '0.34'} />
          <rect x="223" y="62" width="24" height="6" fill="#fbbf24" opacity={isDay ? '0.14' : '0.22'} />
          <rect x="231" y="63" width="12" height="5" fill="#f59e0b" opacity={isDay ? '0.1' : '0.16'} />

          {/* Pixel Cabin: Warm Red/Wood Nordic cabin in Daylight, Cozy Timber cabin at Night */}
          <g transform="translate(216, 30)">
            {/* Stone Chimney */}
            <rect x="30" y="5" width="6" height="12" fill={isDay ? '#64748b' : '#475569'} />
            <rect x="31" y="6" width="2" height="2" fill={isDay ? '#94a3b8' : '#64748b'} />
            <rect x="33" y="9" width="2" height="2" fill={isDay ? '#94a3b8' : '#64748b'} />
            <rect x="29" y="4" width="8" height="2" fill={isDay ? '#cbd5e1' : '#94a3b8'} />
            <rect x="29" y="3" width="3" height="1" fill="#ffffff" />
            <rect x="34" y="3" width="3" height="1" fill="#f1f5f9" />

            {/* Rising pixel smoke curls */}
            <rect x="31" y="0" width="3" height="2" fill={isDay ? '#cbd5e1' : '#cbd5e1'} className="pixel-smoke-1" />
            <rect x="32" y="-1" width="3" height="2" fill={isDay ? '#94a3b8' : '#e2e8f0'} className="pixel-smoke-2" />
            <rect x="30" y="1" width="2" height="2" fill={isDay ? '#cbd5e1' : '#94a3b8'} className="pixel-smoke-3" />

            {/* Cabin body walls */}
            <rect x="4" y="19" width="34" height="13" fill={isDay ? '#b91c1c' : '#78350f'} />
            <rect x="4" y="21" width="34" height="1" fill={isDay ? '#991b1b' : '#5c280a'} />
            <rect x="4" y="24" width="34" height="1" fill={isDay ? '#991b1b' : '#5c280a'} />
            <rect x="4" y="27" width="34" height="1" fill={isDay ? '#991b1b' : '#5c280a'} />
            <rect x="4" y="30" width="34" height="2" fill={isDay ? '#7f1d1d' : '#451a03'} />
            {/* Crisp white corner trim in daylight */}
            {isDay && (
              <>
                <rect x="4" y="19" width="1" height="13" fill="#f8fafc" />
                <rect x="37" y="19" width="1" height="13" fill="#f8fafc" />
              </>
            )}

            {/* Gable peak */}
            <polygon points="4,19 21,6 38,19" fill={isDay ? '#dc2626' : '#92400e'} />
            <rect x="19" y="11" width="4" height="3" fill="#fbbf24" className="cabin-glow" />
            <rect x="20" y="11" width="2" height="3" fill="#fef3c7" />
            <rect x="19" y="12" width="4" height="1" fill={isDay ? '#78350f' : '#78350f'} />

            {/* Snow-draped pitched roof */}
            <polygon points="0,20 21,4 42,20 39,21 21,7 3,21" fill={isDay ? '#ffffff' : '#f1f5f9'} />
            <polygon points="2,19 21,5 40,19 38,20 21,7 4,20" fill={isDay ? '#e0f2fe' : '#cbd5e1'} />
            <rect x="2" y="20" width="2" height="2" fill={isDay ? '#ffffff' : '#e2e8f0'} />
            <rect x="9" y="20" width="3" height="1" fill="#ffffff" />
            <rect x="17" y="20" width="2" height="1" fill="#ffffff" />
            <rect x="26" y="20" width="3" height="1" fill="#ffffff" />
            <rect x="35" y="20" width="2" height="2" fill={isDay ? '#ffffff' : '#e2e8f0'} />

            {/* Cozy string lights along eaves */}
            <rect x="6" y="20" width="1" height="1" fill="#fde68a" className="cabin-glow" />
            <rect x="11" y="20" width="1" height="1" fill="#fbbf24" className="cabin-glow" />
            <rect x="15" y="20" width="1" height="1" fill="#38bdf8" />
            <rect x="24" y="20" width="1" height="1" fill="#fde68a" className="cabin-glow" />
            <rect x="29" y="20" width="1" height="1" fill="#fbbf24" className="cabin-glow" />
            <rect x="34" y="20" width="1" height="1" fill="#38bdf8" />

            {/* Left warm window */}
            <rect x="8" y="23" width="6" height="5" fill={isDay ? '#f8fafc' : '#451a03'} />
            <rect x="9" y="24" width="4" height="3" fill={isDay ? '#fde68a' : '#fbbf24'} className="cabin-glow" />
            <rect x="10" y="24" width="2" height="2" fill="#fef3c7" />
            <rect x="11" y="24" width="1" height="3" fill={isDay ? '#92400e' : '#78350f'} />
            <rect x="9" y="25" width="4" height="1" fill={isDay ? '#92400e' : '#78350f'} />

            {/* Wooden center door + lantern */}
            <rect x="18" y="23" width="6" height="9" fill={isDay ? '#f8fafc' : '#451a03'} />
            <rect x="19" y="24" width="4" height="8" fill={isDay ? '#78350f' : '#5c280a'} />
            <rect x="22" y="28" width="1" height="1" fill="#fde68a" />
            <rect x="16" y="25" width="1" height="2" fill="#fbbf24" className="cabin-glow" />

            {/* Right warm window */}
            <rect x="28" y="23" width="6" height="5" fill={isDay ? '#f8fafc' : '#451a03'} />
            <rect x="29" y="24" width="4" height="3" fill={isDay ? '#fde68a' : '#fbbf24'} className="cabin-glow" />
            <rect x="30" y="24" width="2" height="2" fill="#fef3c7" />
            <rect x="31" y="24" width="1" height="3" fill={isDay ? '#92400e' : '#78350f'} />
            <rect x="29" y="25" width="4" height="1" fill={isDay ? '#92400e' : '#78350f'} />

            {/* Firewood stack */}
            <rect x="38" y="28" width="4" height="4" fill="#5c280a" />
            <rect x="39" y="29" width="1" height="1" fill="#92400e" />
            <rect x="41" y="30" width="1" height="1" fill="#92400e" />
            <rect x="38" y="27" width="4" height="1" fill="#ffffff" />
          </g>

          {/* Pathway lantern post */}
          <g transform="translate(202, 54)">
            <rect x="1" y="2" width="1" height="8" fill={isDay ? '#475569' : '#475569'} />
            <rect x="0" y="1" width="3" height="2" fill="#fbbf24" className="cabin-glow" />
            <rect x="1" y="1" width="1" height="1" fill="#fef3c7" />
          </g>
        </svg>
      </div>
    </div>
  );
}
