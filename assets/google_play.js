// Google Play: the app on phones and tablets, and play.google.com

/** Play shows b, i, u and line breaks in the full description; other tags stay as typed. */
function playText(text) {
  const root = h('span', {});
  const open = [root];
  for (const part of text.split(/(<\/?(?:b|i|u|br)\s*\/?>)/i)) {
    const tag = part.match(/^<(\/?)(b|i|u|br)\s*\/?>$/i);
    if (!tag) open[open.length - 1].append(part);
    else if (tag[2].toLowerCase() === 'br') open[open.length - 1].append('\n');
    else if (!tag[1]) { const element = h(tag[2].toLowerCase(), {}); open[open.length - 1].append(element); open.push(element); }
    else if (open.length > 1) open.pop();
  }
  return root;
}

const GOOGLE_PLAY = {
  views: [['page', 'Store listing'], ['about', 'About this app'], ['search', 'Search results'], ['feature', 'Feature graphic']],
  render(view, listing, device) {
    if (device.kind === 'web') return this.web(view, listing);
    if (view === 'about') return this.about(listing, device);
    if (view === 'search') return this.search(listing, device);
    if (view === 'feature') return this.feature(listing, device);
    return this.page(listing, device);
  },

  install(listing) { return h('span', { cls: 'install' }, DATA.app.price || word(listing.language, 'install')); },
  developer() { return h('div', { cls: 'play-dev' }, DATA.app.developer || bars(80)); },
  purchases(listing) { return DATA.app.inAppPurchases ? h('small', {}, word(listing.language, 'playIap')) : null; },

  stats(listing) {
    const { language } = listing;
    return h('div', { cls: 'stats' },
      h('div', {}, h('b', {}, bars(24, 12), ' ★'), h('small', {}, word(language, 'ratingsPlay'))),
      h('div', {}, h('b', {}, bars(34, 12)), h('small', {}, word(language, 'downloads'))),
      h('div', {}, h('b', {}, bars(18, 18)), h('small', {}, bars(44, 8))));
  },

  /** With a video, Play starts the row with the feature graphic and a play button */
  media(listing, images, height) {
    const video = listing.text('video'), graphic = listing.image('featureGraphic');
    const tiles = images.map((image, index) => h('button', { cls: 'shot', onclick: (event) => openViewer(images, index, event.currentTarget.firstChild), 'aria-label': `Screenshot ${index + 1} of ${images.length}`, style: { height: `${height}px`, 'aspect-ratio': `${image.w} / ${image.h}` } }, h('img', { src: image.src, alt: '', loading: 'lazy' })));
    if (video) {
      tiles.unshift(h('a', { cls: 'shot trailer', href: safeUrl(video), target: '_blank', rel: 'noreferrer', title: video, style: { height: `${height}px`, 'aspect-ratio': '1024 / 500' } }, graphic ? h('img', { src: graphic.src, alt: '' }) : null, h('i', { cls: 'play' })));
    }
    return tiles.length ? h('div', { cls: 'carousel' }, tiles) : h('div', { cls: 'no-shots' }, 'No screenshots');
  },

  heading(text, onclick) { return h('button', { cls: 'play-heading', onclick }, h('h2', {}, text), icon('arrow', 22, 1.8)); },

  topBar(...middle) { return h('div', { cls: 'play-top' }, icon('arrowBack', 24, 1.8), h('span', { cls: 'middle' }, middle), icon('search', 24, 1.8), icon('dots', 24, 3)); },

  tabs(listing, active) {
    const keys = ['games', 'apps', 'search', 'books'];
    return h('nav', { cls: 'play-tabs' }, keys.map((key) => h('span', { cls: key === active ? 'active' : '' }, h('i', {}, icon(key, 22, 1.8)), word(listing.language, key))));
  },

  underMedia(listing) {
    const { language } = listing;
    return [
      this.heading(word(language, 'about'), () => setState({ view: 'about' })),
      h('p', { cls: 'grey' }, listing.text('short_description') || missing('short description')),
      listing.category ? h('div', { cls: 'chips' }, h('span', {}, listing.category)) : null,
      this.heading(word(language, 'dataSafety')), h('div', { cls: 'safety' }, bars(220), bars(180)),
      this.heading(word(language, 'ratingsPlay')), h('div', { cls: 'rating' }, bars(60, 48), h('div', { cls: 'rating-bars' }, [92, 50, 26, 12, 18].map((w) => h('i', { style: { '--w': `${w}%` } })))),
    ];
  },

  page(listing, device) {
    const { images } = listing.screenshots(device);
    const tablet = device.w >= 600;
    return h('div', { cls: `play ${tablet ? 'play-wide' : ''}` }, statusBar(device), this.topBar(),
      h('div', { cls: 'play-body' },
        h('div', { cls: 'play-head' }, appIcon(listing, tablet ? 96 : 72, 0.2), h('div', {}, h('h1', {}, listing.text('title') || missing('title')), this.developer(), this.purchases(listing))),
        this.stats(listing), this.install(listing), this.media(listing, images, tablet ? 300 : 204), this.underMedia(listing)),
      this.tabs(listing, 'apps'));
  },

  aboutBody(listing) {
    const changelog = listing.text('changelog'), full = listing.text('full_description');
    return [
      h('h3', { cls: 'short' }, listing.text('short_description') || missing('short description')),
      h('div', { cls: 'full-text' }, full ? playText(full) : missing('full description')),
      h('h3', {}, word(listing.language, 'whatsNew')), h('div', { cls: 'full-text' }, changelog || missing('changelog')),
    ];
  },

  about(listing, device) {
    return h('div', { cls: `play ${device.w >= 600 ? 'play-wide' : ''}` }, statusBar(device),
      h('div', { cls: 'play-top about-top' }, icon('arrowBack', 24, 1.8), appIcon(listing, 32, 0.2), h('span', { cls: 'middle' }, h('b', {}, listing.text('title')), h('small', {}, word(listing.language, 'about')))),
      h('div', { cls: 'play-body' }, this.aboutBody(listing)));
  },

  searchCard(listing, images, height) {
    return h('div', { cls: 'play-result' },
      h('div', { cls: 'result-head' }, appIcon(listing, 56, 0.2), h('div', {}, h('b', {}, listing.text('title') || missing('title')), h('small', {}, DATA.app.developer || bars(80)), h('small', {}, bars(24, 8), ' ★')), this.install(listing)),
      this.media(listing, images, height));
  },

  /** Somebody else's app, with `shots` empty screenshots */
  ghost(shots = 0) { return h('div', { cls: 'play-result ghost', 'aria-hidden': 'true' }, h('div', { cls: 'result-head' }, bars(56, 56), h('div', {}, bars(140, 12), bars(80, 9))), shots ? h('div', { cls: 'ghost-shots' }, Array.from({ length: shots }, () => bars(146, 260))) : null); },

  search(listing, device) {
    const { images } = listing.screenshots(device);
    return h('div', { cls: `play ${device.w >= 600 ? 'play-wide' : ''}` }, statusBar(device),
      h('div', { cls: 'play-search' }, icon('arrowBack', 22, 1.8), listing.text('title').split(/[:\-–—]/)[0].trim(), h('span', { cls: 'end' }, icon('close', 20, 1.8))),
      h('div', { cls: 'play-body' }, this.searchCard(listing, images, device.w >= 600 ? 260 : 190), this.ghost(), this.ghost(), this.ghost()), this.tabs(listing, 'search'));
  },

  featureCard(listing) {
    const graphic = listing.image('featureGraphic');
    return h('div', { cls: 'feature-card' }, graphic ? h('img', { cls: 'feature', src: graphic.src, alt: 'Feature graphic' }) : h('div', { cls: 'no-shots' }, 'No feature graphic'),
      h('div', { cls: 'result-head' }, appIcon(listing, 48, 0.2), h('div', {}, h('b', {}, listing.text('title')), h('small', {}, DATA.app.developer || bars(80)), h('small', {}, bars(24, 8), ' ★'))));
  },

  /** Where Google recommends the app in a collection */
  feature(listing, device) {
    return h('div', { cls: `play ${device.w >= 600 ? 'play-wide' : ''}` }, statusBar(device), h('div', { cls: 'play-search' }, icon('search', 22, 1.8), word(listing.language, 'search')),
      h('div', { cls: 'play-body' }, h('div', { cls: 'collection' }, bars(170, 16)), this.featureCard(listing), h('div', { cls: 'collection' }, bars(130, 16)), this.ghost(), this.ghost(), this.ghost()), this.tabs(listing, 'apps'));
  },

  web(view, listing) {
    const { language } = listing;
    const top = h('div', { cls: 'play-webtop' }, h('b', {}, 'Google Play'), ['games', 'apps', 'books'].map((key) => h('span', { cls: key === 'apps' ? 'active' : '' }, word(language, key))), h('span', { cls: 'end' }, icon('search', 22, 1.8)));
    const platforms = listing.platforms;
    const holder = h('div', {});
    const show = (index) => {
      const chips = platforms.length > 1 ? h('div', { cls: 'chips tabs' }, platforms.map(([name], i) => h('button', { cls: i === index ? 'active' : '', onclick: () => show(i) }, name))) : null;
      holder.replaceChildren(...[chips, this.media(listing, platforms[index] ? platforms[index][2] : [], 296)].filter(Boolean));
    };
    show(0);
    if (view === 'search') return h('div', { cls: 'play play-web' }, top, h('div', { cls: 'web-body' }, this.searchCard(listing, platforms[0] ? platforms[0][2] : [], 260), this.ghost(7), this.ghost(7)));
    if (view === 'feature') return h('div', { cls: 'play play-web' }, top, h('div', { cls: 'web-body narrow' }, this.featureCard(listing)));
    const page = h('div', { cls: 'web-body' },
      h('div', { cls: 'web-head' }, h('div', {}, h('h1', {}, listing.text('title') || missing('title')), this.developer(), this.purchases(listing), this.stats(listing), h('div', { cls: 'web-buttons' }, this.install(listing), h('span', { cls: 'green' }, icon('share', 18), word(language, 'share')))), appIcon(listing, 240, 0.2)),
      h('div', { cls: 'web-columns' }, h('div', {}, holder, this.underMedia(listing)), h('div', { cls: 'web-side' }, h('div', { cls: 'safety' }, bars(160), bars(120)), [1, 2, 3].map(() => this.ghost()))));
    if (view !== 'about') return h('div', { cls: 'play play-web' }, top, page);
    return h('div', { cls: 'play play-web dimmed' }, top, page, h('div', { cls: 'web-dialog' }, h('div', { cls: 'result-head' }, appIcon(listing, 48, 0.2), h('div', {}, h('b', {}, listing.text('title')), h('small', {}, word(language, 'about')))), this.aboutBody(listing)));
  },
};
