// Client-side filtering for the Talks page.
// Every talk is already in the HTML (good for SEO and no-JS visitors).
// This script only hides and shows cards, so filtering is instant.
// Filter state is kept in the URL, so any filtered view can be shared.

const PAGE_SIZE = 10;

type State = {
  q: string;
  when: '' | 'upcoming' | 'past';
  speaker: string;
  format: string;
  year: string;
  event: string;
  topics: string[];
  sort: 'new' | 'old';
};

const DEFAULTS: State = { q: '', when: '', speaker: '', format: '', year: '', event: '', topics: [], sort: 'new' };

export function initFilters() {
  const form = document.getElementById('filters') as HTMLFormElement;
  const list = document.getElementById('list')!;
  const status = document.getElementById('status')!;
  const empty = document.getElementById('empty')!;
  const more = document.getElementById('more') as HTMLButtonElement;
  const q = document.getElementById('f-q') as HTMLInputElement;
  const selects = {
    speaker: document.getElementById('f-speaker') as HTMLSelectElement,
    format: document.getElementById('f-format') as HTMLSelectElement,
    year: document.getElementById('f-year') as HTMLSelectElement,
    event: document.getElementById('f-event') as HTMLSelectElement,
    sort: document.getElementById('f-sort') as HTMLSelectElement,
  };
  const chips = [...form.querySelectorAll<HTMLButtonElement>('.chip[data-topic]')];
  const cards = [...list.querySelectorAll<HTMLElement>('.talk')];
  const now = Date.now();

  // Mark upcoming talks once, using the visitor's clock (not build time).
  cards.forEach((c) => {
    if (Date.parse(c.dataset.iso!) >= now) c.querySelector<HTMLElement>('.pill-upcoming')!.hidden = false;
  });

  let shown = PAGE_SIZE;

  const read = (): State => ({
    q: q.value.trim(),
    when: (((form.elements.namedItem('when') as RadioNodeList).value || 'all').replace('all', '')) as State['when'],
    speaker: selects.speaker.value,
    format: selects.format.value,
    year: selects.year.value,
    event: selects.event.value,
    topics: chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.topic!),
    sort: selects.sort.value as State['sort'],
  });

  const write = (s: State) => {
    q.value = s.q;
    (form.elements.namedItem('when') as RadioNodeList).value = s.when || 'all';
    selects.speaker.value = s.speaker;
    selects.format.value = s.format;
    selects.year.value = s.year;
    selects.event.value = s.event;
    selects.sort.value = s.sort;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(s.topics.includes(c.dataset.topic!))));
  };

  const fromUrl = (): State => {
    const p = new URLSearchParams(location.search);
    return {
      q: p.get('q') ?? '',
      when: (['upcoming', 'past'].includes(p.get('when') ?? '') ? p.get('when') : '') as State['when'],
      speaker: p.get('speaker') ?? '',
      format: p.get('format') ?? '',
      year: p.get('year') ?? '',
      event: p.get('event') ?? '',
      topics: (p.get('topics') ?? '').split(',').filter(Boolean),
      sort: p.get('sort') === 'old' ? 'old' : 'new',
    };
  };

  const toUrl = (s: State) => {
    const p = new URLSearchParams();
    (['q', 'when', 'speaker', 'format', 'year', 'event'] as const).forEach((k) => s[k] && p.set(k, s[k]));
    if (s.topics.length) p.set('topics', s.topics.join(','));
    if (s.sort !== 'new') p.set('sort', s.sort);
    const qs = p.toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  };

  // Every word in the search box must appear somewhere in the talk.
  const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

  const matches = (c: HTMLElement, s: State) => {
    const d = c.dataset;
    const t = Date.parse(d.iso!);
    if (s.when === 'upcoming' && t < now) return false;
    if (s.when === 'past' && t >= now) return false;
    if (s.speaker && !d.speakers!.split(' ').includes(s.speaker)) return false;
    if (s.format && d.format !== s.format) return false;
    if (s.year && d.year !== s.year) return false;
    if (s.event && d.event !== s.event) return false;
    if (s.topics.length && !s.topics.some((tp) => d.topics!.split(' ').includes(tp))) return false;
    const w = words(s.q);
    if (w.length && !w.every((x) => d.search!.includes(x))) return false;
    return true;
  };

  const describe = (s: State, n: number) => {
    const bits: string[] = [];
    if (s.when) bits.push(s.when);
    if (s.format) bits.push(selects.format.selectedOptions[0].text.toLowerCase());
    const noun = n === 1 ? 'talk' : 'talks';
    let msg = `Showing ${n} ${bits.join(' ')} ${noun}`.replace(/\s+/g, ' ');
    if (s.speaker) msg += ` by ${selects.speaker.selectedOptions[0].text.replace(/\s\(\d+\)$/, '')}`;
    if (s.event) msg += ` at ${selects.event.selectedOptions[0].text}`;
    if (s.year) msg += ` in ${s.year}`;
    if (s.topics.length) msg += ` on ${chips.filter((c) => s.topics.includes(c.dataset.topic!)).map((c) => c.firstChild!.textContent!.trim()).join(' or ')}`;
    if (s.q) msg += ` matching “${s.q}”`;
    return msg;
  };

  const apply = (resetPaging = true) => {
    const s = read();
    if (resetPaging) shown = PAGE_SIZE;

    // Sort: cards arrive newest-first from the server.
    const ordered = s.sort === 'old' ? [...cards].reverse() : cards;
    ordered.forEach((c) => list.appendChild(c));

    const hits = ordered.filter((c) => matches(c, s));
    const hitSet = new Set(hits);
    hits.forEach((c, i) => (c.hidden = i >= shown));
    cards.forEach((c) => { if (!hitSet.has(c)) c.hidden = true; });

    status.textContent = describe(s, hits.length);
    empty.hidden = hits.length > 0;
    const onlyUpcoming = s.when === 'upcoming' && !s.q && !s.speaker && !s.format && !s.year && !s.event && !s.topics.length;
    document.getElementById('empty-upcoming')!.hidden = !onlyUpcoming;
    document.getElementById('empty-msg')!.hidden = onlyUpcoming;
    const extra = [s.speaker, s.format, s.year, s.event].filter(Boolean).length + s.topics.length;
    document.getElementById('active-count')!.textContent = extra ? `(${extra} on)` : '';
    more.hidden = hits.length <= shown;
    if (!more.hidden) more.textContent = `Show more (${hits.length - shown} more)`;
    chips.forEach((c) => c.classList.toggle('is-active', c.getAttribute('aria-pressed') === 'true'));
    toUrl(s);
  };

  const reset = () => { write(DEFAULTS); apply(); q.focus(); };

  // Wire up controls.
  let t: number | undefined;
  q.addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(apply, 120); });
  form.addEventListener('change', () => apply());
  selects.sort.addEventListener('change', () => apply());
  chips.forEach((c) => c.addEventListener('click', () => {
    c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    apply();
  }));
  document.getElementById('reset')!.addEventListener('click', reset);
  empty.querySelector('[data-reset]')!.addEventListener('click', reset);
  more.addEventListener('click', () => { shown += PAGE_SIZE; apply(false); });

  // Clicking a speaker, event, or topic inside a card applies that filter.
  list.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-filter-speaker],[data-filter-topic],[data-filter-event]');
    if (!el) return;
    if (el.dataset.filterSpeaker) selects.speaker.value = el.dataset.filterSpeaker;
    if (el.dataset.filterEvent) selects.event.value = el.dataset.filterEvent;
    if (el.dataset.filterTopic) chips.find((c) => c.dataset.topic === el.dataset.filterTopic)?.setAttribute('aria-pressed', 'true');
    apply();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Small screens: extra filters fold behind a toggle button.
  const toggle = document.getElementById('more-filters')!;
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    form.classList.toggle('is-open', open);
  });

  write({ ...DEFAULTS, ...fromUrl() });
  apply();
}
