// The App Store: the app on iPhone and iPad, and apps.apple.com
const bars = (width, height = 10) => h('span', { cls: 'bars', style: { width: `${width}px`, height: `${height}px` }, 'aria-label': 'Not in the listing files' });
const missing = (name) => h('span', { cls: 'missing' }, `No ${name} in the files`);

function appIcon(listing, size, radius) {
  const image = listing.appIcon;
  const style = { width: `${size}px`, height: `${size}px`, 'border-radius': `${size * radius}px` };
  if (!image) return h('div', { cls: 'app-icon empty', style, title: 'No icon in the files' });
  return h('img', { cls: 'app-icon', src: image.src, alt: 'App icon', style });
}

function statusBar(device) {
  if (device.kind === 'web') return null;
  return h('div', { cls: 'status' }, h('span', {}, '9:41'), device.kind === 'phone' && !device.home && !device.id.startsWith('phone') ? h('i', { cls: 'island' }) : null,
    device.id.startsWith('phone') ? h('i', { cls: 'punch' }) : null,
    h('span', { cls: 'status-right' }, h('i', { cls: 'signal' }), h('i', { cls: 'battery' })));
}

/** Cut off after some lines, with the store's "more" button. */
function clamped(text, lines, language) {
  const body = h('div', { cls: 'clamp-text', style: { '-webkit-line-clamp': lines } }, text);
  const open = () => { body.textContent = text; box.classList.add('open'); };
  const box = h('div', { cls: 'clamp' }, body, h('button', { cls: 'more', onclick: open }, word(language, 'more')));
  afterLayout(() => {
    if (body.scrollHeight <= body.clientHeight + 2) { open(); return; }
    // When the last line is an empty one between paragraphs, the browser would put a lone "…" there
    const line = body.clientHeight / lines;
    for (const gap of text.matchAll(/\n\s*\n/g)) {
      body.textContent = text.slice(0, gap.index);
      const used = Math.round(body.scrollHeight / line);
      if (used === lines - 1) { body.textContent += '\n\u00a0'; return; }
      if (used >= lines) break;
    }
    body.textContent = text;
  });
  return box;
}

/** A row of screenshots; `portrait` and `landscape` are widths in points. */
function carousel(images, { portrait, landscape, radius, cls = '' }) {
  return h('div', { cls: `carousel ${cls}` }, images.map((image, index) => {
    const width = image.w > image.h ? landscape : portrait;
    return h('button', { cls: 'shot', onclick: (event) => openViewer(images, index, event.currentTarget.firstChild), 'aria-label': `Screenshot ${index + 1} of ${images.length}`, style: { width: `${width}px`, 'aspect-ratio': `${image.w} / ${image.h}`, 'border-radius': `${radius}px` } },
      h('img', { src: image.src, alt: '', loading: 'lazy' }));
  }));
}

const APP_STORE = {
  views: [['page', 'Product page'], ['search', 'Search results']],
  ads: [['adSearch', 'In search results'], ['adTab', 'On the Search tab'], ['adToday', 'On the Today tab'], ['adProduct', 'On other apps’ pages']],
  /** The screens with other apps on them */
  neighbours: ['search', 'adSearch', 'adTab', 'adProduct'],
  /** The website has no ads, and Today ads are only on iPhone */
  shows(view, device) {
    if (view === 'adToday') return device.kind === 'phone';
    return device.kind !== 'web' || !this.ads.some(([id]) => id === view);
  },
  render(view, listing, device) {
    if (this.ads.some(([id]) => id === view)) return this[view](listing, device);
    if (device.kind === 'web') return this.web(view, listing);
    return view === 'search' ? this.search(listing, device) : this.page(listing, device);
  },

  getButton(listing) {
    return h('span', { cls: 'get' }, DATA.app.price || word(listing.language, 'get'));
  },

  count(number, language) { return new Intl.NumberFormat(language, { notation: 'compact' }).format(number); },
  average({ rating, ratings }, language) { return ratings ? new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rating) : '–'; },

  badges(listing) {
    const { language } = listing;
    const count = Object.keys(listing.source.languages).length;
    const found = listing.ratings;
    const badge = (title, value, below) => h('div', { cls: 'badge' }, h('small', {}, title), h('b', {}, value), below);
    return h('div', { cls: 'badges' },
      found ? badge(`${word(language, 'ratings')} (${this.count(found.ratings, language)})`, this.average(found, language), h('small', {}, this.stars(found.rating)))
        : badge(word(language, 'ratings'), bars(34, 18), h('small', { cls: 'stars' }, '★★★★★')),
      badge(word(language, 'age'), (found && found.age) || bars(30, 18), found && found.age ? '' : bars(40, 8)),
      badge(word(language, 'category'), icon('category', 24, 1.6), h('small', {}, listing.category || bars(50, 8))),
      badge(word(language, 'developer'), icon('person', 24), h('small', {}, DATA.app.developer || bars(56, 8))),
      badge(word(language, 'language'), language.split('-')[0].toUpperCase(), h('small', {}, count > 1 ? `+ ${count - 1}` : '')));
  },

  /** The "iPhone, iPad" line that opens the other devices' screenshots */
  otherDevices(listing, shown, sizes) {
    const platforms = listing.platforms;
    if (platforms.length < 2) return platforms.length ? h('div', { cls: 'platforms' }, icon('phone', 16, 1.6), platforms[0][0]) : null;
    const others = platforms.filter(([, set]) => set !== shown);
    const rest = h('div', { cls: 'platform-rest', hidden: true }, others.map(([name, , images]) => [h('div', { cls: 'platforms' }, name), carousel(images, sizes)]));
    return [h('button', { cls: 'platforms', onclick: () => { rest.hidden = !rest.hidden; } }, icon('phone', 16, 1.6), platforms.map(([name]) => name).join(', '), h('span', { cls: 'end' }, icon('down', 16))), rest];
  },

  description(listing) {
    const promo = listing.text('promotional_text'), description = listing.text('description');
    if (!promo && !description) return h('p', {}, missing('description'));
    return clamped([promo, description].filter(Boolean).join('\n\n'), 3, listing.language);
  },

  lower(listing) {
    const { language } = listing;
    const notes = listing.text('release_notes');
    const row = (name, value) => h('div', { cls: 'row' }, h('span', {}, name), h('span', { cls: 'end' }, value));
    const link = (name, url) => url ? h('a', { cls: 'row link', href: safeUrl(url), target: '_blank', rel: 'noreferrer', title: url }, name) : h('div', { cls: 'row' }, name, h('span', { cls: 'end' }, missing('URL')));
    return [
      h('section', {}, h('h2', {}, word(language, 'reviews')), h('div', { cls: 'rating' }, listing.ratings ? h('b', { cls: 'average' }, this.average(listing.ratings, language)) : bars(70, 44), this.ratingBars(listing.ratings))),
      h('section', {}, h('h2', {}, word(language, 'whatsNew')), notes ? clamped(notes, 3, language) : h('p', {}, missing('What’s New text'))),
      h('section', {}, h('h2', {}, word(language, 'privacy')), link(word(language, 'privacyPolicy'), listing.text('privacy_url'))),
      h('section', {}, h('h2', {}, word(language, 'information')),
        row(word(language, 'seller'), DATA.app.developer || bars(90)),
        row(word(language, 'category'), listing.category || bars(70)),
        link(word(language, 'website'), listing.text('marketing_url')),
        link(word(language, 'support'), listing.text('support_url'))),
    ];
  },

  tabs(listing, active) {
    const items = ['today', 'games', 'apps', 'arcade', 'search'].map((key) => h('span', { cls: key === active ? 'active' : '' }, icon(key, 22, 1.8), word(listing.language, key)));
    return h('nav', { cls: 'ios-tabs' }, h('div', {}, items));
  },

  page(listing, device) {
    const { language } = listing;
    const tablet = device.w > 600;
    const { set, images } = listing.screenshots(device);
    const inner = device.w - (tablet ? 80 : 40);
    const sizes = { portrait: tablet ? Math.min(330, inner * 0.36) : Math.round(inner * 0.61), landscape: tablet ? Math.min(560, inner * 0.62) : inner, radius: tablet ? 20 : 24 };
    return h('div', { cls: `ios ${tablet ? 'ios-wide' : ''} ${device.kind === 'phone' ? 'ios-phone' : ''}` }, statusBar(device),
      h('div', { cls: 'ios-nav' }, h('span', { cls: 'glass' }, icon('back', 20, 2.4)), h('span', { cls: 'glass' }, icon('share', 19, 2))),
      h('div', { cls: 'ios-head' }, appIcon(listing, tablet ? 160 : 118, 0.225),
        h('div', { cls: 'ios-title' }, h('h1', {}, listing.text('name') || missing('name')), h('p', { cls: 'sub' }, listing.text('subtitle') || missing('subtitle')),
          h('div', { cls: 'ios-buy' }, this.getButton(listing), DATA.app.inAppPurchases ? h('small', {}, word(language, 'iap')) : null))),
      this.badges(listing),
      images.length ? carousel(images, sizes) : h('div', { cls: 'no-shots' }, `No ${device.name} screenshots`),
      this.otherDevices(listing, set, sizes),
      h('section', { cls: 'first' }, this.description(listing), h('div', { cls: 'dev-row' }, h('span', { cls: 'blue' }, DATA.app.developer || bars(90)), h('small', {}, word(language, 'developer')))),
      this.lower(listing), this.tabs(listing, 'apps'));
  },

  stars(rating) { return h('span', { cls: 'star-line', style: { '--part': `${rating * 20}%` } }, '★★★★★'); },

  /** How many gave five stars, four, and so on; empty if that isn't known */
  ratingBars(found) {
    const stars = (found && found.stars) || [], most = stars.reduce((sum, count) => sum + count, 0) || 1;
    return h('div', { cls: 'rating-bars' }, [0, 1, 2, 3, 4].map((index) => h('i', { style: { '--part': `${(stars[index] || 0) / most * 100}%` }, title: stars.length ? `${5 - index} ★: ${stars[index]}` : undefined })));
  },
  starLine(found, language) {
    if (!found) return h('small', { cls: 'stars' }, '★★★★★ ', bars(30, 8));
    return h('small', { cls: 'other-stars' }, this.stars(found.rating || 0), found.ratings ? this.count(found.ratings, language) : '');
  },

  /** An app from Apple's Search API, which has everything but the subtitle */
  otherHead(app, language, { stars = false } = {}) {
    return h('div', { cls: 'result-head app-row' }, h('img', { cls: 'app-icon', src: app.icon ? app.icon.src : '', alt: '', style: { width: '64px', height: '64px', 'border-radius': '14.4px' } }),
      h('div', {}, h('b', { dir: 'auto' }, app.name), h('p', { cls: 'sub', dir: 'auto' }, app.subtitle || bars(110, 8)), stars ? this.starLine(app, language) : null),
      h('div', { cls: 'result-get' }, h('span', { cls: 'get' }, app.price || word(language, 'get')), app.inAppPurchases ? h('small', {}, word(language, 'iap')) : null));
  },
  otherCard(app, listing, width, { web = false, tablet = false } = {}) {
    const images = tablet && app.ipad.length ? app.ipad : app.iphone.length ? app.iphone : app.ipad;
    const landscape = images[0] && images[0].w > images[0].h;
    return h('div', { cls: `ios-result ${web ? '' : 'ios-app'}` }, this.otherHead(app, listing.language, { stars: true }),
      web ? null : this.facts(categoryName('ios', listing.language, app.category), app.developer),
      images.length ? carousel(landscape ? images.slice(0, 1) : images, { portrait: (width - 16) / 3, landscape: width, radius: 14, cls: 'fixed' }) : null);
  },
  facts(category, developer) {
    return h('div', { cls: 'result-facts' }, h('span', {}, icon('category', 14, 1.8), category || bars(50, 8)), h('span', {}, icon('person', 14, 1.8), developer || bars(70, 8)));
  },

  /** Rows of other apps: real ones if there are, else grey */
  otherRows(apps, language, count) {
    return apps.length ? apps.slice(0, count).map((app) => h('div', { cls: 'ios-app' }, this.otherHead(app, language))) : [this.ghostRow(), this.ghostRow()];
  },

  /** What Apple shows in results: the first three portrait screenshots, or one landscape */
  searchCard(listing, images, width, { web = false, ad = false } = {}) {
    const landscape = images[0] && images[0].w > images[0].h;
    const shown = landscape ? images.slice(0, 1) : images.slice(0, 3);
    return h('div', { cls: `ios-result ${web ? '' : 'ios-app'}` },
      h('div', { cls: 'result-head' }, appIcon(listing, 64, 0.225),
        h('div', {}, h('b', {}, listing.text('name') || missing('name')), h('p', { cls: 'sub' }, ad ? this.adLabel(listing) : null, listing.text('subtitle') || missing('subtitle')), this.starLine(listing.ratings, listing.language)),
        h('div', { cls: 'result-get' }, this.getButton(listing), DATA.app.inAppPurchases ? h('small', {}, word(listing.language, 'iap')) : null)),
      web ? null : this.facts(listing.category, DATA.app.developer),
      shown.length ? carousel(shown, { portrait: (width - 16) / 3, landscape: width, radius: 14, cls: 'fixed' }) : h('div', { cls: 'no-shots' }, 'No screenshots'));
  },

  /** Somebody else's app */
  ghost(width) {
    return h('div', { cls: 'ios-result ghost', 'aria-hidden': 'true' }, h('div', { cls: 'result-head' }, bars(64, 64), h('div', {}, bars(130, 14), bars(90, 10)), bars(66, 30)), h('div', { cls: 'ghost-shots' }, [1, 2, 3].map(() => bars((width - 16) / 3, width * 0.65))));
  },

  adLabel(listing) { return h('span', { cls: 'ad-label' }, word(listing.language, 'ad')); },

  /** The app in a list: only icon, name and subtitle */
  adRow(listing) {
    return h('div', { cls: 'result-head ios-app app-row' }, appIcon(listing, 64, 0.225),
      h('div', {}, h('b', {}, listing.text('name') || missing('name')), h('p', { cls: 'sub' }, listing.text('subtitle') || missing('subtitle')), h('span', {}, this.adLabel(listing))),
      h('div', { cls: 'result-get' }, this.getButton(listing), DATA.app.inAppPurchases ? h('small', {}, word(listing.language, 'iap')) : null));
  },
  ghostRow() { return h('div', { cls: 'result-head app-row ghost', 'aria-hidden': 'true' }, bars(64, 64), h('div', {}, bars(130, 14), bars(90, 10)), bars(66, 30)); },

  screen(device, cls, ...children) {
    return h('div', { cls: `ios ${cls} ${device.w > 600 ? 'ios-wide' : ''} ${device.kind === 'phone' ? 'ios-phone' : ''}` }, statusBar(device), children);
  },
  title(listing, key) { return h('div', { cls: 'ios-big' }, h('h1', {}, word(listing.language, key)), h('span', { cls: 'glass' }, icon('person', 22, 1.8))); },
  heading(name) { return h('h2', { cls: 'ios-more' }, name, icon('forward', 15, 3)); },

  /** Found with the first keyword, because people who see an ad rarely typed the app's name */
  adSearch(listing, device) {
    const found = currentSearch();
    listing.notes.add(`${found && found.term ? '' : 'The search is the first keyword. '}Apple decides where in the results the ad appears; it can also be further down. It uses these screenshots, unless you choose a custom product page for the ad.`);
    return this.search(listing, device, { ad: true, query: listing.text('keywords').split(/[,،、，]/)[0].trim() });
  },

  adTab(listing, device) {
    const apps = this.others(listing);
    listing.notes.add('This ad shows only the icon, name and subtitle.');
    return this.screen(device, '', this.title(listing, 'search'),
      h('div', { cls: 'searchbox hint' }, icon('search', 18), h('span', {}, word(listing.language, 'searchField')), h('span', { cls: 'end' }, icon('mic', 18))),
      h('div', { cls: 'ios-block' }, this.heading(word(listing.language, 'suggested')), h('div', { cls: 'app-rows' }, this.adRow(listing), this.otherRows(apps, listing.language, 2))),
      h('div', { cls: 'ios-block' }, this.heading(word(listing.language, 'browse')), h('div', { cls: 'tiles ghost', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5, 6].map(() => h('i', {})))),
      this.tabs(listing, 'search'));
  },

  adToday(listing, device) {
    listing.notes.add('Today ads need a custom product page. Its screenshots move behind the icon; these are the normal ones. Apple picks the colors from the icon, here they are an approximation.');
    const { images } = listing.screenshots(device);
    const image = listing.appIcon;
    const story = () => h('div', { cls: 'story ghost', 'aria-hidden': 'true', style: { height: `${Math.max(180, Math.min(395, device.h - 480))}px` } }, bars(70, 10), bars(220, 22), bars(160, 10));
    // Twice the same, so the row can move on without an end
    const row = images.length ? [...images, ...images, ...images, ...images].slice(0, Math.max(8, images.length * 2)) : [];
    return this.screen(device, 'ios-today', this.title(listing, 'today'),
      h('div', { cls: 'stories' }, story(),
        h('div', { cls: 'today-ad' }, h('div', { cls: 'today-back' }, image ? h('img', { cls: 'today-color', src: image.src, alt: '' }) : null,
          h('div', { cls: 'today-shots', 'aria-hidden': 'true' }, h('div', {}, row.map(({ src, w, h: height }) => h('img', { src, alt: '', style: { 'aspect-ratio': `${w} / ${height}` } })))),
          h('i', { cls: 'today-shade' })), appIcon(listing, 76, 0.225),
          h('div', { cls: 'result-head' }, h('div', {}, h('b', {}, listing.text('name') || missing('name')), h('p', { cls: 'sub' }, this.adLabel(listing), listing.text('subtitle') || missing('subtitle'))), this.getButton(listing))),
        story()),
      this.tabs(listing, 'today'));
  },

  /** The end of somebody else's page */
  adProduct(listing, device) {
    const { language } = listing;
    // The first one is the app whose page this is
    const [other, ...apps] = this.others(listing);
    listing.notes.add('At the bottom of other apps’ pages, except in mainland China. This ad shows only the icon, name and subtitle.');
    const row = (key, width, value) => h('div', { cls: 'row' }, h('span', {}, word(language, key)), h('span', { cls: 'end' }, value || bars(width)));
    return this.screen(device, '', h('div', { cls: 'ios-nav other-app' }, h('span', { cls: 'glass' }, icon('back', 20, 2.4)), other && other.icon ? h('img', { cls: 'app-icon', src: other.icon.src, alt: other.name, style: { width: '34px', height: '34px', 'border-radius': '8px' } }) : bars(34, 34), h('span', { cls: 'get' }, (other && other.price) || word(language, 'get'))),
      h('div', { cls: 'ios-block' }, h('h2', {}, word(language, 'information')), row('seller', 90, other && other.developer), row('category', 60, other && categoryName('ios', language, other.category)), row('age', 30, other && other.age), ['website', 'privacyPolicy'].map((key) => h('div', { cls: 'row link' }, word(language, key)))),
      h('div', { cls: 'ios-block' }, this.heading(word(language, 'alsoLike')), h('div', { cls: 'app-rows' }, this.adRow(listing), this.otherRows(apps, language, 2))),
      this.tabs(listing, 'apps'));
  },

  /** The chosen search's apps, for screens where Apple picks them some other way */
  others(listing) {
    const found = currentSearch();
    if (found && found.term) listing.notes.add(`Apple chooses the other apps here in its own way; these are results for “${found.term}” in the ${found.country} store.`);
    return found ? found.apps : [];
  },

  /** Your app among the others, where it is now, or first if it isn't there */
  results(listing, own, width, { ad = false, web = false, tablet = false } = {}) {
    const found = currentSearch();
    if (!found) return [own, this.ghost(width), tablet || web ? [this.ghost(width), this.ghost(width)] : null];
    const cards = found.apps.map((app) => this.otherCard(app, listing, width, { web, tablet }));
    const { term, country, position, lookedAt } = found;
    const placed = !ad && Number.isInteger(position) && position <= cards.length;
    if (term && !ad) {
      listing.notes.add(Number.isInteger(position)
        ? `“${term}” in the ${country} store: your app is number ${position + 1} now${placed ? '' : ', but shown first here'}. The order on a device can differ a little.`
        : `“${term}” in the ${country} store: your app wasn’t found in the first ${lookedAt}, so it’s shown first here.`);
    }
    cards.splice(placed ? position : 0, 0, own);
    return cards;
  },

  search(listing, device, { ad = false, query = '' } = {}) {
    const tablet = device.w > 600;
    const { images } = listing.screenshots(device);
    const inner = device.w - (tablet ? 80 : 40);
    const width = tablet ? (inner - 28) / 2 : inner;
    return h('div', { cls: `ios ios-search ${tablet ? 'ios-wide' : ''} ${device.kind === 'phone' ? 'ios-phone' : ''}` }, statusBar(device),
      h('div', { cls: 'searchbox' }, icon('search', 18), (currentSearch() || {}).term || query || listing.text('name').split(/[:\-–—]/)[0].trim() || word(listing.language, 'search')),
      h('div', { cls: 'results' }, this.results(listing, this.searchCard(listing, images, width, { ad }), width, { ad, tablet })),
      this.tabs(listing, 'search'));
  },

  web(view, listing) {
    const { language } = listing;
    const platforms = listing.platforms;
    const first = platforms[0];
    const side = h('aside', {}, h('b', {}, 'App Store'), h('div', { cls: 'searchbox' }, icon('search', 14), (view === 'search' && (currentSearch() || {}).term) || word(language, 'search')), ['today', 'games', 'apps', 'arcade'].map((key) => h('span', {}, icon(key, 16, 1.8), word(language, key))));
    if (view === 'search') {
      return h('div', { cls: 'ios ios-web' }, side, h('div', { cls: 'web-main' }, h('div', { cls: 'web-results' }, this.results(listing, this.searchCard(listing, first ? first[2] : [], 450, { web: true }), 450, { web: true }))));
    }
    const image = listing.appIcon;
    const sizes = { portrait: 228, landscape: 470, radius: 20 };
    return h('div', { cls: 'ios ios-web' }, side, h('div', { cls: 'web-main' },
      h('div', { cls: 'hero' }, image ? h('img', { cls: 'hero-back', src: image.src, alt: '' }) : null, appIcon(listing, 194, 0.225),
        h('div', { cls: 'hero-text' }, h('h1', {}, listing.text('name') || missing('name')), h('p', { cls: 'sub' }, listing.text('subtitle') || missing('subtitle')),
          h('small', {}, [DATA.app.price || word(language, 'free'), DATA.app.inAppPurchases ? word(language, 'iap') : null].filter(Boolean).join(' · ')), h('span', { cls: 'hero-share' }, icon('share', 14), word(language, 'share')))),
      this.badges(listing),
      first ? carousel(first[2], sizes) : h('div', { cls: 'no-shots' }, 'No screenshots'),
      this.otherDevices(listing, first && first[1], sizes),
      h('section', { cls: 'first' }, this.description(listing)), this.lower(listing)));
  },
};

/** Only web links become links: the files could hold anything. */
function safeUrl(url) { return /^https?:\/\//i.test(url) ? url : null; }
