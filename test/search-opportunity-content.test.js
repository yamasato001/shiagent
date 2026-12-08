import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

const expectations = [
  ["canvas-padding/index.html", "Three decisions when adding image padding", "/image-cropper/"],
  ["ja/canvas-padding/index.html", "画像に余白を追加するときの3つの判断", "/ja/image-cropper/"],
  ["image-cropper/index.html", "When automatic image trimming works", "/canvas-padding/"],
  ["ja/image-cropper/index.html", "自動トリミングが向く画像", "/ja/canvas-padding/"],
  ["pdf/compress/index.html", "compress a PDF while preserving useful quality", "/pdf/ocr/"],
  ["ja/pdf/compress/index.html", "PDFの品質を維持して圧縮", "/ja/pdf/ocr/"],
  ["svg-white-fill/index.html", "white fill leaks from SVG line art", "/svg-white-fill/editor/"],
  ["ja/svg-white-fill/index.html", "SVG線画の白塗りが漏れる", "/ja/svg-white-fill/editor/"],
  ["image-to-svg/index.html", "images are suitable for SVG conversion", "/svg-cleaner/"],
  ["ja/image-to-svg/index.html", "画像をSVG変換するときに向いている素材", "/ja/svg-cleaner/"],
];

test("priority search pages publish a unique decision guide", async () => {
  for (const [page, intent, related] of expectations) {
    const html = await readFile(new URL(page, root), "utf8");
    const guides = html.match(/<section class="content-section search-opportunity" data-search-opportunity>[\s\S]*?<\/section>/g) || [];
    assert.equal(guides.length, 1, `${page} should contain one generated guide`);
    assert.ok(guides[0].includes(intent), `${page} should explain ${intent}`);
    assert.ok(guides[0].includes(`href="${related}"`), `${page} should link to ${related}`);
    assert.equal((guides[0].match(/<article>/g) || []).length, 3, `${page} should contain three decisions`);
  }
});

test("PDF compression guide distinguishes preservation and rasterization", async () => {
  const ja = await readFile(new URL("ja/pdf/compress/index.html", root), "utf8");
  const en = await readFile(new URL("pdf/compress/index.html", root), "utf8");
  for (const term of ["文字検索", "埋め込まれたJPEG", "ページを画像として", "元ファイルを返します"]) assert.ok(ja.includes(term));
  for (const term of ["searchable text", "embedded JPEG", "every page as an image", "returns the original file"]) assert.ok(en.includes(term));
});
