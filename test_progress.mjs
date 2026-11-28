import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { drawGrid, validateProgress } from "./progress.mjs";

test("la grille peint exactement une case par réplique, y compris sur la dernière rangée", () => {
  const data = JSON.parse(readFileSync(new URL("./progress.json", import.meta.url)));
  const completed = validateProgress(data);
  for (const columns of [250, 468, 500]) {
    const fills = new Map();
    const context = {
      clearRect() {},
      fillRect(_x, _y, width, height) {
        assert.equal(width, height);
        fills.set(this.fillStyle, (fills.get(this.fillStyle) || 0) + 1);
      },
    };
    drawGrid(context, data.total, completed, columns);
    assert.equal(fills.get("#5cf3a3") || 0, completed.size);
    assert.equal(fills.get("#ed4e5f") || 0, data.total - completed.size);
  }
});

test("le compteur refuse les positions en double ou hors catalogue", () => {
  assert.throws(() => validateProgress({ total: 2, translated: [1, 1] }));
  assert.throws(() => validateProgress({ total: 2, translated: [3] }));
});
