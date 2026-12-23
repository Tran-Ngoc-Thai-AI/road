import { expect, test } from 'vitest';
import doc from '../docs/assets.md?raw';
import { TEXTURES } from '../src/render/assets';

const files = Object.keys(import.meta.glob('../public/assets/**/*')).map((f) => f.replace('../public/assets/', ''));

test('mọi file tài sản đều ghi rõ nguồn', () => {
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((f) => !doc.includes(`\`${f}\``))).toEqual([]);
});
test('đủ texture mà game cần', () => {
  expect(TEXTURES.filter((t) => !files.includes(`textures/${t}.webp`))).toEqual([]);
});
