import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'tnag-themes-'));
try {
  buildSync({
    entryPoints: ['src/lib/themes.ts', 'src/lib/foods.ts'],
    outdir: out,
    bundle: true,
    platform: 'node',
    format: 'cjs',
  });
  const req = createRequire(import.meta.url);
  const { parseTheme, FOOD_CATEGORIES, matchesCategories, THEME_IDS } = req(join(out, 'themes.js'));
  const { foods } = req(join(out, 'foods.js'));

  test('parseTheme recognizes all URL slugs and aliases', () => {
    for (const id of THEME_IDS) assert.equal(parseTheme(id), id);
    assert.equal(parseTheme('dispatch'), 'tram-van-vi');
    assert.equal(parseTheme('cats'), 'hoi-meo');
    assert.equal(parseTheme('oracle'), 'que-trua');
    assert.equal(parseTheme('pig'), 'khui-vi');
    assert.equal(parseTheme('fate'), 'duyen-vi');
    assert.equal(parseTheme('unknown-theme'), null);
    assert.equal(parseTheme(null), null);
  });

  test('every dish category matches catalog items and empty selection matches all', () => {
    assert.equal(foods.filter(f => matchesCategories(f, [])).length, foods.length);
    for (const cat of FOOD_CATEGORIES) {
      const count = foods.filter(f => matchesCategories(f, [cat.id])).length;
      assert.ok(count >= 5, `Category ${cat.id} should match at least 5 dishes, got ${count}`);
    }
    const unionCount = foods.filter(f => matchesCategories(f, ['rice', 'noodle'])).length;
    const riceCount = foods.filter(f => matchesCategories(f, ['rice'])).length;
    assert.ok(unionCount > riceCount);
  });
} finally {
  rmSync(out, { recursive: true, force: true });
}
