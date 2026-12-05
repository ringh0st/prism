import { useState } from 'react';
import PageThumb from './PageThumb.jsx';
import SketchThumb from './SketchThumb.jsx';
import Tape from './Tape.jsx';
import { DrawingsSign, PalsSign } from './Signs.jsx';
import { coverPal } from './Cover.jsx';
import { BOOKS, BOOK_IDS } from '../books.js';
import { store } from '../storage.js';
import { sfx } from '../audio.js';

const WALLS = [
  { kind: 'drawings', title: 'My Drawings', sign: <DrawingsSign /> },
  { kind: 'pals', title: 'My Pals', sign: <PalsSign /> },
];
const WALL_KEY = 'coloring.roomWall';

/**
 * The child's room: two walls behind two big tabs (one wall at a time, so its pictures are big), "My Drawings" (what they drew on blank paper) and "My Pals" (the pictures they
 * colored), each showing its newest little pictures; and on the desk the two coloring books (the little one and
 * the big one, told apart by size, color and their Pals) and a pad of blank paper.
 */
export default function Room({ drawings, pals, isBigReady, onOpenWall, onOpenBook, onNewSketch }) {
  const [wall, setWall] = useState(() => (store.get(WALL_KEY, 'drawings') === 'pals' ? 'pals' : 'drawings'));
  const items = { drawings, pals };
  const shown = WALLS.find((w) => w.kind === wall);
  const pick = (kind) => {
    if (kind === wall) return;
    sfx.turn();
    setWall(kind);
    store.set(WALL_KEY, kind);
  };
  // Arrow keys move between the two tabs, as tabs do.
  const onTabKey = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const other = wall === 'drawings' ? 'pals' : 'drawings';
    pick(other);
    event.currentTarget.parentElement.querySelector(`[data-wall="${other}"]`)?.focus();
  };
  return (
    <div className="room">
      <div className={`boards on-${wall}`}>
        <div className="wall-tabs" role="tablist" aria-label="My walls">
          {WALLS.map((w) => (
            <button
              key={w.kind}
              role="tab"
              data-wall={w.kind}
              id={`tab-${w.kind}`}
              aria-selected={w.kind === wall}
              aria-controls="room-wall"
              tabIndex={w.kind === wall ? 0 : -1}
              className={`wall-tab ${w.kind} ${w.kind === wall ? 'on' : ''}`}
              onClick={() => pick(w.kind)}
              onKeyDown={onTabKey}
            >
              {w.sign}
              <span>{w.title}</span>
              {items[w.kind].length > 0 && <span className="wall-count" aria-hidden="true">{items[w.kind].length}</span>}
            </button>
          ))}
        </div>
        <div id="room-wall" role="tabpanel" aria-labelledby={`tab-${wall}`} className="wall-panel">
          <Board key={wall} kind={wall} title={shown.title} items={items[wall]} onOpen={() => onOpenWall(wall)} />
        </div>
      </div>
      <div className="desk-row">
        {BOOK_IDS.map((id) => (
          <button
            key={id}
            className={`desk-item desk-book ${id}`}
            onClick={() => onOpenBook(id)}
            disabled={id === 'big' && !isBigReady}
            aria-label={`Open ${BOOKS[id].title}${id === 'big' ? ', the big book' : ''}`}
          >
            <MiniCover bookId={id} />
          </button>
        ))}
        <button className="desk-item desk-pad" onClick={onNewSketch} aria-label="A blank sheet to draw on">
          <BlankPad />
        </button>
      </div>
    </div>
  );
}

const FRAMES = 6;
const TILTS = [-5, 4, 3, -3, -2, 5];
const TAPES = ['#f2a67e', '#9fd3c7', '#f4c443', '#f5a8c8'];

/** A wall in the room: its newest pictures taped up (or empty frames waiting for some); a tap opens it up close. */
function Board({ kind, title, items, onOpen }) {
  const newest = items.slice(0, FRAMES);
  return (
    <button className={`board ${kind}`} onClick={onOpen} aria-label={`${title}, ${items.length} ${items.length === 1 ? 'picture' : 'pictures'}`}>
      <span className="board-wall">
        {newest.map((item, i) => (
          <span key={item.id} className="mini-frame" style={{ '--tilt': `${TILTS[i]}deg` }}>
            <Tape single color={TAPES[i % TAPES.length]} />
            <span className="frame-paper">
              {item.page ? <PageThumb page={item.page} colors={item.colors} paint={item.paint} /> : <SketchThumb sketch={item.sketch} />}
            </span>
          </span>
        ))}
        {Array.from({ length: FRAMES - newest.length }, (_, i) => (
          <span key={`empty-${i}`} className="mini-frame empty" />
        ))}
      </span>
    </button>
  );
}

/** A book on the desk: its cover color, its title and its middle Pal. */
export function MiniCover({ bookId }) {
  const book = BOOKS[bookId];
  return (
    <span className={`mini-cover ${book.cover}`}>
      <span className="mini-spiral" />
      <span className="mini-label">{book.title}</span>
      <span className="mini-pal" dangerouslySetInnerHTML={{ __html: coverPal(book, book.coverPals[1]) }} />
    </span>
  );
}

export function BlankPad() {
  return (
    <span className="pad">
      <span className="pad-sheet" />
      <svg className="pad-scribble" viewBox="0 0 100 60" aria-hidden="true">
        <path d="M12 40c10-22 20 12 30-6s18 10 28-4 14 6 20-2" fill="none" stroke="#5bb7ea" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <svg className="pad-crayon" viewBox="0 0 30 120" aria-hidden="true">
        <path d="M8 30 15 4 22 30Z" fill="#e8524f" />
        <rect x="6" y="28" width="18" height="92" rx="3" fill="#e8524f" />
        <rect x="6" y="40" width="18" height="70" fill="#000" opacity=".14" />
        <path d="M6 46h18M6 104h18" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" />
      </svg>
    </span>
  );
}
