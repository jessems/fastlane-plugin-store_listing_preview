// "Competitors": your listing next to the apps you chose, for one language
function renderCompetitors(language) {
  const listing = new Listing('ios', 'current', language);
  const found = searchesFor('ios', language).find(({ term }) => !term);
  const title = (text) => h('div', { cls: 'content-title' }, h('h2', { lang: language }, languageName(language, true)), h('p', {}, text));
  if (!found) return h('article', { cls: 'content' }, title('None of the chosen apps is in this language’s store.'));

  const live = listing.ratings || {};
  const own = { ...live, name: listing.text('name'), subtitle: listing.text('subtitle'), icon: listing.appIcon, developer: DATA.app.developer, category: DATA.app.category, price: DATA.app.price,
    inAppPurchases: DATA.app.inAppPurchases, iphone: listing.screenshots(DEVICES.ios[0]).images.slice(0, 3), own: true };
  const apps = [own, ...found.apps];
  const number = (value, options) => new Intl.NumberFormat('en', options).format(value);
  const limited = (key) => (app) => app[key] ? [h('span', { dir: 'auto', lang: language }, app[key]), h('small', {}, `${[...app[key]].length} characters`)] : null;
  const rows = [
    ['Name', limited('name')],
    ['Subtitle', limited('subtitle')],
    ['Rating', (app) => app.ratings ? [h('b', {}, number(app.rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })), ' ', APP_STORE.stars(app.rating), h('small', {}, `${number(app.ratings)} ${app.ratings === 1 ? 'rating' : 'ratings'}`)] : app.ratings === 0 ? 'None yet' : null],
    ['From five stars to one', (app) => app.stars && app.ratings ? APP_STORE.ratingBars(app) : null],
    ['First screenshots', (app) => app.iphone.length ? h('div', { cls: 'trio' }, app.iphone.map((image, index) => h('button', { onclick: (event) => openViewer(app.iphone, index, event.currentTarget.firstChild), 'aria-label': `Open screenshot ${index + 1} of ${app.name}` }, h('img', { src: image.src, alt: '' })))) : null],
    ['Price', (app) => app.price || 'Free'],
    ['In-app purchases', (app) => app.inAppPurchases === undefined ? null : app.inAppPurchases ? 'Yes' : 'No'],
    ['Category', (app) => app.category],
    ['Developer', (app) => app.developer],
    ['Age', (app) => app.age],
    ['Languages', (app) => app.languages],
    ['Size', (app) => app.bytes && `${number(app.bytes / 1e6, { maximumFractionDigits: 0 })} MB`],
    ['Last update', (app) => app.updated && new Date(app.updated).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })],
  ];
  const cell = (app, content) => h('td', { cls: app.own ? 'own' : '' }, content === null || content === undefined || content === '' ? h('span', { cls: 'none' }, '–') : content);
  const table = h('div', { cls: 'versus', tabindex: '0', role: 'region', 'aria-label': 'Comparison' }, h('table', {},
    h('thead', {}, h('tr', {}, h('td', {}), apps.map((app) => h('th', { scope: 'col', cls: app.own ? 'own' : '' }, app.icon ? h('img', { src: app.icon.src, alt: app.name }) : null, h('small', {}, app.own ? 'Yours' : '\u00a0'))))),
    h('tbody', {}, rows.map(([name, value]) => h('tr', {}, h('th', { scope: 'row' }, name), apps.map((app) => cell(app, value(app))))))));
  // The names of the rows stay in view, so they need a background then
  afterLayout(() => table.classList.toggle('scrolls', table.scrollWidth > table.clientWidth + 1));
  return h('article', { cls: 'content wide' },
    title(`Your new texts and pictures next to the apps you chose, as they are in the ${found.country} store now. Your ratings, age, languages, size and last update are those of your app in the store.`),
    table);
}
