import type { Film } from './types';

const SEARCH = 'https://archive.org/advancedsearch.php';
const META = 'https://archive.org/metadata/';
const CC = /creativecommons\.org\/(licenses\/(by|by-sa|by-nc|by-nd|by-nc-sa|by-nc-nd)\/|publicdomain\/(zero|mark)\/)/i;
const PD = /(public domain|no known copyright|copyright not renewed|public-domain)/i;

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(', ');
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}
function safeDescription(value: unknown): string {
  return text(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 700);
}
function hasDeclaredOpenRights(meta: any): boolean {
  const license = text(meta?.metadata?.licenseurl);
  const rights = text(meta?.metadata?.rights);
  const description = text(meta?.metadata?.description);
  return CC.test(license) || PD.test(`${rights} ${description}`);
}
function getMp4(meta: any): { name: string; url: string } | null {
  const files = Array.isArray(meta?.files) ? meta.files : [];
  const file = files.find((f: any) => {
    const name = text(f?.name);
    const format = text(f?.format).toLowerCase();
    return name.toLowerCase().endsWith('.mp4') && /mpeg4|h\.264|h264|mpeg-4/.test(format) && !f?.private && !f?.source?.includes('metadata');
  });
  if (!file) return null;
  const encoded = file.name.split('/').map((part: string) => encodeURIComponent(part)).join('/');
  return { name: file.name, url: `https://archive.org/download/${encodeURIComponent(meta.metadata.identifier)}/${encoded}` };
}

export async function searchArchive(query = '', page = 1): Promise<Film[]> {
  const clean = query.trim().replace(/[()\[\]{}]/g, ' ').replace(/\s+/g, ' ').slice(0, 80);
  const q = clean
    ? `mediatype:movies AND (title:(${clean}) OR subject:(${clean}))`
    : 'mediatype:movies AND (collection:feature_films OR collection:prelinger)';
  const params = new URLSearchParams({ q, rows: '30', page: String(page), output: 'json', sort: 'downloads desc' });
  for (const field of ['identifier', 'title', 'year', 'description', 'creator', 'subject']) params.append('fl[]', field);
  const response = await fetch(`${SEARCH}?${params}`);
  if (!response.ok) throw new Error(`Internet Archive search failed (${response.status})`);
  const data = await response.json();
  const docs = data?.response?.docs ?? [];
  const results: Film[] = [];
  for (let i = 0; i < docs.length; i += 5) {
    const batch = docs.slice(i, i + 5);
    const checked = await Promise.all(batch.map(async (doc: any) => {
      try {
        const r = await fetch(`${META}${encodeURIComponent(doc.identifier)}`);
        if (!r.ok) return null;
        const meta = await r.json();
        if (meta?.is_dark || meta?.metadata?.restricted || meta?.metadata?.['access-restricted-item'] || meta?.metadata?.mediatype !== 'movies' || !hasDeclaredOpenRights(meta)) return null;
        const media = getMp4(meta);
        if (!media) return null;
        const md = meta.metadata ?? {};
        const subjects = Array.isArray(doc.subject) ? doc.subject : text(doc.subject).split(',').map((s: string) => s.trim()).filter(Boolean);
        return {
          id: doc.identifier,
          title: text(md.title || doc.title || doc.identifier),
          year: text(md.year || doc.year).slice(0, 4),
          description: safeDescription(md.description || doc.description),
          creator: text(md.creator || doc.creator),
          subjects: subjects.slice(0, 8),
          poster: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
          detailUrl: `https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
          embedUrl: `https://archive.org/embed/${encodeURIComponent(doc.identifier)}`,
          mp4Url: media.url,
          fileName: media.name,
          licenseUrl: text(md.licenseurl),
          rights: text(md.rights || (PD.test(text(md.description)) ? 'Public-domain claim in item description' : 'Open licence declared')),
          duration: text(md.runtime)
        } satisfies Film;
      } catch { return null; }
    }));
    results.push(...checked.filter(Boolean) as Film[]);
  }
  return results;
}
