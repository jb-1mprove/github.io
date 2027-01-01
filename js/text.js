// The plain-text list format:
//   # Category / ## Item {daily, pick=3, focus, last, text} / - request
import { newCategory, newItem, newRequest, openRequests, sortedCategories, itemsIn, sameName, nextOrder } from './logic.js';

function splitFlags(line) {
  const m = line.match(/^(.*?)\s*\{([^{}]*)\}\s*$/);
  const flags = { type: 'person', daily: false, pick: null, focus: false, last: false };
  if (!m) return { name: line.trim(), flags };
  let known = false;
  for (const part of m[2].split(',').map((p) => p.trim().toLowerCase())) {
    const pick = part.match(/^pick\s*=\s*([1-9]\d*)$/);
    if (['daily', 'focus', 'last'].includes(part)) flags[part] = known = true;
    else if (part === 'text') {
      flags.type = 'text';
      known = true;
    }
    else if (pick) {
      flags.pick = Number(pick[1]);
      known = true;
    }
  }
  // Braces without a single known flag are just part of the name.
  return known ? { name: m[1].trim(), flags } : { name: line.trim(), flags };
}

/** → { categories: [{name, items: [{name, type, daily, pick, focus, last, requests: [text]}]}], ignored: [line] } */
export function parseList(text, defaultCategory = 'General') {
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
      if (!category) openCategory(defaultCategory);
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
    if (!cat) s.categories.push((cat = newCategory(p.name, nextOrder(s.categories), now)));
    let order = nextOrder(itemsIn(s, cat.id));
    for (const { requests, ...rest } of p.items) {
      s.items.push(newItem({ ...rest, categoryId: cat.id, order: order++, requests: requests.map((r) => newRequest(r, now)) }, now));
    }
  }
}

const oneLine = (t) => t.replace(/\s+/g, ' ').trim();

/** Active items with their open requests. Everything else (notes, answers, blessings, opening) is in the JSON backup. */
export function toText(s) {
  const out = [];
  for (const c of sortedCategories(s)) {
    out.push(`# ${oneLine(c.name)}`);
    for (const i of itemsIn(s, c.id).filter((x) => !x.archived)) {
      const flags = [i.daily && 'daily', i.pick && `pick=${i.pick}`, i.focus && 'focus', i.last && 'last', i.type === 'text' && 'text'].filter(Boolean);
      out.push(`## ${oneLine(i.name)}${flags.length ? ` {${flags.join(', ')}}` : ''}`);
      for (const r of openRequests(i)) out.push(`- ${oneLine(r.text)}`);
    }
    out.push('');
  }
  return out.join('\n');
}
