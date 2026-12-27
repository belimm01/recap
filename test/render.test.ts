import assert from "node:assert/strict";
import { test } from "node:test";
import { renderJson, renderMarkdown, renderTerminal } from "../src/render.js";
import type { Bucket, WorkItem } from "../src/types.js";

const items: WorkItem[] = [
  {
    source: "gitlab",
    ref: "!1",
    title: "Cache pricing lookups",
    url: "https://gitlab.test/mr/1",
    bucket: "shipped",
    notes: ["draft"],
  },
];

const day = new Date(2026, 7, 31);

test("renderMarkdown links refs and groups by bucket", () => {
  const md = renderMarkdown(items, day);
  assert.match(md, /## Shipped/);
  assert.match(md, /\[!1\]\(https:\/\/gitlab\.test\/mr\/1\)/);
  assert.match(md, /\(draft\)/);
});

test("renderMarkdown reports an empty window", () => {
  assert.match(renderMarkdown([], day), /Nothing in this window/);
});

test("renderTerminal includes the title and bucket label", () => {
  const out = renderTerminal(items, day);
  assert.match(out, /Shipped/);
  assert.match(out, /Cache pricing lookups/);
});

test("renderJson emits a parseable payload preserving every item field", () => {
  const payload = JSON.parse(renderJson(items, day)) as { date: string; items: WorkItem[] };
  assert.equal(payload.date, "2026-08-31");
  assert.deepEqual(payload.items, items);
});

test("renderJson orders items by bucket", () => {
  const entry = (bucket: Bucket, ref: string): WorkItem => ({
    source: "jira",
    ref,
    title: ref,
    url: `https://jira.test/${ref}`,
    bucket,
    notes: [],
  });
  const payload = JSON.parse(
    renderJson([entry("up-next", "C"), entry("shipped", "A"), entry("in-progress", "B")], day),
  ) as { items: WorkItem[] };
  assert.deepEqual(
    payload.items.map((item) => item.bucket),
    ["shipped", "in-progress", "up-next"],
  );
});

test("renderJson reports an empty window as an empty item list", () => {
  const payload = JSON.parse(renderJson([], day)) as { date: string; items: WorkItem[] };
  assert.equal(payload.date, "2026-08-31");
  assert.deepEqual(payload.items, []);
});
