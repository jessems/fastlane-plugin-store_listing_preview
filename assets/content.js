// "All content": every file in one language, with lengths and what changed
function renderContent(store, language) {
  const now = new Listing(store, 'current', language);
  const before = DATA.stores[store].compare ? new Listing(store, 'compare', language) : null;
  const field = (key) => {
    const text = now.text(key), old = before ? before.text(key) : '';
    if (!text && !old) return h('tr', {}, h('th', {}, TEXT_NAMES[key]), h('td', { cls: 'empty' }, 'Not in the files. An upload leaves the store’s text as it is.'));
    const limit = (LIMITS[store] || {})[key], length = [...text].length;
    const changed = before && text !== old;
    return h('tr', {}, h('th', {}, TEXT_NAMES[key], limit ? h('small', { cls: length > limit ? 'over' : '' }, `${length} / ${limit}`) : null, changed ? h('small', { cls: 'changed' }, 'changed') : null),
      h('td', { dir: 'auto' }, changed ? diffWords(old, text).map(([kind, part]) => kind === ' ' ? part : h(kind === '+' ? 'ins' : 'del', {}, part)) : text));
  };
  const grid = (name, images, old) => {
    const changed = before && ids(images) !== ids(old);
    const row = (list, label) => h('div', { cls: 'grid' }, label ? h('b', { cls: 'grid-label' }, label) : null,
      (list || []).map((image, index) => h('figure', {}, h('button', { onclick: () => openViewer(list, index), 'aria-label': `Open ${image.name}` }, h('img', { src: image.src, alt: '', loading: 'lazy' })), h('figcaption', {}, image.name, h('small', {}, `${image.w}×${image.h}`)))),
      (list || []).length ? null : h('span', { cls: 'empty' }, 'None'));
    return h('section', {}, h('h3', {}, name, h('small', {}, `${(images || []).length}`), changed ? h('small', { cls: 'changed' }, 'changed') : null), row(images, changed ? 'New' : null), changed ? row(old, DATA.compareLabel) : null);
  };
  const own = now.own || { sets: {}, images: {}, problems: [] }, old = (before && before.own) || { sets: {}, images: {} };
  const names = (key) => [...new Set([...Object.keys(own[key]), ...Object.keys(old[key])])];
  const one = (image) => (image ? [image] : []);
  const imageNames = { icon: 'Icon', featureGraphic: 'Feature graphic', tvBanner: 'TV banner' };
  return h('div', { cls: 'content' },
    own.problems.length ? h('ul', { cls: 'problems' }, own.problems.map((problem) => h('li', {}, problem))) : null,
    h('table', {}, h('tbody', {}, TEXT_KEYS[store].map(field))),
    names('images').map((key) => grid(imageNames[key] || key, one(own.images[key]), one(old.images[key]))),
    names('sets').map((key) => grid(`${setName(key)} screenshots`, own.sets[key], old.sets[key])),
    names('sets').length ? null : h('p', { cls: 'empty' }, `No screenshots for ${language} in the files.`));
}
