const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/processor.js');

test('landscape image fits width, centered vertically', () => {
  const f = P.computeFit(1000, 500);
  assert.deepStrictEqual([f.width, f.height, f.x, f.y], [500, 250, 0, 125]);
});
test('portrait image fits height, centered horizontally', () => {
  const f = P.computeFit(500, 1000);
  assert.deepStrictEqual([f.width, f.height, f.x, f.y], [250, 500, 125, 0]);
});
test('square image fills canvas', () => {
  const f = P.computeFit(3000, 3000);
  assert.deepStrictEqual([f.width, f.height, f.x, f.y], [500, 500, 0, 0]);
});
test('small image is scaled up uniformly, never stretched', () => {
  const f = P.computeFit(100, 50);
  assert.deepStrictEqual([f.width, f.height], [500, 250]);
});
test('extreme panorama keeps at least 1px and stays inside canvas', () => {
  const f = P.computeFit(10000, 3);
  assert.ok(f.height >= 1 && f.width <= 500 && f.x >= 0 && f.y >= 0 && f.x + f.width <= 500 && f.y + f.height <= 500);
});
test('aspect ratio preserved within rounding', () => {
  const f = P.computeFit(1234, 777);
  assert.ok(Math.abs(f.width / f.height - 1234 / 777) < 0.02);
});
test('invalid dimensions throw', () => {
  assert.throws(() => P.computeFit(0, 10));
});
test('validateFile accepts supported types', () => {
  for (const t of ['image/jpeg', 'image/png', 'image/webp'])
    assert.ok(P.validateFile({ name: 'a.x', type: t, size: 10 }).ok);
});
test('validateFile rejects gif, pdf, empty and oversized files', () => {
  assert.ok(!P.validateFile({ name: 'a.gif', type: 'image/gif', size: 10 }).ok);
  assert.ok(!P.validateFile({ name: 'a.pdf', type: 'application/pdf', size: 10 }).ok);
  assert.ok(!P.validateFile({ name: 'a.jpg', type: 'image/jpeg', size: 0 }).ok);
  assert.ok(!P.validateFile({ name: 'a.jpg', type: 'image/jpeg', size: 26 * 1024 * 1024 }).ok);
  assert.ok(!P.validateFile(null).ok);
});
test('validateFile accepts empty MIME type with good extension', () => {
  assert.ok(P.validateFile({ name: 'a.JPG', type: '', size: 10 }).ok);
});
test('output filename', () => {
  assert.strictEqual(P.buildOutputName('ring photo.PNG'), 'ring photo-500x500.jpg');
  assert.strictEqual(P.buildOutputName('my.product.webp'), 'my.product-500x500.jpg');
  assert.strictEqual(P.buildOutputName(''), 'image-500x500.jpg');
});
test('formatBytes', () => {
  assert.strictEqual(P.formatBytes(500), '500 B');
  assert.strictEqual(P.formatBytes(2048), '2.0 KB');
});
