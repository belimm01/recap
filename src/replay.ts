import { readFileSync } from "node:fs";
import { BUCKET_ORDER, type Bucket, type WorkItem } from "./types.js";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface Replay {
  date: Date;
  items: WorkItem[];
}

export function loadReplay(path: string): Replay {
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`could not read replay file "${path}": ${reason}`);
  }
  return parseReplay(raw);
}

export function parseReplay(raw: string): Replay {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("replay file is not valid JSON");
  }
  if (!isRecord(data)) {
    throw new Error("replay file must be a JSON object with a date and an items array");
  }
  return { date: parseDate(data.date), items: parseItems(data.items) };
}

function parseDate(value: unknown): Date {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    throw new Error('replay "date" must be a YYYY-MM-DD string');
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error(`replay "date" is not a real calendar date: ${value}`);
  }
  return date;
}

function parseItems(value: unknown): WorkItem[] {
  if (!Array.isArray(value)) {
    throw new Error('replay "items" must be an array');
  }
  return value.map(parseItem);
}

function parseItem(entry: unknown, index: number): WorkItem {
  if (!isRecord(entry)) {
    throw new Error(`replay item ${index} must be an object`);
  }
  const { source, bucket } = entry;
  if (source !== "gitlab" && source !== "jira") {
    throw new Error(`replay item ${index} "source" must be "gitlab" or "jira"`);
  }
  if (!isBucket(bucket)) {
    throw new Error(`replay item ${index} "bucket" must be one of ${BUCKET_ORDER.join(", ")}`);
  }
  return {
    source,
    ref: requireString(entry.ref, index, "ref"),
    title: requireString(entry.title, index, "title"),
    url: requireString(entry.url, index, "url"),
    bucket,
    notes: parseNotes(entry.notes, index),
  };
}

function parseNotes(value: unknown, index: number): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new Error(`replay item ${index} "notes" must be an array of strings`);
  }
  const notes: string[] = [];
  for (const note of value) {
    if (typeof note !== "string") {
      throw new Error(`replay item ${index} "notes" must be an array of strings`);
    }
    notes.push(note);
  }
  return notes;
}

function requireString(value: unknown, index: number, field: string): string {
  if (typeof value !== "string") {
    throw new Error(`replay item ${index} "${field}" must be a string`);
  }
  return value;
}

function isBucket(value: unknown): value is Bucket {
  return typeof value === "string" && (BUCKET_ORDER as string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
