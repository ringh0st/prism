import { useEffect, useMemo, useState } from 'react';

const pickSum = () => {
  const a = 3 + Math.floor(Math.random() * 7);
  const b = 3 + Math.floor(Math.random() * 7);
  const right = a * b;
  const wrong = new Set();
  while (wrong.size < 2) {
    const guess = right + (Math.floor(Math.random() * 9) - 4) * (1 + Math.floor(Math.random() * 3));
    if (guess !== right && guess > 0) wrong.add(guess);
  }
  return { a, b, right, answers: [right, ...wrong].sort(() => Math.random() - 0.5) };
};

/**
 * Grown-ups only (Apple's rule for kids' apps): before anything that leaves the app, like sharing a picture, a
 * question a young child can't answer: words to read and a times table. A wrong answer brings a new question.
 */
export default function ParentGate({ onPass, onCancel }) {
  const [sum, setSum] = useState(pickSum);
  const [isWrong, setIsWrong] = useState(false);
  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  const title = useMemo(() => `What is ${sum.a} × ${sum.b}?`, [sum]);
  const answer = (n) => {
    if (n === sum.right) return onPass();
    setIsWrong(true);
    setSum(pickSum());
  };
  return (
    <div className="scrim" onClick={onCancel}>
      <div className={`dialog gate ${isWrong ? 'wrong' : ''}`} role="alertdialog" aria-labelledby="gate-title" onClick={(event) => event.stopPropagation()} onAnimationEnd={() => setIsWrong(false)}>
        <p className="gate-who">For grown-ups</p>
        <h2 id="gate-title">{title}</h2>
        <div className="gate-answers">
          {sum.answers.map((n) => (
            <button key={n} className="gate-answer" onClick={() => answer(n)}>
              {n}
            </button>
          ))}
        </div>
        <button className="round no gate-close" onClick={onCancel} aria-label="Close">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M12 12l16 16M28 12L12 28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
