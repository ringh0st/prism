import { useMemo } from 'react';
import { ADVENT_DAYS } from '../../game/advent.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { HOUSES, HOUSE_LOOKS, PATH_POINTS, TREE, VILLAGE_HEIGHT, VILLAGE_WIDTH } from './villageLayout.js';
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

/** The great tree at the top of the hill: one bulb for every lit house, and its star shines once all are lit. */
function GreatTree({ litCount }) {
  const bulbs = useMemo(() => {
    const spots = [];
    const tiers = [
      { y: 52, half: 22, count: 4 },
      { y: 78, half: 34, count: 6 },
      { y: 104, half: 46, count: 8 },
      { y: 130, half: 58, count: 13 },
    ];
    tiers.forEach((tier, t) => {
      for (let i = 0; i < tier.count; i++) {
        const f = (i + 0.5) / tier.count;
        spots.push({ x: -tier.half + f * tier.half * 2, y: tier.y - 8 + Math.sin(f * Math.PI) * 10 + (t % 2) * 2 });
      }
    });
    return spots;
  }, []);
  const isComplete = litCount >= ADVENT_DAYS;
  return (
    <g transform={`translate(${TREE.x} ${TREE.y - 110})`} className={`${styles.tree} ${isComplete ? styles.treeComplete : ''}`}>
      <circle cx="0" cy="80" r="110" className={styles.treeGlow} style={{ opacity: 0.15 + (0.6 * litCount) / ADVENT_DAYS }} />
      <rect x="-9" y="138" width="18" height="24" rx="3" fill="#6B4A36" />
      <path d="M0 6 L-30 58 H30 Z M0 30 L-44 86 H44 Z M0 54 L-58 114 H58 Z M0 78 L-72 142 H72 Z" fill="#2F5D46" />
      <path
        d="M0 6 L-30 58 Q-22 52 -14 58 Q-6 51 2 58 Q10 52 18 58 Q24 53 30 58 Z M-44 86 Q-34 79 -24 86 Q-14 79 -4 86 Q6 79 16 86 Q26 79 34 86 Q40 81 44 86 L36 78 L-36 78 Z"
        className={styles.snowCap}
        opacity="0.9"
      />
      {bulbs.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r="4" className={i < litCount ? styles.treeBulbLit : styles.treeBulb} style={{ '--i': i % 5 }} />
      ))}
      <path d="M0 -14 L5 -3 L17 -2 L8 6 L11 18 L0 11 L-11 18 L-8 6 L-17 -2 L-5 -3 Z" className={styles.treeStar} />
    </g>
  );
}

/** The light that flies from the great tree's star to a house as it's lit. */
function LightBeam({ to }) {
  const from = { x: TREE.x, y: TREE.y - 112 };
  const end = { x: to.x - 10, y: to.y - 22 };
  const mid = { x: (from.x + end.x) / 2 + (end.x < from.x ? -40 : 40), y: Math.min(from.y, end.y) - 30 };
  return <path d={`M${from.x} ${from.y} Q${mid.x} ${mid.y} ${end.x} ${end.y}`} className={styles.beam} pathLength="1" />;
}

/**
 * The lantern village picture: dusk sky, snowy hill, a garland along the path, 31 houses and the great tree.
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
      <GreatTree litCount={litCount} />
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
