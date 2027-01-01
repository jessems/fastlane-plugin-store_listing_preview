// The sidebar, the devices on display and the screenshot viewer
const STORES = { ios: ['App Store', APP_STORE], android: ['Google Play', GOOGLE_PLAY] };
const storeIds = Object.keys(STORES).filter((id) => DATA.stores[id]);

const languagesOf = (store) => {
  const { current, compare } = DATA.stores[store];
  return [...new Set([...Object.keys(current.languages), ...Object.keys(compare ? compare.languages : {})])].sort();
};

const FLAGS = ['dark', 'rotated', 'full'];
const ZOOMS = [25, 33, 50, 67, 75, 90, 100, 125, 150, 200, 300, 400]; // percent; no zoom means fitting the room
let state = readHash();
let layoutCallbacks = [];
function afterLayout(callback) { layoutCallbacks.push(callback); }

/** What was searched in the App Store for a language: [{ term, country, position, apps }] */
function searchesFor(store, language) { return (DATA.stores[store].searches || {})[language] || []; }
function hasCompetitors(store) { return Object.values(DATA.stores[store].searches || {}).flat().some(({ term }) => !term); }
/** The screens that are a text to read, without a device */
function isReading() { return ['content', 'competitors'].includes(state.view); }
function searchId({ term }) { return term || 'chosen'; }
function currentSearch() { return searchesFor(state.store, state.language).find((found) => searchId(found) === state.search) || null; }

/** The choices are kept in the address, so a link or reload opens the same screen. */
function readHash() {
  const query = new URLSearchParams(location.hash.slice(1));
  return complete({ store: query.get('store'), view: query.get('view'), device: query.get('device'), language: query.get('language'), version: query.get('version'), search: query.get('search'), zoom: query.has('actual') ? 100 : Number(query.get('zoom')), ...Object.fromEntries(FLAGS.map((key) => [key, query.has(key)])) });
}

/** The devices that have this screen. */
function devicesFor(store, view) { return DEVICES[store].filter((device) => !STORES[store][1].shows || STORES[store][1].shows(view, device)); }

/** Replaces anything that doesn't exist (in this store) by the nearest choice. */
function complete(next) {
  if (!storeIds.includes(next.store)) next.store = storeIds[0];
  const { current, compare } = DATA.stores[next.store];
  const views = [...STORES[next.store][1].views, ...STORES[next.store][1].ads || []].map(([id]) => id).concat('content', hasCompetitors(next.store) ? 'competitors' : []);
  if (!views.includes(next.view)) next.view = 'page';
  const devices = devicesFor(next.store, next.view);
  if (!devices.some(({ id }) => id === next.device)) {
    const old = Object.values(DEVICES).flat().find(({ id }) => id === next.device);
    next.device = (devices.find(({ kind }) => old && kind === old.kind) || devices[0]).id;
  }
  const languages = languagesOf(next.store);
  if (!languages.includes(next.language)) {
    const base = (next.language || '').split('-')[0];
    next.language = languages.find((code) => base && code.split('-')[0] === base) || current.primary;
  }
  const searches = searchesFor(next.store, next.language).map(searchId);
  // The choice comes back after a language without it
  if (searches.length && !searches.includes(next.search)) next.search = searches[0];
  next.zoom = next.zoom > 0 ? Math.min(400, Math.max(25, next.zoom)) : null;
  if (!compare || !['compare', 'both'].includes(next.version)) next.version = 'current';
  return next;
}

/** Puts the choices in the address. */
function remember() {
  const query = new URLSearchParams({ store: state.store, view: state.view, device: state.device, language: state.language });
  if (state.version !== 'current') query.set('version', state.version);
  if (state.search) query.set('search', state.search);
  if (state.zoom) query.set('zoom', Math.round(state.zoom));
  for (const key of FLAGS) if (state[key]) query.set(key, '');
  history.replaceState(null, '', `#${query}`);
}

function setState(changes) {
  const before = state;
  state = complete({ ...state, ...changes });
  remember();
  // The same screen in another language or version stays where you were reading
  const keepPlace = ['store', 'view', 'device', 'rotated'].every((key) => before[key] === state[key]);
  animate(() => render(keepPlace));
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Lets the browser move whatever has the same name before and after. */
function animate(change) {
  if (!document.startViewTransition || calm.matches || document.hidden) { change(); return null; }
  const transition = document.startViewTransition(change);
  transition.ready.catch(() => {}); // overtaken by the next one
  return transition;
}

/** One choice of a group; the highlight glides to the chosen one. */
function choice(group, id, chosen, onpick, props, ...children) {
  return h('button', { ...props, cls: `choice ${(props || {}).cls || ''}`, 'data-key': `${group}-${id}`, 'aria-pressed': String(chosen), onclick: onpick },
    chosen ? h('i', { cls: 'pick', 'data-group': group }) : null, h('span', { cls: 'choice-body' }, children));
}
const pickPlaces = () => new Map([...document.querySelectorAll('.pick')].map((pick) => [pick.dataset.group, pick.getBoundingClientRect()]));
/** Moves each highlight from its old place, behind the words. */
function glide(before) {
  if (calm.matches) return;
  for (const [group, now] of pickPlaces()) {
    const old = before.get(group);
    if (!old || !old.width || !now.width || (Math.abs(old.x - now.x) < 1 && Math.abs(old.y - now.y) < 1)) continue;
    const from = [old.top - now.top, now.right - old.right, now.bottom - old.bottom, old.left - now.left].map((side) => `${side}px`).join(' ');
    document.querySelector(`.pick[data-group="${group}"]`).animate([{ inset: from }, { inset: '0px' }], { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }
}
function segmented(group, label, options, value, onpick) {
  return h('div', { cls: 'segmented', role: 'group', 'aria-label': label }, options.map(([id, name]) => choice(group, id, id === value, () => onpick(id), {}, name)));
}
function toggle(key, glyph, name, letter) {
  return h('button', { cls: 'toggle', 'data-key': key, 'aria-pressed': String(state[key]), 'aria-label': name, title: `${name} (${letter})`, onclick: () => setState({ [key]: !state[key] }) }, icon(glyph, 19, 1.7));
}
function stepLanguage(step) {
  const languages = languagesOf(state.store);
  setState({ language: languages[(languages.indexOf(state.language) + step + languages.length) % languages.length] });
}

let languageFilter = '';
let picking = false; // the languages are open, in the place of the screens
const narrow = matchMedia('(max-width: 820px)');
function pickLanguage(open) {
  picking = open;
  languageFilter = '';
  renderSide();
  const side = document.getElementById('side');
  side.querySelector(open ? '#languages [aria-pressed=true]' : '[data-key=languages]').focus({ preventScroll: true });
}
/** Up and down go through the open list */
function walkList(event) {
  const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!by) return;
  event.preventDefault();
  const rows = [...event.currentTarget.children].filter((item) => !item.hidden);
  const next = rows[rows.indexOf(document.activeElement) + by];
  if (next) next.focus();
}
function renderSide() {
  const { store, language } = state;
  const { current } = DATA.stores[store];
  const listing = new Listing(store, 'current', language);
  const image = listing.appIcon;
  const codes = languagesOf(store);

  const ownName = (code, style) => {
    // "English" is enough when there is only one kind of English
    const base = code.split('-')[0];
    const own = languageName(codes.filter((other) => other.split('-')[0] === base).length > 1 ? code : base, true, style);
    return own.charAt(0).toLocaleUpperCase(code) + own.slice(1);
  };
  const named = (code, style) => {
    const problems = current.languages[code] ? current.languages[code].problems.length : 0;
    const changed = changesIn(store, code).length > 0;
    return [h('span', { lang: code, dir: 'auto', cls: 'language-name' }, ownName(code, style)),
      problems ? h('span', { cls: 'mark warn', title: `${problems} to check` }, icon('warn', 15, 2), h('span', { cls: 'hidden' }, `${problems} to check`)) : null,
      changed ? h('span', { cls: 'mark lamp', title: 'Changed' }, h('span', { cls: 'hidden' }, 'changed')) : null,
    ];
  };
  // On a phone the list covers the preview, so a choice closes it
  const pick = (code) => { if (narrow.matches) picking = false; setState({ language: code }); };
  const row = (code) => choice('language', code, code === language, () => pick(code), { cls: 'language', title: `${languageName(code)} (${code})`, 'data-find': `${ownName(code)} ${languageName(code)} ${code}`.toLowerCase() }, named(code), h('span', { cls: 'code' }, code === current.primary ? 'primary' : code));
  const several = codes.length > 1, open = picking && several;
  const step = (by, glyph, name) => h('button', { cls: 'step', 'data-key': `language-${glyph}`, 'aria-label': name, title: `${name} (arrow keys)`, onclick: () => stepLanguage(by) }, icon(glyph, 17, 2));
  const bar = h('div', { cls: 'language-bar', role: 'group', 'aria-label': 'Language' }, several ? [
    h('button', { cls: 'language-now', 'data-key': 'languages', 'aria-expanded': String(open), 'aria-controls': 'languages', title: open ? 'Back to the screens' : `All ${codes.length} languages`, onclick: () => pickLanguage(!picking) }, named(language, 'short'), icon('down', 15, 2.2)),
    step(-1, 'back', 'Previous language'), step(1, 'forward', 'Next language')] : h('div', { cls: 'language-now' }, named(language)));
  const screen = ([id, name]) => choice('view', id, id === state.view, () => setState({ view: id }), { cls: 'screen' }, icon(id, 19, 1.6), name);
  const { views, ads } = STORES[store][1];
  const list = h('div', { cls: 'languages', id: 'languages', role: 'group', 'aria-label': 'All languages', hidden: !open, onkeydown: walkList }, codes.map(row));
  const filter = () => { for (const item of list.children) item.hidden = !item.dataset.find.includes(languageFilter.toLowerCase()); };
  filter();

  const side = document.getElementById('side');
  const scrolled = side.querySelector('.languages') ? side.querySelector('.languages').scrollTop : 0;
  side.replaceChildren(
    h('div', { cls: 'app' }, image ? h('img', { src: image.src, alt: '' }) : h('span', { cls: 'app-blank' }),
      h('div', {}, h('h1', { dir: 'auto' }, (listing.text('name') || listing.text('title') || 'Your app')), h('p', {}, DATA.app.developer || 'Store listing preview'))),
    storeIds.length > 1 ? segmented('store', 'Store', storeIds.map((id) => [id, STORES[id][0]]), store, (id) => setState({ store: id })) : h('p', { cls: 'only-store' }, STORES[store][0]),
    bar,
    open ? '' : h('div', { cls: 'screens', role: 'group', 'aria-label': 'Screen' }, [...views, ['content', 'All content'], ...hasCompetitors(store) ? [['competitors', 'Competitors']] : []].map(screen), ads ? [h('h2', { id: 'ads' }, 'As an ad'), h('div', { cls: 'ads', role: 'group', 'aria-labelledby': 'ads' }, ads.map(screen))] : null),
    open && codes.length > 12 ? h('input', { type: 'search', placeholder: 'Find a language', 'aria-label': 'Find a language', value: languageFilter, 'data-key': 'filter', oninput: (event) => { languageFilter = event.target.value; filter(); } }) : '',
    list,
    h('details', { cls: 'colophon' }, h('summary', {}, 'About this preview'), h('p', {}, 'A mock-up made with fastlane-plugin-store_listing_preview, not affiliated with Apple or Google. Grey bars stand for data that isn’t in the listing files, such as ratings and downloads. The stores change their design and test variants, so small differences are normal.')));
  list.scrollTop = scrolled;
  const chosen = list.querySelector('[aria-pressed=true]');
  if (chosen) {
    // By hand: scrollIntoView would also scroll the page on phones
    if (chosen.offsetTop < list.scrollTop) list.scrollTop = chosen.offsetTop - 8;
    else if (chosen.offsetTop + chosen.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = chosen.offsetTop + chosen.offsetHeight - list.clientHeight + 8;
  }

  const light = document.getElementById('light');
  if (light.dataset.src !== (image ? image.src : '')) {
    light.dataset.src = image ? image.src : '';
    light.replaceChildren(...(image ? [h('img', { src: image.src, alt: '' }), h('img', { src: image.src, alt: '' })] : []));
  }
}

/** The devices as little silhouettes, drawn to one scale. */
function devicePicker() {
  return h('div', { cls: 'devices', role: 'group', 'aria-label': 'Device' }, devicesFor(state.store, state.view).map(({ id, name, w, h: height, kind }) => {
    const scale = kind === 'web' ? 0.029 : 0.0262;
    return choice('device', id, id === state.device, () => setState({ device: id }), { cls: 'device-choice', title: name },
      h('i', { cls: `shape ${kind}`, style: { width: `${w * scale}px`, height: `${height * scale}px` } }), h('span', {}, name.replace(', computer', '').replace(/iPhone Duo \((\w+)\)/, 'Duo $1')));
  }));
}

/** Whose neighbours to show, on the screens that have any */
function searchPicker() {
  const searches = searchesFor(state.store, state.language);
  if (!searches.length || !(STORES[state.store][1].neighbours || []).includes(state.view)) return '';
  return h('label', { cls: 'search-picker', title: 'Show the App Store’s results for' }, icon('search', 15, 2), h('span', { cls: 'hidden' }, 'Results for'),
    h('select', { 'data-key': 'search', onchange: (event) => setState({ search: event.target.value }) }, searches.map((found) => h('option', { value: searchId(found), selected: searchId(found) === state.search }, found.term || 'Chosen apps'))), icon('down', 13, 2.4));
}

function renderTools() {
  const { compare } = DATA.stores[state.store];
  const device = DEVICES[state.store].find(({ id }) => id === state.device);
  document.getElementById('tools').hidden = isReading();
  document.getElementById('tools').replaceChildren(devicePicker(), h('div', { cls: 'tools-end' }, searchPicker(),
    compare ? segmented('version', 'Version', [['current', 'New'], ['compare', DATA.compareLabel], ['both', 'Side by side']], state.version, (version) => setState({ version })) : '',
    h('div', { cls: 'toggles' }, toggle('dark', state.dark ? 'sun' : 'moon', 'Dark appearance', 'D'), device.kind === 'web' ? '' : toggle('rotated', 'rotate', 'Turn the device', 'R'),
      toggle('full', 'long', 'Whole page, without scrolling', 'F'))));
}

function frame(version, device) {
  const listing = new Listing(state.store, version, state.language);
  const known = Boolean(listing.own);
  const content = known ? STORES[state.store][1].render(state.view, listing, device)
    : h('div', { cls: 'nothing' }, `${languageName(state.language)} isn’t in ${version === 'compare' ? `“${DATA.compareLabel}”` : 'the new files'}.`);
  content.classList.toggle('dark', state.dark);
  const element = h('div', { cls: `device ${device.kind}`, lang: state.language, dir: isRtl(state.language) ? 'rtl' : 'ltr', style: { width: `${device.w}px`, [state.full ? 'min-height' : 'height']: `${device.h}px` } }, content);
  return { element, notes: known ? listing.notes : new Set() };
}

/** The body around the screen: a phone, a tablet or a browser window. */
function shell(element, device, name) {
  const address = { ios: 'apps.apple.com', android: 'play.google.com' }[state.store];
  return h('div', { cls: `shell shell-${device.kind} ${state.dark ? 'dark' : ''}`, style: { 'view-transition-name': name } },
    device.kind === 'web' ? h('div', { cls: 'browser' }, h('i', {}), h('i', {}), h('i', {}), h('span', {}, address)) : null, element);
}

function render(keepPlace = false) {
  const stage = document.getElementById('stage');
  const focused = document.activeElement && document.activeElement.dataset.key;
  const at = [stage.scrollLeft, stage.scrollTop];
  const places = keepPlace ? [...stage.querySelectorAll('.device')].map((element) => element.scrollTop) : [];
  layoutCallbacks = [];
  const picks = pickPlaces();
  renderSide();
  renderTools();
  const notes = new Map(); // text → kind
  document.body.className = `${state.full ? 'full' : ''} ${isReading() ? 'reading' : ''}`;
  if (isReading()) {
    stage.replaceChildren(state.view === 'content' ? renderContent(state.store, state.language) : renderCompetitors(state.language));
    if (!keepPlace) stage.scrollTop = 0;
  } else {
    let device = DEVICES[state.store].find(({ id }) => id === state.device);
    if (state.rotated && device.kind !== 'web') device = { ...device, w: device.h, h: device.w, kind: 'tablet' };
    const versions = state.version === 'both' ? ['compare', 'current'] : [state.version];
    const both = versions.length > 1;
    const said = new Map();
    const frames = versions.map((version) => {
      const { element, notes: found } = frame(version, device);
      found.forEach((note) => said.set(note, [...(said.get(note) || []), version]));
      return h('figure', { cls: 'frame' }, both ? h('figcaption', {}, version === 'compare' ? DATA.compareLabel : 'New') : null, shell(element, device, `device-${both ? version : 'current'}`));
    });
    // Name the version only when a note doesn't hold for both
    said.forEach((by, note) => notes.set(by.length < versions.length ? `${by[0] === 'compare' ? DATA.compareLabel : 'New'}: ${note}` : note, 'info'));

    const own = DATA.stores[state.store].current.languages[state.language];
    if (own) own.problems.forEach((problem) => notes.set(problem, 'warn'));
    const changes = changesIn(state.store, state.language);
    if (changes.length) notes.set(`Changed: ${changes.join(', ')}`, 'changes');
    else if (DATA.stores[state.store].compare) notes.set('Nothing changed in this language', 'changes');
    renderNotes(notes);
    stage.replaceChildren(h('div', { cls: 'frames' }, frames));
    showing = { device, count: versions.length };
    fit();
    [stage.scrollLeft, stage.scrollTop] = keepPlace ? at : [(stage.scrollWidth - stage.clientWidth) / 2, 0];
  }
  document.getElementById('zoom').hidden = isReading();
  if (isReading()) renderNotes(notes);
  layoutCallbacks.forEach((callback) => callback());
  glide(picks);

  const screens = [...stage.querySelectorAll('.device')];
  screens.forEach((element, index) => { element.scrollTop = places[index] ?? places[0] ?? 0; });
  if (screens.length > 1) scrollTogether(screens);
  const again = focused && document.querySelector(`[data-key="${CSS.escape(focused)}"]`);
  if (again) again.focus({ preventScroll: true });
}

function renderNotes(notes) {
  document.getElementById('notes').replaceChildren(...[...notes].map(([note, kind]) => h('p', { cls: kind }, icon(kind, 16, 1.8), h('span', {}, note))));
}

/** Side by side, both versions show the same part of the page. */
function scrollTogether(screens) {
  for (const element of screens) {
    element.addEventListener('scroll', () => {
      for (const other of screens) if (other !== element && Math.abs(other.scrollTop - element.scrollTop) > 1) other.scrollTop = element.scrollTop;
    }, { passive: true });
  }
}

let showing = null; // the device and how many of it
/** Sizes the devices: the chosen zoom, or fitting the room, next to each other if that stays readable. */
function fit() {
  const { device, count } = showing;
  const stage = document.getElementById('stage');
  const frames = stage.querySelector('.frames');
  stage.style.overflow = 'hidden'; // so scrollbars don't take room while measuring
  const edge = device.kind === 'web' ? { w: 2, h: 44 } : { w: 26, h: 26 };
  const style = getComputedStyle(stage);
  const width = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), gap = 48;
  const height = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - (count > 1 ? 40 : 0);
  stage.style.overflow = '';
  const beside = (width - gap * (count - 1)) / count;
  const stacked = count > 1 && beside / device.w < 0.4;
  const byWidth = Math.min(1, (stacked ? width : beside) / (device.w + edge.w));
  const small = matchMedia('(max-width: 820px)').matches; // there the page itself scrolls
  const byHeight = state.full || stacked || small ? 1 : Math.max(0.5, height / (device.h + edge.h));
  frames.classList.toggle('stacked', stacked);
  scale = state.zoom ? state.zoom / 100 : Math.min(byWidth, byHeight);
  frames.style.setProperty('--zoom', scale);
  const roomy = !small && (stage.scrollWidth > stage.clientWidth + 1 || stage.scrollHeight > stage.clientHeight + 1);
  stage.classList.toggle('roomy', roomy);
  renderZoom();
}

let scale = 1;
const zoomStep = (direction) => {
  const now = Math.round(scale * 100);
  return direction > 0 ? ZOOMS.find((step) => step > now) : ZOOMS.findLast((step) => step < now);
};
function renderZoom() {
  const now = Math.round(scale * 100);
  const step = (direction, glyph, name, key) => h('button', { cls: 'zoom-step', 'data-key': `zoom-${glyph}`, 'aria-label': name, title: `${name} (${key})`, disabled: !zoomStep(direction), onclick: () => zoomTo(zoomStep(direction)) }, icon(glyph, 16, 2));
  const focused = document.activeElement && document.activeElement.dataset.key;
  const zoom = document.getElementById('zoom');
  zoom.replaceChildren(step(-1, 'minus', 'Zoom out', '−'),
    h('button', { cls: 'zoom-now', 'data-key': 'zoom-now', 'aria-label': `${now}%, go to actual size`, title: 'Actual size (A)', onclick: () => zoomTo(100) }, `${now}%`),
    step(1, 'plus', 'Zoom in', '+'),
    h('button', { cls: 'zoom-fit', 'data-key': 'zoom-fit', 'aria-pressed': String(!state.zoom), title: 'Fit the window (0)', onclick: () => zoomTo(null) }, 'Fit'));
  const again = focused && zoom.querySelector(`[data-key="${CSS.escape(focused)}"]`);
  if (again) again.focus({ preventScroll: true });
}

let remembering;
/** Changes the size without redrawing. What is under `point` (else the middle of the room) stays there. */
function zoomTo(zoom, point) {
  if (isReading() || zoom === undefined) return;
  const change = () => {
    const stage = document.getElementById('stage'), room = stage.getBoundingClientRect();
    const [x, y] = point || [room.x + stage.clientWidth / 2, room.y + stage.clientHeight / 2];
    const shells = [...stage.querySelectorAll('.shell')], away = (box) => Math.max(box.left - x, x - box.right, 0) + Math.max(box.top - y, y - box.bottom, 0);
    const [anchor, before] = shells.map((element) => [element, element.getBoundingClientRect()]).sort((a, b) => away(a[1]) - away(b[1]))[0];
    // Firefox would otherwise move the page inside the device
    const read = [...stage.querySelectorAll('.device')].map((element) => [element, element.scrollTop]);
    fit();
    read.forEach(([element, top]) => { element.scrollTop = top; });
    const after = anchor.getBoundingClientRect();
    stage.scrollLeft += after.left + (x - before.left) / before.width * after.width - x;
    stage.scrollTop += after.top + (y - before.top) / before.height * after.height - y;
  };
  // At once, because the animation starts later and the next key may come before it
  state = complete({ ...state, zoom });
  if (state.zoom) scale = state.zoom / 100;
  if (point) change(); else animate(change);
  // Safari allows only so many address changes in a short time
  clearTimeout(remembering);
  remembering = setTimeout(remember, 200);
}

/** Pinching on a trackpad or touch screen, ctrl or ⌘ with the wheel, and dragging when it doesn't fit. */
function zoomByHand(stage) {
  stage.addEventListener('wheel', (event) => {
    if (!(event.ctrlKey || event.metaKey) || isReading()) return;
    event.preventDefault();
    const pixels = event.deltaMode ? event.deltaY * 16 : event.deltaY;
    zoomTo(scale * 100 * Math.exp(-Math.max(-40, Math.min(40, pixels)) * 0.01), [event.clientX, event.clientY]);
  }, { passive: false });
  let start; // Safari has its own events for pinching
  stage.addEventListener('gesturestart', (event) => { event.preventDefault(); start = scale; });
  stage.addEventListener('gesturechange', (event) => { event.preventDefault(); zoomTo(start * event.scale * 100, [event.clientX, event.clientY]); });

  let drag = null;
  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.button || !stage.classList.contains('roomy') || isReading()) return;
    drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop, moved: false };
  });
  window.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const x = event.clientX - drag.x, y = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 5) return;
    drag.moved = true;
    stage.classList.add('dragging');
    stage.scrollLeft = drag.left - x;
    stage.scrollTop = drag.top - y;
  });
  const drop = () => {
    // The click that ends a drag shouldn't open a screenshot
    if (drag && drag.moved) {
      const swallow = (event) => { event.stopPropagation(); event.preventDefault(); };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
    }
    drag = null;
    stage.classList.remove('dragging');
  };
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
  stage.addEventListener('dragstart', (event) => { if (stage.classList.contains('roomy')) event.preventDefault(); });
  stage.addEventListener('selectstart', (event) => { if (drag) event.preventDefault(); });
}

/** Full-size screenshots, in the order the store shows them. Grows out of the one you clicked. */
function openViewer(images, index, origin) {
  const viewer = document.getElementById('viewer');
  const picture = h('img', { cls: 'viewer-picture', alt: '' });
  const caption = h('p', {});
  const strip = h('div', { cls: 'strip' }, images.map((image, i) => h('button', { onclick: () => show(i), 'aria-label': `Screenshot ${i + 1} of ${images.length}` }, h('img', { src: image.src, alt: '' }))));
  const show = (next) => {
    index = (next + images.length) % images.length;
    const image = images[index];
    picture.src = image.src;
    picture.alt = image.name;
    caption.replaceChildren(h('b', {}, `${index + 1} of ${images.length}`), ` ${image.name} · ${image.w} × ${image.h}`);
    [...strip.children].forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    strip.children[index].scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  const close = () => {
    const back = animate(() => { picture.style.viewTransitionName = ''; viewer.close(); if (origin) origin.style.viewTransitionName = 'picture'; });
    const clean = () => { if (origin) origin.style.viewTransitionName = ''; };
    if (back) back.finished.then(clean, clean); else clean();
  };
  viewer.onkeydown = (event) => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  };
  viewer.oncancel = (event) => { event.preventDefault(); close(); };
  viewer.onclick = (event) => { if (event.target === viewer || event.target.classList.contains('viewer-room')) close(); };
  const several = images.length > 1;
  viewer.replaceChildren(
    h('div', { cls: 'viewer-room' }, several ? h('button', { cls: 'round', onclick: () => show(index - 1), 'aria-label': 'Previous screenshot' }, icon('back', 22)) : '', picture,
      several ? h('button', { cls: 'round', onclick: () => show(index + 1), 'aria-label': 'Next screenshot' }, icon('forward', 22)) : ''),
    several ? strip : '', caption, h('button', { cls: 'round close', onclick: close, 'aria-label': 'Close' }, icon('close', 20)));
  if (origin) origin.style.viewTransitionName = 'picture';
  animate(() => {
    if (origin) origin.style.viewTransitionName = '';
    picture.style.viewTransitionName = 'picture';
    viewer.showModal();
    show(index);
  });
}

const SHORTCUTS = { d: 'dark', r: 'rotated', f: 'full' };
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && picking && !document.getElementById('viewer').open) { pickLanguage(false); return; }
  if (document.getElementById('viewer').open || event.target.closest('input, select') || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'ArrowLeft') stepLanguage(-1);
  if (event.key === 'ArrowRight') stepLanguage(1);
  if (event.key === '+' || event.key === '=') zoomTo(zoomStep(1));
  if (event.key === '-') zoomTo(zoomStep(-1));
  if (event.key === '0') zoomTo(null);
  if (event.key.toLowerCase() === 'a') zoomTo(state.zoom === 100 ? null : 100);
  const flag = SHORTCUTS[event.key.toLowerCase()];
  if (flag && !isReading()) setState({ [flag]: !state[flag] });
});
window.addEventListener('hashchange', () => { state = readHash(); render(); });
let resizing;
window.addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => render(true), 150); });
zoomByHand(document.getElementById('stage'));
render();
// The notes may take more lines in the page's own letters
document.fonts.ready.then(() => { if (!isReading() && showing) fit(); });
document.body.classList.add('arriving');
setTimeout(() => document.body.classList.remove('arriving'), 1200);
