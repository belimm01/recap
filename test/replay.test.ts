import assert from "node:assert/strict";
import { test } from "node:test";
import { parseReplay } from "../src/replay.js";
import type { WorkItem } from "../src/types.js";

const items: WorkItem[] = [
  {
    source: "gitlab",
    ref: "!42",
    title: "Cache pricing lookups",
    url: "https://gitlab.test/mr/42",
    bucket: "shipped",
    notes: [],
  },
  {
    source: "jira",
    ref: "ABC-131",
    title: "Split the settlement job",
    url: "https://jira.test/browse/ABC-131",
    bucket: "in-progress",
    notes: ["In Review"],
  },
];

function payload(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ date: "2026-08-31", items, ...overrides });
}

test("parseReplay returns the stored items and a local-midnight date", () => {
  const replay = parseReplay(payload());
  assert.deepEqual(replay.items, items);
  assert.equal(replay.date.getFullYear(), 2026);
  assert.equal(replay.date.getMonth(), 7);
  assert.equal(replay.date.getDate(), 31);
  assert.equal(replay.date.getHours(), 0);
});

test("parseReplay defaults a missing notes field to an empty array", () => {
  const replay = parseReplay(
    JSON.stringify({
      date: "2026-08-31",
      items: [{ source: "gitlab", ref: "!1", title: "t", url: "u", bucket: "up-next" }],
    }),
  );
  assert.deepEqual(replay.items[0].notes, []);
});

test("parseReplay rejects malformed JSON", () => {
  assert.throws(() => parseReplay("{ not json"), /not valid JSON/);
});

test("parseReplay rejects a non-object root", () => {
  assert.throws(() => parseReplay("[]"), /must be a JSON object/);
  assert.throws(() => parseReplay("42"), /must be a JSON object/);
});

test("parseReplay rejects a missing or malformed date", () => {
  assert.throws(() => parseReplay(payload({ date: undefined })), /YYYY-MM-DD/);
  assert.throws(() => parseReplay(payload({ date: "2026/08/31" })), /YYYY-MM-DD/);
  assert.throws(() => parseReplay(payload({ date: "2026-02-30" })), /not a real calendar date/);
});

test("parseReplay rejects non-array items", () => {
  assert.throws(() => parseReplay(payload({ items: {} })), /"items" must be an array/);
});

test("parseReplay rejects an unknown source or bucket", () => {
  const base = { ref: "!1", title: "t", url: "u", notes: [] };
  assert.throws(
    () => parseReplay(payload({ items: [{ ...base, source: "github", bucket: "shipped" }] })),
    /"source" must be/,
  );
  assert.throws(
    () => parseReplay(payload({ items: [{ ...base, source: "gitlab", bucket: "backlog" }] })),
    /"bucket" must be/,
  );
});

test("parseReplay rejects missing or mistyped item fields", () => {
  const base = { source: "gitlab", bucket: "shipped", notes: [] };
  assert.throws(
    () => parseReplay(payload({ items: [{ ...base, title: "t", url: "u" }] })),
    /"ref" must be a string/,
  );
  assert.throws(
    () => parseReplay(payload({ items: [{ ...base, ref: "!1", title: "t", url: 7 }] })),
    /"url" must be a string/,
  );
  assert.throws(
    () =>
      parseReplay(payload({ items: [{ ...base, ref: "!1", title: "t", url: "u", notes: [1] }] })),
    /"notes" must be an array of strings/,
  );
});
