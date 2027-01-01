// What the files say, and what a customer would see where the files say nothing.
const DATA = JSON.parse(document.getElementById('data').textContent);
const LIMITS = DATA.limits;

/** Builds an element. Listing texts only ever go in as text, never as HTML. */
function h(tag, props, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [name, v] of Object.entries(value)) element.style.setProperty(name, v);
    else element.setAttribute(key === 'cls' ? 'class' : key, value === true ? '' : value);
  }
  element.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}

const ICONS = {
  back: 'M15 5l-7 7 7 7', forward: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', arrow: 'M4 12h15M13 6l6 6-6 6', arrowBack: 'M20 12H5M11 6l-6 6 6 6',
  share: 'M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2', search: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM15.5 15.5L21 21', close: 'M6 6l12 12M18 6L6 18',
  dots: 'M12 5v.01M12 12v.01M12 19v.01', phone: 'M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1z', rotate: 'M4 12a8 8 0 0113.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 01-13.7 5.6L4 15M4 20v-5h5',
  today: 'M6 3h12v18H6zM9 7h6v5H9zM9 16h6', games: 'M8 8h8a5 5 0 015 5v1a3 3 0 01-5.500 1.500h-7A3 3 0 013 14v-1a5 5 0 015-5zM8 10.500v3M6.500 12h3M16 11v.01M17.500 13v.01',
  apps: 'M12 3l9 4.500-9 4.500-9-4.500zM3 12l9 4.500 9-4.500M3 16.500L12 21l9-4.500', arcade: 'M12 9a3 3 0 100-6 3 3 0 000 6zM12 9v6M4 15h16v5H4z', books: 'M5 4h14v16H5zM9 4v8l2.500-2 2.500 2V4',
  category: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', moon: 'M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z', sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400',
  long: 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4', minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8v.01', warn: 'M12 4l9 16H3zM12 10v4M12 17v.01', changes: 'M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4',
  page: 'M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2zM8.500 7h3v3h-3zM8.500 14h7M8.500 17h4', about: 'M5 5h14M5 10h14M5 15h14M5 20h8', feature: 'M3 6h18v9H3zM3 19h10', competitors: 'M5 20v-7h4v7zM10 20V5h4v15zM15 20v-10h4v10z', content: 'M4 4h7v9H4zM14 4h6v5h-6zM14 12h6v8h-6zM4 16h7v4H4z',
  adSearch: 'M9.500 4a5.500 5.500 0 100 11 5.500 5.500 0 000-11zM13.500 13.500L16 16M4 20h16', adTab: 'M4 5h4v4H4zM11 7h9M4 15h4v4H4zM11 17h9', adToday: 'M5 3h14v9H5zM5 15h14v6H5z', adProduct: 'M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2zM8.500 7h7M8.500 10h7M8.500 14h3v3h-3zM14 15.500h1.500',
  mic: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4',
  person: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7', bookmark: 'M6 3h12v18l-6-4-6 4zM12 7v6M9 10h6',
};
function icon(name, size = 24, width = 2) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const attributes = { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
  for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

const SET_NAMES = {
  APP_IPHONE_67: 'iPhone 6.9″', APP_IPHONE_65: 'iPhone 6.5″', APP_IPHONE_61: 'iPhone 6.3″', APP_IPHONE_58: 'iPhone 6.1″', APP_IPHONE_55: 'iPhone 5.5″',
  APP_IPHONE_47: 'iPhone 4.7″', APP_IPHONE_40: 'iPhone 4″', APP_IPHONE_35: 'iPhone 3.5″', APP_IPHONE_DUO: 'iPhone Duo',
  APP_IPAD_PRO_3GEN_129: 'iPad 13″', APP_IPAD_PRO_129: 'iPad 12.9″', APP_IPAD_PRO_3GEN_11: 'iPad 11″', APP_IPAD_105: 'iPad 10.5″', APP_IPAD_97: 'iPad 9.7″',
  APP_DESKTOP: 'Mac', APP_APPLE_TV: 'Apple TV', APP_APPLE_VISION_PRO: 'Apple Vision Pro',
  phoneScreenshots: 'Phone', sevenInchScreenshots: '7″ tablet', tenInchScreenshots: '10″ tablet', tvScreenshots: 'TV', wearScreenshots: 'Watch',
};
const setName = (set) => SET_NAMES[set] || set.replace(/^APP_WATCH_/, 'Apple Watch ').replace(/^IMESSAGE_APP_/, 'iMessage ').replace(/_/g, ' ');

const LARGE_IPHONES = ['APP_IPHONE_67', 'APP_IPHONE_65', 'APP_IPHONE_61', 'APP_IPHONE_58', 'APP_IPHONE_55', 'APP_IPHONE_47', 'APP_IPHONE_40', 'APP_IPHONE_35'];
const IPADS = ['APP_IPAD_PRO_3GEN_129', 'APP_IPAD_PRO_129', 'APP_IPAD_PRO_3GEN_11', 'APP_IPAD_105', 'APP_IPAD_97'];

// `sets`: whose screenshots the device shows, best first (Apple scales a size
// that wasn't uploaded from another one). Sizes in points.
const DEVICES = {
  ios: [
    { id: 'iphone', name: 'iPhone 6.9″', w: 440, h: 956, kind: 'phone', sets: LARGE_IPHONES },
    { id: 'iphone-medium', name: 'iPhone 6.3″', w: 402, h: 874, kind: 'phone', sets: ['APP_IPHONE_61', 'APP_IPHONE_65', 'APP_IPHONE_67', 'APP_IPHONE_58', 'APP_IPHONE_55', 'APP_IPHONE_47'] },
    { id: 'iphone-small', name: 'iPhone 4.7″', w: 375, h: 667, kind: 'phone', home: true, sets: ['APP_IPHONE_47', 'APP_IPHONE_55', 'APP_IPHONE_58', 'APP_IPHONE_61', 'APP_IPHONE_65', 'APP_IPHONE_67'] },
    { id: 'iphone-duo', name: 'iPhone Duo (open)', w: 669, h: 951, kind: 'phone', sets: ['APP_IPHONE_DUO'], only: (image) => Math.max(image.w, image.h) > 2100 },
    { id: 'iphone-duo-outer', name: 'iPhone Duo (closed)', w: 466, h: 678, kind: 'phone', sets: ['APP_IPHONE_DUO'], only: (image) => Math.max(image.w, image.h) < 2100 },
    { id: 'ipad', name: 'iPad 13″', w: 1032, h: 1376, kind: 'tablet', home: true, sets: IPADS },
    { id: 'ipad-11', name: 'iPad 11″', w: 834, h: 1210, kind: 'tablet', home: true, sets: ['APP_IPAD_PRO_3GEN_11', 'APP_IPAD_PRO_3GEN_129', 'APP_IPAD_PRO_129', 'APP_IPAD_105', 'APP_IPAD_97'] },
    { id: 'web', name: 'Web, computer', w: 1280, h: 860, kind: 'web', sets: [] },
  ],
  android: [
    { id: 'phone', name: 'Phone', w: 412, h: 915, kind: 'phone', sets: ['phoneScreenshots'] },
    { id: 'phone-small', name: 'Small phone', w: 360, h: 640, kind: 'phone', sets: ['phoneScreenshots'] },
    { id: 'tablet-7', name: '7″ tablet', w: 600, h: 960, kind: 'tablet', sets: ['sevenInchScreenshots', 'tenInchScreenshots', 'phoneScreenshots'] },
    { id: 'tablet-10', name: '10″ tablet', w: 800, h: 1280, kind: 'tablet', sets: ['tenInchScreenshots', 'sevenInchScreenshots', 'phoneScreenshots'] },
    { id: 'web', name: 'Web, computer', w: 1280, h: 860, kind: 'web', sets: [] },
  ],
};
// The device tabs on the web pages, also the "iPhone, iPad" line in the App Store
const PLATFORMS = {
  ios: [['iPhone', LARGE_IPHONES], ['iPhone Duo', ['APP_IPHONE_DUO']], ['iPad', IPADS], ['Mac', ['APP_DESKTOP']], ['Apple Watch', /^APP_WATCH/], ['Apple TV', ['APP_APPLE_TV']], ['Vision', ['APP_APPLE_VISION_PRO']], ['iMessage', /^IMESSAGE/]],
  android: [['Phone', ['phoneScreenshots']], ['Tablet', ['tenInchScreenshots', 'sevenInchScreenshots']], ['TV', ['tvScreenshots']], ['Watch', ['wearScreenshots']]],
};

/** One language of one version (`current` or `compare`) of a store's listing. */
class Listing {
  constructor(store, version, language) {
    this.store = store;
    this.version = version;
    this.language = language;
    this.source = DATA.stores[store][version];
    this.own = this.source && this.source.languages[language];
    this.primary = this.source && this.source.languages[this.source.primary];
    this.notes = new Set();
  }

  /** { rating, ratings, country } as customers see them now, if it was looked up */
  get ratings() { return (DATA.stores[this.store].ratings || {})[this.language] || null; }

  text(key) { return (this.own && this.own.texts[key]) || ''; }

  get sets() {
    if (this.own && Object.keys(this.own.sets).length) return this.own.sets;
    const sets = (this.primary && this.primary.sets) || {};
    if (Object.keys(sets).length && this.language !== this.source.primary) {
      this.notes.add(`No screenshots for ${this.language} in the files. Customers would see the ones for ${this.source.primary}, as here.`);
    }
    return sets;
  }

  get category() {
    return categoryName(this.store, this.language, (this.store === 'android' && DATA.app.androidCategory) || DATA.app.category);
  }

  image(type) {
    const own = this.own && this.own.images[type];
    if (own) return own;
    return (this.primary && this.primary.images[type]) || null;
  }

  /** Which screenshots this device shows. */
  screenshots(device) {
    const names = Object.keys(this.sets).filter((name) => !device.only || this.sets[name].some(device.only));
    const set = device.sets.find((name) => names.includes(name));
    if (!set) {
      this.notes.add(`No ${device.name} screenshots in the files.`);
      return { set: null, images: [] };
    }
    if (set !== device.sets[0]) this.notes.add(`No ${setName(device.sets[0])} screenshots, so these are the ${setName(set)} ones${this.store === 'ios' ? ', which Apple scales to fit' : ''}.`);
    return { set, images: device.only ? this.sets[set].filter(device.only) : this.sets[set] };
  }

  /** [[platform name, set, images]] for the platforms that have screenshots */
  get platforms() {
    const names = Object.keys(this.sets);
    return PLATFORMS[this.store].flatMap(([name, sets]) => {
      const found = Array.isArray(sets) ? sets.find((set) => names.includes(set)) : names.find((set) => sets.test(set));
      return found ? [[name, found, this.sets[found]]] : [];
    });
  }

  get appIcon() {
    if (this.store === 'android') return this.image('icon');
    // The App Store takes the icon from the build
    if (DATA.app.icon) return DATA.app.icon;
    const play = DATA.stores.android && DATA.stores.android.current;
    return (play && play.languages[play.primary].images.icon) || null;
  }
}

const TEXT_KEYS = {
  ios: ['name', 'subtitle', 'promotional_text', 'description', 'keywords', 'release_notes', 'marketing_url', 'support_url', 'privacy_url', 'apple_tv_privacy_policy'],
  android: ['title', 'short_description', 'full_description', 'changelog', 'video'],
};
const TEXT_NAMES = {
  name: 'Name', subtitle: 'Subtitle', promotional_text: 'Promotional text', description: 'Description', keywords: 'Keywords', release_notes: 'What’s New',
  marketing_url: 'Marketing URL', support_url: 'Support URL', privacy_url: 'Privacy policy URL', apple_tv_privacy_policy: 'Apple TV privacy policy',
  title: 'Title', short_description: 'Short description', full_description: 'Full description', changelog: 'What’s new', video: 'Video',
};
const ids = (images) => (images || []).map((image) => image.id).join();

/** Names of everything that differs from the older copy, for one language. */
function changesIn(store, language) {
  const { current, compare } = DATA.stores[store];
  if (!compare) return [];
  const now = current.languages[language], before = compare.languages[language];
  if (!now) return ['Language not in the new files'];
  if (!before) return ['New language'];
  const all = (key) => [...new Set([...Object.keys(now[key]), ...Object.keys(before[key])])];
  return [
    ...TEXT_KEYS[store].filter((key) => (now.texts[key] || '') !== (before.texts[key] || '')).map((key) => TEXT_NAMES[key]),
    ...all('images').filter((key) => (now.images[key] || {}).id !== (before.images[key] || {}).id),
    ...all('sets').filter((key) => ids(now.sets[key]) !== ids(before.sets[key])).map((key) => `${setName(key)} screenshots`),
  ];
}

/** Word diff: [[' ' | '-' | '+', text]]. */
function diffWords(before, after) {
  // Languages without spaces are compared by character
  const split = (text) => text.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]|\s+|[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]+/gu) || [];
  const a = split(before), b = split(after);
  let start = 0, endA = a.length, endB = b.length;
  while (start < endA && start < endB && a[start] === b[start]) start++;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const n = endA - start, m = endB - start, width = m + 1;
  const table = new Uint16Array((n + 1) * width);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i * width + j] = a[start + i] === b[start + j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  const parts = [];
  const add = (kind, text) => { const last = parts[parts.length - 1]; if (last && last[0] === kind) last[1] += text; else parts.push([kind, text]); };
  a.slice(0, start).forEach((text) => add(' ', text));
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[start + i] === b[start + j]) { add(' ', a[start + i]); i++; j++; }
    else if (i < n && (j === m || table[(i + 1) * width + j] >= table[i * width + j + 1])) add('-', a[start + i++]);
    else add('+', b[start + j++]);
  }
  a.slice(endA).forEach((text) => add(' ', text));
  // A rewritten text reads better as old and new than as word salad
  const kept = parts.reduce((sum, [kind, text]) => sum + (kind === ' ' ? text.trim().length : 0), 0);
  if (before && after && kept < Math.max(before.length, after.length) * 0.4) return [['-', before], [' ', '\n'], ['+', after]];
  return parts;
}
