// The plain-text list format:
//   # Category / ## Item {daily, pick=3, focus} / - request
import { newCategory, newItem, newRequest, openRequests, sortedCategories, itemsIn, sameName } from './logic.js';

const DEFAULT_CATEGORY = 'General';

function splitFlags(line) {
  const m = line.match(/^(.*?)\s*\{([^{}]*)\}\s*$/);
  const flags = { daily: false, pick: null, focus: false };
  if (!m) return { name: line.trim(), flags };
  let known = false;
  for (const part of m[2].split(',').map((p) => p.trim().toLowerCase())) {
    const pick = part.match(/^pick\s*=\s*([1-9]\d*)$/);
    if (part === 'daily' || part === 'focus') flags[part] = known = true;
    else if (pick) {
      flags.pick = Number(pick[1]);
      known = true;
    }
  }
  // Braces without a single known flag are just part of the name.
  return known ? { name: m[1].trim(), flags } : { name: line.trim(), flags };
}

/** → { categories: [{name, items: [{name, daily, pick, focus, requests: [text]}]}], ignored: [line] } */
export function parseList(text) {
  const categories = [];
  const ignored = [];
  let category = null;
  let item = null;
  const openCategory = (name) => {
    category = categories.find((c) => sameName(c.name, name));
    if (!category) categories.push((category = { name, items: [] }));
  };
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let m;
    if ((m = line.match(/^##(?!#)\s*(.*)$/))) {
      const { name, flags } = splitFlags(m[1]);
      if (!name) {
        ignored.push(line);
        continue;
      }
      if (!category) openCategory(DEFAULT_CATEGORY);
      category.items.push((item = { name, ...flags, requests: [] }));
    } else if ((m = line.match(/^#(?!#)\s*(.*)$/))) {
      if (!m[1]) {
        ignored.push(line);
        continue;
      }
      openCategory(m[1].trim());
      item = null;
    } else {
      const request = line.replace(/^[-*•]\s*/, '').trim();
      if (!request) continue;
      if (item) item.requests.push(request);
      else ignored.push(line);
    }
  }
  return { categories, ignored };
}

export const countParsed = ({ categories }) => {
  const items = categories.flatMap((c) => c.items);
  return { categories: categories.length, items: items.length, requests: items.reduce((n, i) => n + i.requests.length, 0) };
};

/** Append a parsed list, matching existing categories by name. */
export function addParsed(s, parsed, now) {
  for (const p of parsed.categories) {
    let cat = s.categories.find((c) => sameName(c.name, p.name));
    if (!cat) s.categories.push((cat = newCategory(p.name, Math.max(-1, ...s.categories.map((c) => c.order)) + 1, now)));
    let order = Math.max(-1, ...itemsIn(s, cat.id).map((i) => i.order)) + 1;
    for (const { requests, ...rest } of p.items) {
      s.items.push(newItem({ ...rest, categoryId: cat.id, order: order++, requests: requests.map((r) => newRequest(r, now)) }, now));
    }
  }
}

const oneLine = (t) => t.replace(/\s+/g, ' ').trim();

/** Active items with their open requests. Notes, history and answers only go in the JSON backup. */
export function toText(s) {
  const out = [];
  for (const c of sortedCategories(s)) {
    out.push(`# ${oneLine(c.name)}`);
    for (const i of itemsIn(s, c.id).filter((x) => !x.archived)) {
      const flags = [i.daily && 'daily', i.pick && `pick=${i.pick}`, i.focus && 'focus'].filter(Boolean);
      out.push(`## ${oneLine(i.name)}${flags.length ? ` {${flags.join(', ')}}` : ''}`);
      for (const r of openRequests(i)) out.push(`- ${oneLine(r.text)}`);
    }
    out.push('');
  }
  return out.join('\n');
}
