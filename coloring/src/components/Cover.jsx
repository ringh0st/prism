import { APP_VERSION } from '../appInfo.js';
import { BOOKS } from '../books.js';

const coverDrawings = import.meta.glob('../../../src/assets/pals/drawn/{bamboo,waffles,ribbit}-1.svg', { query: '?raw', import: 'default', eager: true });
const bigCoverDrawings = import.meta.glob('../../../src/assets/pals/drawn/{storm,aurora,leo}-5.svg', { query: '?raw', import: 'default', eager: true });
export const coverPal = (book, id) => (book.form === 1 ? coverDrawings : bigCoverDrawings)[`../../../src/assets/pals/drawn/${id}-${book.form}.svg`];

/**
 * A book's hard cover: three Pals in full color, the title, crayon scribbles, and the studio with the version at
 * the bottom. It swings open around the spiral as the book is taken from the desk.
 */
export default function Cover({ bookId }) {
  const book = BOOKS[bookId];
  const [left, middle, right] = book.coverPals;
  return (
    <div className={`cover opening ${book.cover}`} aria-hidden="true">
      <div className="cover-face">
        <svg className="scribbles" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
          <path d="M18 60c30-22 52 18 80-4s40-20 60 2" stroke="#f7cf3d" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M220 40c18 12 34-10 54 6" stroke="#5bb7ea" strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M24 352c26 14 44-12 70 2s36 10 52-2" stroke="#f284b5" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M200 362c22-16 40 12 74-6" stroke="#a5d046" strokeWidth="8" fill="none" strokeLinecap="round" />
          <circle cx="266" cy="96" r="7" fill="#fff6dc" />
          <circle cx="34" cy="118" r="5" fill="#fff6dc" />
        </svg>
        <span className="label">
          <span className="title">{book.title}</span>
          <span className="subtitle">{book.subtitle}</span>
        </span>
        <span className="cover-pals" aria-hidden="true">
          <span className="pal left" dangerouslySetInnerHTML={{ __html: coverPal(book, left) }} />
          <span className="pal middle" dangerouslySetInnerHTML={{ __html: coverPal(book, middle) }} />
          <span className="pal right" dangerouslySetInnerHTML={{ __html: coverPal(book, right) }} />
        </span>
        <span className="studio">
          Rinimini Games <small>v{APP_VERSION}</small>
        </span>
      </div>
      <div className="cover-inside" aria-hidden="true" />
    </div>
  );
}
