import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import ScreenHeader from '../../components/game/ScreenHeader.jsx';
import BottomNav from '../../components/game/BottomNav.jsx';
import LumiSays from '../../components/game/LumiSays.jsx';
import GiftReveal from '../../components/gifts/GiftReveal.jsx';
import PlayScreen from '../play/PlayScreen.jsx';
import NotFoundScreen from '../NotFoundScreen.jsx';
import LanternVillage from './LanternVillage.jsx';
import { ADVENT_DAYS, ADVENT_GIFTS, adventDateOf, adventLevelFor, isAdventDayReady, openedAdventDays } from '../../game/advent.js';
import { todayKey } from '../../game/daily.js';
import { HOUSES, VILLAGE_HEIGHT } from './villageLayout.js';
import { navigate } from '../../hooks/useHashRoute.js';
import { usePlayer } from '../../state/PlayerContext.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { sfx } from '../../audio/sfx.js';
import styles from './AdventScreen.module.css';

/** The beam flies from the clock to the house, its window lights, then the gift waits. */
const BEAM_MS = 900;
const GIFT_AFTER_MS = 1500;

/** Snowflakes drifting over the village (still for reduced motion). */
function Snowfall() {
  return (
    <div className={styles.snow} aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <span key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${7 + (i % 5) * 1.6}s`, '--w': `${-((i * 1.7) % 9)}s`, '--s': `${3 + (i % 3) * 2}px` }} />
      ))}
    </div>
  );
}

/** The village: tap a ready house to play its tiny puzzle; `lit` is a day just solved, lighting up now. */
function Village({ lit = null }) {
  const { progress, claimAdventDay, refreshAdvent } = usePlayer();
  const { t } = useI18n();
  const dateKey = todayKey();
  const today = adventDateOf(dateKey);
  const year = today?.year ?? new Date().getFullYear();
  const opened = openedAdventDays(progress, year);
  const [lighting, setLighting] = useState(() => (lit && isAdventDayReady(progress, lit, dateKey) ? lit : null));
  const [isLightOn, setIsLightOn] = useState(false);
  const [gift, setGift] = useState(null);
  const [line, setLine] = useState(null);
  const villageRef = useRef(null);

  useEffect(() => {
    refreshAdvent().catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A house being lit: the beam flies from the clock tower, the window glows, then its gift waits.
  useEffect(() => {
    if (!lighting) return undefined;
    const glow = setTimeout(() => {
      setIsLightOn(true);
      sfx.glowUp?.(2);
    }, BEAM_MS);
    const open = setTimeout(() => setGift({ day: lighting }), GIFT_AFTER_MS);
    return () => {
      clearTimeout(glow);
      clearTimeout(open);
    };
  }, [lighting]);

  // Open on the house that matters now: the one being lit, else the first one waiting, else today's.
  useLayoutEffect(() => {
    const focusDay = lighting ?? HOUSES.find((house) => isAdventDayReady(progress, house.day, dateKey))?.day ?? today?.day ?? 1;
    const svg = villageRef.current?.querySelector('svg');
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const y = window.scrollY + box.top + (box.height * HOUSES[focusDay - 1].y) / VILLAGE_HEIGHT;
    window.scrollTo({ top: Math.max(0, y - window.innerHeight * 0.55) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stateOf = (day) => {
    if (opened.includes(day) || (day === lighting && isLightOn)) return 'lit';
    return today && day <= today.day && day !== lighting ? 'ready' : 'later';
  };

  const tap = (day) => {
    const state = stateOf(day);
    if (lighting) return;
    if (state === 'ready') {
      sfx.tap?.();
      navigate(`#/advent/${day}`);
    } else if (state === 'lit') {
      sfx.sparkle?.();
      setLine(t('advent.litLine', { n: day }));
    } else {
      sfx.locked?.();
      setLine(today ? t('advent.later', { n: day }) : t('advent.notDecember'));
    }
  };

  const litCount = HOUSES.filter((house) => stateOf(house.day) === 'lit').length;
  const lumiLine = line ?? (!today ? t('advent.notDecember') : litCount >= ADVENT_DAYS ? t('advent.lumiDone') : t('advent.lumi', { count: ADVENT_DAYS + 1 - today.day }));

  return (
    <div className={styles.page}>
      <ScreenHeader title={t('advent.title')} />
      <main className={styles.main}>
        <div className={styles.top}>
          <LumiSays mood={litCount >= ADVENT_DAYS ? 'dance' : 'happy'} size={64} line={lumiLine} />
          <p className={styles.count} aria-label={t('advent.count', { n: litCount, total: ADVENT_DAYS })}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M8 6h8l-1-2H9z M7 7h10v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" fill="currentColor" />
              <path d="M12 16c-1.5-1.5-1.5-3.5 0-5 1.5 1.5 1.5 3.5 0 5z" fill="#FFF1D6" />
            </svg>
            <span className="game-title">
              {litCount}/{ADVENT_DAYS}
            </span>
          </p>
        </div>
        <div className={styles.frame} ref={villageRef}>
          <LanternVillage stateOf={stateOf} justLit={lighting} onTap={tap} />
          <Snowfall />
        </div>
      </main>
      <BottomNav active="map" />
      {gift && (
        <GiftReveal
          title={t(gift.day === ADVENT_DAYS ? 'advent.gift.lastTitle' : 'advent.gift.title', { n: gift.day })}
          doneTitle={t(gift.day === ADVENT_DAYS ? 'advent.gift.lastTitle' : 'advent.gift.title', { n: gift.day })}
          wrapping={{ kind: 'box', tone: ADVENT_GIFTS[gift.day - 1].isBig ? 'peach' : 'honey', isBig: Boolean(ADVENT_GIFTS[gift.day - 1].isBig) }}
          open={() => claimAdventDay(gift.day)}
          onClose={() => {
            setGift(null);
            setLighting(null);
            setIsLightOn(false);
            navigate('#/advent');
          }}
        />
      )}
    </div>
  );
}

/** A house's tiny puzzle: solving it goes back to the village, where the house lights up. */
function HousePuzzle({ day }) {
  const { progress } = usePlayer();
  const { t } = useI18n();
  const dateKey = todayKey();
  const today = adventDateOf(dateKey);
  if (!today || !isAdventDayReady(progress, day, dateKey)) return <Village />;
  const level = adventLevelFor(today.year, day);
  if (!level) return <NotFoundScreen />;
  return (
    <PlayScreen
      key={level.id}
      level={level}
      mode="advent"
      title={t('advent.day', { n: day })}
      subtitle={t('advent.puzzle')}
      backHref="#/advent"
      onSolved={() => navigate(`#/advent/lit/${day}`)}
    />
  );
}

/** #/advent (the village), #/advent/<day> (a house's puzzle), #/advent/lit/<day> (a house lighting up). */
export default function AdventScreen({ params }) {
  if (params[0] === 'lit') return <Village key={`lit-${params[1]}`} lit={Number(params[1])} />;
  const day = Number(params[0]);
  if (Number.isInteger(day) && day >= 1 && day <= ADVENT_DAYS) return <HousePuzzle day={day} />;
  return <Village />;
}
