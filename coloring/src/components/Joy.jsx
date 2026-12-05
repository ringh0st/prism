/** Hearts and sparkles floating up from a Pal that just came alive. */
const BITS = Array.from({ length: 14 }, (_, i) => ({
  isHeart: i % 3 !== 1,
  x: 18 + ((i * 41) % 64),
  delay: 0.9 + (i % 7) * 0.12,
  size: 18 + ((i * 13) % 16),
  drift: ((i * 23) % 50) - 25,
  color: ['#f27e9a', '#f6a7c0', '#ffd25e', '#ff9e7a', '#c79bf2'][i % 5],
}));

export default function Joy() {
  return (
    <div className="joy" aria-hidden="true">
      {BITS.map((bit, i) => (
        <svg key={i} viewBox="0 0 24 24" style={{ left: `${bit.x}%`, width: bit.size, '--delay': `${bit.delay}s`, '--drift': `${bit.drift}px` }}>
          {bit.isHeart ? (
            <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" fill={bit.color} stroke="#6b3a2a" strokeWidth="1.2" />
          ) : (
            <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" fill={bit.color} stroke="#6b3a2a" strokeWidth="1.1" />
          )}
        </svg>
      ))}
    </div>
  );
}
