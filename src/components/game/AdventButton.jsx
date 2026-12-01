import { readyAdventDays } from '../../game/advent.js';
import { todayKey } from '../../game/daily.js';
import { usePlayer } from '../../state/PlayerContext.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';
import styles from './AdventButton.module.css';

/** On the map's top bar all December: a little lantern to the village, glowing while a house waits to be lit. */
export default function AdventButton() {
  const { progress } = usePlayer();
  const { t } = useI18n();
  const dateKey = todayKey();
  if (!dateKey.slice(5).startsWith('12-')) return null;
  const ready = readyAdventDays(progress, dateKey).length;
  return (
    <a href="#/advent" className={`${styles.button} ${ready ? styles.ready : ''}`} aria-label={t('ui.advent.label', { count: ready })}>
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path d="M12 1.5v2.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M7.5 6.5h9l-1.4-2.8h-6.2z" fill="currentColor" />
        <rect x="6.5" y="6.5" width="11" height="12.5" rx="3" fill="currentColor" />
        <rect x="8.6" y="8.6" width="6.8" height="8.3" rx="2" className={styles.glass} />
        <path d="M12 15.6c-1.6-1.4-1.6-3.6 0-5.2 1.6 1.6 1.6 3.8 0 5.2z" className={styles.flame} />
        <path d="M8 19h8v1.6a1.4 1.4 0 0 1-1.4 1.4H9.4A1.4 1.4 0 0 1 8 20.6z" fill="currentColor" />
      </svg>
      {ready > 0 && (
        <span className={`game-title ${styles.count}`} aria-hidden="true">
          {ready}
        </span>
      )}
      <span className={styles.caption} aria-hidden="true">
        {t('map.extra.advent')}
      </span>
    </a>
  );
}
