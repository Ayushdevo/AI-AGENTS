import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLimiter} from '../src/rate-limit.js';

test('invalid limiter configuration is rejected', () => {
  for (const config of [[0,1],[1,0],[true,1],[1,Infinity],[1.5,1]]) {
    assert.throws(() => createLimiter(...config), RangeError);
  }
});
test('invalid identities and clocks are denied without consuming a valid window', () => {
  const allow = createLimiter(1, 100);
  for (const [key, now] of [[undefined,0],['',0],['x',NaN],['x',-1],['x',Number.MAX_SAFE_INTEGER]]) {
    assert.equal(allow(key, now), false);
  }
  assert.equal(allow('x', 0), true);
  assert.equal(allow('x', 99), false);
  assert.equal(allow('x', 100), true);
});
