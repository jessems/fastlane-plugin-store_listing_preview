// The toolbar, the device frames and the screenshot viewer
const STORES = { ios: ['App Store', APP_STORE], android: ['Google Play', GOOGLE_PLAY] };
const storeIds = Object.keys(STORES).filter((id) => DATA.stores[id]);

const languagesOf = (store) => {
  const { current, compare } = DATA.stores[store];
  return [...new Set([...Object.keys(current.languages), ...Object.keys(compare ? compare.languages : {})])].sort();
};

let state = readHash();
let layoutCallbacks = [];
function afterLayout(callback) { layoutCallbacks.push(callback); }

/** The choices are kept in the address, so a link or reload opens the same screen. */
function readHash() {
  const query = new URLSearchParams(location.hash.slice(1));
  return complete({ store: query.get('store'), view: query.get('view'), device: query.get('device'), language: query.get('language'), version: query.get('version'), dark: query.has('dark'), rotated: query.has('rotated'), full: query.has('full') });
}

/** Replaces anything that doesn't exist (in this store) by the nearest choice. */
function complete(next) {
  if (!storeIds.includes(next.store)) next.store = storeIds[0];
  const { current, compare } = DATA.stores[next.store];
  const views = [...STORES[next.store][1].views.map(([id]) => id), 'content'];
  if (!views.includes(next.view)) next.view = 'page';
  const devices = DEVICES[next.store];
  if (!devices.some(({ id }) => id === next.device)) {
    const old = Object.values(DEVICES).flat().find(({ id }) => id === next.device);
    next.device = (devices.find(({ kind }) => old && kind === old.kind) || devices[0]).id;
  }
  const languages = languagesOf(next.store);
  if (!languages.includes(next.language)) {
    const base = (next.language || '').split('-')[0];
    next.language = languages.find((code) => base && code.split('-')[0] === base) || current.primary;
  }
  if (!compare || !['compare', 'both'].includes(next.version)) next.version = 'current';
  return next;
}

function setState(changes) {
  state = complete({ ...state, ...changes });
  const query = new URLSearchParams({ store: state.store, view: state.view, device: state.device, language: state.language });
  if (state.version !== 'current') query.set('version', state.version);
  for (const key of ['dark', 'rotated', 'full']) if (state[key]) query.set(key, '');
  history.replaceState(null, '', `#${query}`);
  render();
}

function segmented(label, options, value, onpick) {
  return h('div', { cls: 'segmented', role: 'group', 'aria-label': label }, options.map(([id, name]) => h('button', { 'aria-pressed': String(id === value), onclick: () => onpick(id) }, name)));
}
function toggle(name, key, title) {
  return h('button', { cls: 'toggle', 'aria-pressed': String(state[key]), title, onclick: () => setState({ [key]: !state[key] }) }, name);
}
function select(label, options, value, onpick) {
  return h('select', { 'aria-label': label, onchange: (event) => onpick(event.target.value) }, options.map(([id, name]) => h('option', { value: id, selected: id === value }, name)));
}
function stepLanguage(step) {
  const languages = languagesOf(state.store);
  setState({ language: languages[(languages.indexOf(state.language) + step + languages.length) % languages.length] });
}

function renderBar() {
  const { store } = state;
  const { current, compare } = DATA.stores[store];
  const device = DEVICES[store].find(({ id }) => id === state.device);
  const isContent = state.view === 'content';
  const languages = languagesOf(store).map((code) => {
    const problems = current.languages[code] ? current.languages[code].problems.length : 0;
    const marks = [code === current.primary ? 'primary' : '', changesIn(store, code).length ? 'changed' : '', problems ? `${problems} to check` : ''].filter(Boolean);
    return [code, `${languageName(code)} (${code})${marks.length ? ` · ${marks.join(' · ')}` : ''}`];
  });
  document.getElementById('bar').replaceChildren(
    ...[storeIds.length > 1 ? segmented('Store', storeIds.map((id) => [id, STORES[id][0]]), store, (id) => setState({ store: id })) : h('b', {}, STORES[store][0]),
      segmented('View', [...STORES[store][1].views, ['content', 'All content']], state.view, (view) => setState({ view })),
      h('div', { cls: 'languages' }, h('button', { onclick: () => stepLanguage(-1), 'aria-label': 'Previous language', title: 'Previous language (←)' }, icon('back', 16)),
        select('Language', languages, state.language, (language) => setState({ language })),
        h('button', { onclick: () => stepLanguage(1), 'aria-label': 'Next language', title: 'Next language (→)' }, icon('forward', 16))),
      isContent ? null : select('Device', DEVICES[store].map(({ id, name }) => [id, name]), state.device, (id) => setState({ device: id })),
      compare && !isContent ? segmented('Version', [['current', 'New'], ['compare', DATA.compareLabel], ['both', 'Side by side']], state.version, (version) => setState({ version })) : null,
      isContent ? null : h('div', { cls: 'toggles' }, toggle('Dark', 'dark', 'Dark appearance'), device.kind === 'web' ? null : toggle('Landscape', 'rotated', 'Turn the device'), toggle('Full length', 'full', 'Show the whole page without scrolling')),
    ].filter(Boolean));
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

function render() {
  layoutCallbacks = [];
  renderBar();
  const stage = document.getElementById('stage');
  const notes = new Set();
  document.body.classList.toggle('full', state.full);
  if (state.view === 'content') {
    stage.replaceChildren(renderContent(state.store, state.language));
  } else {
    let device = DEVICES[state.store].find(({ id }) => id === state.device);
    if (state.rotated && device.kind !== 'web') device = { ...device, w: device.h, h: device.w, kind: 'tablet' };
    const versions = state.version === 'both' ? ['compare', 'current'] : [state.version];
    const both = versions.length > 1;
    const said = new Map();
    const frames = versions.map((version) => {
      const { element, notes: found } = frame(version, device);
      found.forEach((note) => said.set(note, [...(said.get(note) || []), version]));
      return h('figure', { cls: 'frame' }, both ? h('figcaption', {}, version === 'compare' ? DATA.compareLabel : 'New') : null, element);
    });
    // Name the version only when a note doesn't hold for both
    said.forEach((by, note) => notes.add(by.length < versions.length ? `${by[0] === 'compare' ? DATA.compareLabel : 'New'}: ${note}` : note));
    stage.replaceChildren(h('div', { cls: 'frames' }, frames));
    fit(device, versions.length);
  }
  if (state.view !== 'content') {
    const changes = changesIn(state.store, state.language);
    if (DATA.stores[state.store].compare) notes.add(changes.length ? `Changed in this language: ${changes.join(', ')}.` : 'Nothing changed in this language.');
    const own = DATA.stores[state.store].current.languages[state.language];
    if (own) own.problems.forEach((problem) => notes.add(`Check: ${problem}`));
  }
  document.getElementById('notes').replaceChildren(...[...notes].map((note) => h('p', { cls: note.startsWith('Check:') ? 'warn' : '' }, note)));
  layoutCallbacks.forEach((callback) => callback());
}

/** Shrinks devices that are wider than the window; next to each other if that stays readable. */
function fit(device, count) {
  const frames = document.querySelector('.frames');
  const room = document.getElementById('stage').clientWidth - 32;
  const beside = (room - 32 * (count - 1)) / count;
  const stacked = count > 1 && beside / device.w < 0.45;
  frames.classList.toggle('stacked', stacked);
  frames.style.setProperty('--zoom', Math.min(1, (stacked ? room : beside) / (device.w + 2)));
}

/** Full-size screenshots, in the order the store shows them. */
function openViewer(images, index) {
  const viewer = document.getElementById('viewer');
  const show = (next) => {
    index = (next + images.length) % images.length;
    const image = images[index];
    viewer.replaceChildren(h('img', { src: image.src, alt: image.name }), h('div', { cls: 'viewer-bar' },
      h('button', { onclick: () => show(index - 1), 'aria-label': 'Previous screenshot' }, icon('back', 20)),
      h('span', {}, `${index + 1} of ${images.length} · ${image.name} · ${image.w}×${image.h}`),
      h('button', { onclick: () => show(index + 1), 'aria-label': 'Next screenshot' }, icon('forward', 20)),
      h('button', { onclick: () => viewer.close(), 'aria-label': 'Close' }, icon('close', 20))));
  };
  viewer.onkeydown = (event) => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  };
  viewer.onclick = (event) => { if (event.target === viewer) viewer.close(); };
  show(index);
  viewer.showModal();
}

document.addEventListener('keydown', (event) => {
  if (document.getElementById('viewer').open || event.target.closest('select') || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'ArrowLeft') stepLanguage(-1);
  if (event.key === 'ArrowRight') stepLanguage(1);
});
window.addEventListener('hashchange', () => { state = readHash(); render(); });
let resizing;
window.addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(render, 150); });
render();
