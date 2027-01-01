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
  render(view, listing, device) {
    if (device.kind === 'web') return this.web(view, listing);
    return view === 'search' ? this.search(listing, device) : this.page(listing, device);
  },

  getButton(listing) {
    return h('span', { cls: 'get' }, DATA.app.price || word(listing.language, 'get'));
  },

  badges(listing) {
    const { language } = listing;
    const count = Object.keys(listing.source.languages).length;
    const badge = (title, value, below) => h('div', { cls: 'badge' }, h('small', {}, title), h('b', {}, value), below);
    return h('div', { cls: 'badges' },
      badge(word(language, 'ratings'), bars(34, 18), h('small', { cls: 'stars' }, '★★★★★')),
      badge(word(language, 'age'), bars(30, 18), bars(40, 8)),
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
      h('section', {}, h('h2', {}, word(language, 'reviews')), h('div', { cls: 'rating' }, bars(70, 44), h('div', { cls: 'rating-bars' }, [92, 60, 34, 20, 12].map((w) => h('i', { style: { '--w': `${w}%` } }))))),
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

  /** What Apple shows in results: the first three portrait screenshots, or one landscape */
  searchCard(listing, images, width) {
    const landscape = images[0] && images[0].w > images[0].h;
    const shown = landscape ? images.slice(0, 1) : images.slice(0, 3);
    return h('div', { cls: 'ios-result' },
      h('div', { cls: 'result-head' }, appIcon(listing, 64, 0.225),
        h('div', {}, h('b', {}, listing.text('name') || missing('name')), h('p', { cls: 'sub' }, listing.text('subtitle') || missing('subtitle')), h('small', { cls: 'stars' }, '★★★★★ ', bars(30, 8))),
        h('div', { cls: 'result-get' }, this.getButton(listing), DATA.app.inAppPurchases ? h('small', {}, word(listing.language, 'iap')) : null)),
      shown.length ? carousel(shown, { portrait: (width - 16) / 3, landscape: width, radius: 14, cls: 'fixed' }) : h('div', { cls: 'no-shots' }, 'No screenshots'));
  },

  /** Somebody else's app */
  ghost(width) {
    return h('div', { cls: 'ios-result ghost', 'aria-hidden': 'true' }, h('div', { cls: 'result-head' }, bars(64, 64), h('div', {}, bars(130, 14), bars(90, 10)), bars(66, 30)), h('div', { cls: 'ghost-shots' }, [1, 2, 3].map(() => bars((width - 16) / 3, width * 0.65))));
  },

  search(listing, device) {
    const tablet = device.w > 600;
    const { images } = listing.screenshots(device);
    const inner = device.w - (tablet ? 80 : 40);
    const width = tablet ? (inner - 28) / 2 : inner;
    const empty = () => this.ghost(width);
    return h('div', { cls: `ios ios-search ${tablet ? 'ios-wide' : ''} ${device.kind === 'phone' ? 'ios-phone' : ''}` }, statusBar(device),
      h('div', { cls: 'searchbox' }, icon('search', 18), listing.text('name').split(/[:\-–—]/)[0].trim() || word(listing.language, 'search')),
      h('div', { cls: 'results' }, this.searchCard(listing, images, width), empty(), tablet ? [empty(), empty()] : null),
      this.tabs(listing, 'search'));
  },

  web(view, listing) {
    const { language } = listing;
    const platforms = listing.platforms;
    const first = platforms[0];
    const side = h('aside', {}, h('b', {}, 'App Store'), h('div', { cls: 'searchbox' }, icon('search', 14), word(language, 'search')), ['today', 'games', 'apps', 'arcade'].map((key) => h('span', {}, icon(key, 16, 1.8), word(language, key))));
    if (view === 'search') {
      return h('div', { cls: 'ios ios-web' }, side, h('div', { cls: 'web-main' }, h('div', { cls: 'web-results' }, this.searchCard(listing, first ? first[2] : [], 450), [1, 2, 3].map(() => this.ghost(450)))));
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
