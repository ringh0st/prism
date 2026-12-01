import { useMemo } from 'react';
import { ADVENT_DAYS } from '../../game/advent.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { HOUSES, HOUSE_LOOKS, PATH_POINTS, TOWER, CLOCK, VILLAGE_HEIGHT, VILLAGE_WIDTH } from './villageLayout.js';
import styles from './AdventScreen.module.css';

/** A soft curve through the points (Catmull-Rom as cubic Béziers). */
function smoothPath(points) {
  return points.reduce((d, p, i) => {
    if (i === 0) return `M${p.x} ${p.y}`;
    const a = points[i - 2] ?? points[i - 1];
    const b = points[i - 1];
    const c = points[i + 1] ?? p;
    return `${d} C${b.x + (p.x - a.x) / 6} ${b.y + (p.y - a.y) / 6} ${p.x - (c.x - b.x) / 6} ${p.y - (c.y - b.y) / 6} ${p.x} ${p.y}`;
  }, '');
}

/** Little bulbs along the garland between two houses: lit once both houses are. */
function Garland({ from, to, isLit }) {
  const bulbs = [0.25, 0.5, 0.75].map((f) => ({
    x: from.x + (to.x - from.x) * f,
    // The string sags a little between the houses.
    y: from.y - 34 + (to.y - from.y) * f + Math.sin(Math.PI * f) * 9,
  }));
  return (
    <g className={isLit ? styles.garlandLit : styles.garland}>
      <path d={`M${from.x} ${from.y - 34} Q${(from.x + to.x) / 2} ${(from.y + to.y) / 2 - 22} ${to.x} ${to.y - 34}`} className={styles.string} />
      {bulbs.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={3.2} className={styles.bulb} style={{ '--i': i }} />
      ))}
    </g>
  );
}

/** One day's house: walls, a snowy roof, the day on a round plaque, a window and a lantern on a post. */
function House({ house, state, isJustLit, onTap, label }) {
  const look = HOUSE_LOOKS[(house.day * 3) % HOUSE_LOOKS.length];
  const isBig = house.day === ADVENT_DAYS;
  return (
    <g
      transform={`translate(${house.x} ${house.y})${isBig ? ' scale(1.18)' : ''}`}
      className={`${styles.house} ${styles[state]} ${isJustLit ? styles.justLit : ''}`}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={onTap}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onTap();
        }
      }}
    >
      {/* The warm light round a lit house, and the ring that calls for a tap on a ready one */}
      <circle cx="0" cy="-26" r="58" className={styles.houseGlow} />
      <circle cx="0" cy="-26" r="40" className={styles.readyRing} />
      <ellipse cx="0" cy="2" rx="32" ry="6" className={styles.houseShadow} />
      <g className={styles.houseBody}>
        <rect x="11" y="-60" width="8" height="16" rx="1.5" fill={look.roof} />
        <rect x="-24" y="-38" width="48" height="38" rx="3" fill={look.wall} />
        <path d="M-30 -36 L0 -62 L30 -36 Z" fill={look.roof} strokeLinejoin="round" stroke={look.roof} strokeWidth="4" />
        {/* Snow on the roof, with a few drips */}
        <path
          d="M-31 -37 L0 -64 L31 -37 Q27 -33 23 -37 Q19 -32 14 -37 Q9 -34 4 -38 Q-2 -33 -8 -38 Q-13 -34 -18 -38 Q-23 -33 -27 -37 Z"
          className={styles.snowCap}
        />
        <rect x="9" y="-62" width="12" height="4" rx="2" className={styles.snowCap} />
        {/* The window: dark until the house is lit */}
        <rect x="-18" y="-29" width="15" height="14" rx="3" className={styles.window} />
        <path d="M-10.5 -29 V-15 M-18 -22 H-3" className={styles.windowBars} />
        {/* The door */}
        <path d="M5 0 V-20 a7 7 0 0 1 14 0 V0 Z" fill={look.roof} />
        <circle cx="15.5" cy="-9" r="1.3" fill={look.trim} />
        {/* The day on a round plaque in the gable */}
        <circle cx="0" cy="-45" r="9.5" className={styles.plaque} />
        <text x="0" y="-41.6" textAnchor="middle" className={styles.dayNumber}>
          {house.day}
        </text>
      </g>
      {/* The lantern on its post, beside the door */}
      <g className={styles.lantern}>
        <rect x="28" y="-30" width="2.4" height="30" rx="1" className={styles.post} />
        <path d="M24 -30 h10.4 l-1.6 -3 h-7.2 z" className={styles.post} />
        <rect x="25" y="-42" width="8.4" height="12" rx="2" className={styles.lanternGlass} />
        <path d="M29.2 -33 q-2.4 -3 0 -6.4 q2.4 3.4 0 6.4z" className={styles.flame} />
        <path d="M24.4 -42 h9.6 l-4.8 -4 z" className={styles.post} />
      </g>
    </g>
  );
}

/**
 * The clock tower at the top of the hill, counting down to the New Year: a tick round its face lights for every lit
 * house, the hands creep toward midnight, and once every house is lit they meet at twelve and the bell glows.
 */
function ClockTower({ litCount }) {
  const isComplete = litCount >= ADVENT_DAYS;
  const r = 30;
  // The minute hand sweeps toward twelve as the houses light; the hour hand sits just before midnight.
  const left = 1 - litCount / ADVENT_DAYS;
  const minute = -left * 300;
  const hour = -left * 25;
  const ticks = Array.from({ length: ADVENT_DAYS }, (_, i) => {
    const angle = (i / ADVENT_DAYS) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * (r + 7), y: Math.sin(angle) * (r + 7) };
  });
  return (
    <g className={`${styles.tower} ${isComplete ? styles.towerComplete : ''}`}>
      <circle cx={CLOCK.x} cy={CLOCK.y} r="100" className={styles.towerGlow} style={{ opacity: 0.2 + (0.7 * litCount) / ADVENT_DAYS }} />
      {/* The tower: stone body, a belfry with its bell, a snowy pointed roof */}
      <rect x={TOWER.x - 34} y={CLOCK.y - 8} width="68" height={TOWER.y - CLOCK.y + 8} rx="4" fill="#C9A98E" />
      <path d={`M${TOWER.x - 34} ${CLOCK.y + 50} H${TOWER.x + 34} M${TOWER.x - 34} ${CLOCK.y + 80} H${TOWER.x + 34}`} stroke="#A8876E" strokeWidth="2" />
      <path d={`M${TOWER.x - 11} ${TOWER.y} V${TOWER.y - 30} a11 11 0 0 1 22 0 V${TOWER.y} Z`} fill="#6B4A36" />
      <rect x={TOWER.x - 26} y={CLOCK.y - 74} width="52" height="38" rx="3" fill="#B89478" />
      <path d={`M${TOWER.x - 14} ${CLOCK.y - 38} V${CLOCK.y - 58} a14 14 0 0 1 28 0 V${CLOCK.y - 38} Z`} fill="#3A2A26" />
      <path d={`M${TOWER.x} ${CLOCK.y - 64} q-9 3 -9 16 h18 q0 -13 -9 -16 z`} className={styles.bell} />
      <rect x={TOWER.x - 40} y={CLOCK.y - 40} width="80" height="8" rx="3" fill="#A8876E" />
      <path d={`M${TOWER.x - 32} ${CLOCK.y - 74} L${TOWER.x} ${CLOCK.y - 122} L${TOWER.x + 32} ${CLOCK.y - 74} Z`} fill="#8A4F3E" />
      <path
        d={`M${TOWER.x - 18} ${CLOCK.y - 98} L${TOWER.x} ${CLOCK.y - 124} L${TOWER.x + 18} ${CLOCK.y - 98} Q${TOWER.x + 13} ${CLOCK.y - 93} ${TOWER.x + 8} ${CLOCK.y - 98} Q${TOWER.x + 3} ${CLOCK.y - 91} ${TOWER.x - 3} ${CLOCK.y - 97} Q${TOWER.x - 8} ${CLOCK.y - 92} ${TOWER.x - 12} ${CLOCK.y - 97} Q${TOWER.x - 15} ${CLOCK.y - 93} ${TOWER.x - 18} ${CLOCK.y - 98} Z`}
        className={styles.snowCap}
        opacity="0.92"
      />
      <rect x={TOWER.x - 42} y={CLOCK.y - 43} width="84" height="5" rx="2.5" className={styles.snowCap} />
      {/* The clock: a warm face, 31 ticks (one per house), and two hands */}
      <g transform={`translate(${CLOCK.x} ${CLOCK.y + 14})`}>
        <circle r={r + 12} fill="#8A6A55" />
        <circle r={r + 3} className={styles.clockFace} />
        {ticks.map((tick, i) => (
          <circle key={i} cx={tick.x} cy={tick.y} r="2.4" className={i < litCount ? styles.tickLit : styles.tick} style={{ '--i': i % 6 }} />
        ))}
        <text y={-r + 12} textAnchor="middle" className={styles.twelve}>
          12
        </text>
        <line y2="-15" className={styles.hourHand} transform={`rotate(${hour})`} />
        <line y2={-r + 5} className={styles.minuteHand} transform={`rotate(${minute})`} />
        <circle r="3" fill="#2B2118" />
      </g>
    </g>
  );
}

/** Fireworks over the village once every house is lit: the New Year is here. */
function Fireworks() {
  const bursts = [
    { x: 80, y: 110, color: '#FFD98A', delay: 0 },
    { x: 270, y: 90, color: '#F2A67E', delay: 0.9 },
    { x: 150, y: 50, color: '#4FBFAD', delay: 1.7 },
    { x: 310, y: 190, color: '#FFD98A', delay: 2.4 },
    { x: 46, y: 220, color: '#F2A67E', delay: 3.1 },
  ];
  return (
    <g className={styles.fireworks} aria-hidden="true">
      {bursts.map((burst, b) => (
        <g key={b} transform={`translate(${burst.x} ${burst.y})`} style={{ '--delay': `${burst.delay}s` }}>
          {Array.from({ length: 12 }, (_, i) => {
            const angle = (i / 12) * Math.PI * 2;
            return <line key={i} x1="0" y1="0" x2={Math.cos(angle) * 26} y2={Math.sin(angle) * 26} stroke={burst.color} className={styles.spark} />;
          })}
        </g>
      ))}
    </g>
  );
}

/** The light that flies from the clock to a house as it's lit. */
function LightBeam({ to }) {
  const from = { x: CLOCK.x, y: CLOCK.y + 14 };
  const end = { x: to.x - 10, y: to.y - 22 };
  const mid = { x: (from.x + end.x) / 2 + (end.x < from.x ? -40 : 40), y: Math.min(from.y, end.y) - 30 };
  return <path d={`M${from.x} ${from.y} Q${mid.x} ${mid.y} ${end.x} ${end.y}`} className={styles.beam} pathLength="1" />;
}

/**
 * The lantern village picture: dusk sky, snowy hill, a garland along the path, 31 houses and the clock tower.
 * `stateOf(day)` is 'lit' | 'ready' | 'later'; `justLit` is a day being lit right now.
 */
export default function LanternVillage({ stateOf, justLit, onTap }) {
  const { t } = useI18n();
  const litCount = HOUSES.filter((house) => stateOf(house.day) === 'lit').length;
  const path = useMemo(() => smoothPath(PATH_POINTS), []);
  const labelFor = (day, state) => t(`advent.house.${state}`, { n: day });
  return (
    <svg viewBox={`0 0 ${VILLAGE_WIDTH} ${VILLAGE_HEIGHT}`} className={styles.village} role="group" aria-label={t('advent.title')}>
      <defs>
        <linearGradient id="advent-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2B1F24" />
          <stop offset="0.16" stopColor="#5A3438" />
          <stop offset="0.26" stopColor="#B66A55" />
          <stop offset="0.33" stopColor="#F0B98C" />
          <stop offset="0.4" stopColor="#FBE3C4" />
        </linearGradient>
        <linearGradient id="advent-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4E6D6" />
          <stop offset="0.35" stopColor="#D9C2AE" />
          <stop offset="1" stopColor="#8F7464" />
        </linearGradient>
        <radialGradient id="advent-warm">
          <stop offset="0" stopColor="#FFD98A" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#F7B866" stopOpacity="0.35" />
          <stop offset="1" stopColor="#F7B866" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={VILLAGE_WIDTH} height={VILLAGE_HEIGHT} fill="url(#advent-sky)" />
      {/* Stars and a soft moon */}
      <g className={styles.skyStars}>
        {[
          [30, 40],
          [80, 90],
          [120, 24],
          [250, 30],
          [300, 70],
          [336, 120],
          [24, 150],
          [210, 70],
          [160, 120],
          [290, 160],
          [60, 210],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.2} style={{ '--i': i }} />
        ))}
      </g>
      <circle cx="300" cy="62" r="40" fill="url(#advent-warm)" opacity="0.6" />
      <circle cx="300" cy="62" r="17" fill="#FFF1D6" />
      <circle cx="306" cy="57" r="15" fill="#2B1F24" opacity="0.12" />
      {/* Far hills, then the snowy hill the village stands on */}
      <path d={`M0 300 Q60 250 130 286 Q200 236 270 278 Q320 250 360 270 V${VILLAGE_HEIGHT} H0 Z`} fill="#C9AE9A" />
      <path
        d={`M0 340 Q90 300 180 312 Q280 300 360 336 V${VILLAGE_HEIGHT} H0 Z`}
        fill="url(#advent-snow)"
      />
      {/* Little pines along the edges */}
      {[
        [14, 420],
        [346, 520],
        [10, 700],
        [350, 820],
        [16, 1000],
        [344, 1120],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 -36 L-12 -8 H12 Z M0 -22 L-15 4 H15 Z" fill="#3F6B52" />
          <path d="M0 -36 L-7 -20 Q0 -24 7 -20 Z" className={styles.snowCap} />
        </g>
      ))}
      {/* The path, then the garland strung along it */}
      <path d={path} className={styles.path} />
      {HOUSES.slice(1).map((house, i) => (
        <Garland key={house.day} from={HOUSES[i]} to={house} isLit={stateOf(HOUSES[i].day) === 'lit' && stateOf(house.day) === 'lit'} />
      ))}
      <ClockTower litCount={litCount} />
      {litCount >= ADVENT_DAYS && <Fireworks />}
      {HOUSES.map((house) => (
        <House
          key={house.day}
          house={house}
          state={stateOf(house.day)}
          isJustLit={justLit === house.day}
          label={labelFor(house.day, stateOf(house.day))}
          onTap={() => onTap(house.day)}
        />
      ))}
      {justLit && <LightBeam to={HOUSES[justLit - 1]} />}
    </svg>
  );
}
