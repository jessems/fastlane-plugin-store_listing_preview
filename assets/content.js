// "All content": every file in one language, with lengths and what changed
function renderContent(store, language) {
  const now = new Listing(store, 'current', language);
  const before = DATA.stores[store].compare ? new Listing(store, 'compare', language) : null;

  const field = (key) => {
    const text = now.text(key), old = before ? before.text(key) : '';
    const limit = (LIMITS[store] || {})[key], length = [...text].length;
    const changed = before && text !== old;
    const head = h('header', {}, h('h3', {}, TEXT_NAMES[key]), changed ? h('span', { cls: 'tag' }, 'changed') : null,
      text && limit ? h('span', { cls: `count ${length > limit ? 'over' : ''}` }, `${length} / ${limit}`) : null);
    if (!text && !old) return h('section', { cls: 'field none' }, head, h('p', {}, 'Not in the files. An upload leaves the store’s text as it is.'));
    return h('section', { cls: 'field' }, head,
      limit ? h('div', { cls: `meter ${length > limit ? 'over' : ''}`, 'aria-hidden': 'true' }, h('i', { style: { width: `${Math.min(100, length / limit * 100)}%` } })) : null,
      h('p', { dir: 'auto', lang: language }, changed ? diffWords(old, text).map(([kind, part]) => kind === ' ' ? part : h(kind === '+' ? 'ins' : 'del', {}, part)) : text));
  };

  const shelf = (name, images, old) => {
    const changed = before && ids(images) !== ids(old);
    const row = (list, label) => [label ? h('p', { cls: 'shelf-label' }, label) : null,
      (list || []).length ? h('div', { cls: 'shelf' }, list.map((image, index) => h('figure', {},
        h('button', { onclick: (event) => openViewer(list, index, event.currentTarget.firstChild), 'aria-label': `Open ${image.name}` }, h('img', { src: image.src, alt: '', loading: 'lazy' })),
        h('figcaption', {}, image.name, h('small', {}, `${image.w} × ${image.h}`))))) : h('p', { cls: 'none' }, 'None')];
    return h('section', { cls: 'field' }, h('header', {}, h('h3', {}, name), changed ? h('span', { cls: 'tag' }, 'changed') : null, h('span', { cls: 'count' }, String((images || []).length))),
      row(images, changed ? 'New' : null), changed ? row(old, DATA.compareLabel) : null);
  };

  const own = now.own || { sets: {}, images: {}, problems: [] }, old = (before && before.own) || { sets: {}, images: {} };
  const names = (key) => [...new Set([...Object.keys(own[key]), ...Object.keys(old[key])])];
  const one = (image) => (image ? [image] : []);
  const imageNames = { icon: 'Icon', featureGraphic: 'Feature graphic', tvBanner: 'TV banner' };
  return h('article', { cls: 'content' },
    h('div', { cls: 'content-title' }, h('h2', { lang: language }, languageName(language, true)), h('p', {}, `Everything in the ${STORES[store][0]} files for ${language}`)),
    own.problems.length ? h('ul', { cls: 'problems' }, own.problems.map((problem) => h('li', {}, problem))) : null,
    TEXT_KEYS[store].map(field),
    names('images').map((key) => shelf(imageNames[key] || key, one(own.images[key]), one(old.images[key]))),
    names('sets').map((key) => shelf(`${setName(key)} screenshots`, own.sets[key], old.sets[key])),
    names('sets').length ? null : h('p', { cls: 'none' }, `No screenshots for ${language} in the files.`));
}
