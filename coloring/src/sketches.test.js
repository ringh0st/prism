import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKETCH_W, drawStroke, pressedWidth, pressureOf } from './sketches.js';

/** A pretend canvas that writes down every line it draws (start point, end point, width). */
function recorder() {
  const lines = [];
  let from = null;
  const context = {
    beginPath() {},
    moveTo: (x, y) => (from = [x, y]),
    lineTo(x, y) {
      lines.push({ from, to: [x, y], width: context.lineWidth });
      from = [x, y];
    },
    stroke() {},
    arc() {},
    fill() {},
  };
  return { context, lines };
}

test('an Apple Pencil line is thicker where it pressed harder', () => {
  const { context, lines } = recorder();
  drawStroke(context, { c: '#000', w: 20, p: [0, 0, 10, 0, 20, 0], q: [1, 3, 9] }, 1);
  assert.equal(lines.length, 2);
  assert.ok(lines[1].width > lines[0].width);
  assert.equal(pressedWidth(20, 9), 30);
  assert.equal(pressureOf({ pointerType: 'pen', pressure: 0.5 }), 5);
  assert.equal(pressureOf({ pointerType: 'touch', pressure: 0.5 }), null);
});

test('a line drawn with the mirror on is drawn again on the other half of the sheet', () => {
  const { context, lines } = recorder();
  drawStroke(context, { c: '#000', w: 20, p: [100, 50, 200, 60], m: 1 }, 1);
  assert.deepEqual(
    lines.map((l) => l.to),
    [
      [SKETCH_W - 200, 60],
      [200, 60],
    ],
  );
});
