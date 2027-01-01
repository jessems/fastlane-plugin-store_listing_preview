// The stores' own words, so a listing isn't judged inside an English page.
// Languages that aren't here fall back to English.
const WORDS = ['get', 'more', 'iap', 'ratings', 'age', 'category', 'developer', 'language', 'reviews', 'whatsNew', 'privacy', 'information',
  'website', 'support', 'privacyPolicy', 'today', 'games', 'apps', 'arcade', 'search', 'install', 'playIap', 'downloads', 'about', 'dataSafety', 'ratingsPlay', 'share', 'seller', 'books', 'free',
  'ad', 'suggested', 'alsoLike', 'searchField', 'browse'];
const STRINGS = {
  en: ['Get', 'more', 'In-App Purchases', 'Ratings', 'Age', 'Category', 'Developer', 'Language', 'Ratings & Reviews', 'What’s New', 'App Privacy', 'Information',
    'Developer Website', 'App Support', 'Privacy Policy', 'Today', 'Games', 'Apps', 'Arcade', 'Search', 'Install', 'In-app purchases', 'Downloads', 'About this app', 'Data safety', 'Ratings and reviews', 'Share', 'Seller', 'Books', 'Free',
    'Ad', 'Suggested', 'You Might Also Like', 'Games, Apps, Stories, and More', 'Browse'],
  de: ['Laden', 'mehr', 'In-App-Käufe', 'Bewertungen', 'Alter', 'Kategorie', 'Entwicklungsteam', 'Sprache', 'Bewertungen und Rezensionen', 'Neuheiten', 'App-Datenschutz', 'Informationen',
    'Entwicklerwebsite', 'App-Support', 'Datenschutzrichtlinie', 'Heute', 'Spiele', 'Apps', 'Arcade', 'Suchen', 'Installieren', 'In-App-Käufe', 'Downloads', 'Über diese App', 'Datensicherheit', 'Bewertungen und Rezensionen', 'Teilen', 'Anbieter', 'Bücher', 'Kostenlos',
    'Anzeige', 'Vorschläge', 'Das gefällt dir vielleicht auch', 'Spiele, Apps, Storys und mehr', 'Entdecken'],
  fr: ['Obtenir', 'plus', 'Achats intégrés', 'Notes', 'Âge', 'Catégorie', 'Création', 'Langue', 'Notes et avis', 'Nouveautés', 'Confidentialité de l’app', 'Informations',
    'Site web du développeur', 'Assistance', 'Engagement de confidentialité', 'Aujourd’hui', 'Jeux', 'Apps', 'Arcade', 'Rechercher', 'Installer', 'Achats via l’application', 'Téléchargements', 'À propos de l’application', 'Sécurité des données', 'Notes et avis', 'Partager', 'Vendeur', 'Livres', 'Gratuit',
    'Annonce', 'Suggestions', 'Vous aimerez peut-être aussi', 'Jeux, apps, articles et plus', 'Explorer'],
  es: ['Obtener', 'más', 'Compras dentro de la app', 'Valoraciones', 'Edad', 'Categoría', 'Desarrollador', 'Idioma', 'Valoraciones y reseñas', 'Novedades', 'Privacidad de la app', 'Información',
    'Sitio web del desarrollador', 'Soporte de la app', 'Política de privacidad', 'Hoy', 'Juegos', 'Apps', 'Arcade', 'Buscar', 'Instalar', 'Compras en la aplicación', 'Descargas', 'Información de la aplicación', 'Seguridad de los datos', 'Valoraciones y reseñas', 'Compartir', 'Vendedor', 'Libros', 'Gratis',
    'Anuncio', 'Sugerencias', 'Quizá también te guste', 'Juegos, apps, historias y más', 'Explorar'],
  it: ['Ottieni', 'altro', 'Acquisti in-app', 'Valutazioni', 'Età', 'Categoria', 'Sviluppatore', 'Lingua', 'Valutazioni e recensioni', 'Novità', 'Privacy dell’app', 'Informazioni',
    'Sito web dello sviluppatore', 'Supporto app', 'Informativa sulla privacy', 'Oggi', 'Giochi', 'App', 'Arcade', 'Cerca', 'Installa', 'Acquisti in-app', 'Download', 'Informazioni sull’app', 'Sicurezza dei dati', 'Valutazioni e recensioni', 'Condividi', 'Venditore', 'Libri', 'Gratis',
    'Annuncio', 'Suggerimenti', 'Potrebbero piacerti anche', 'Giochi, app, storie e altro', 'Sfoglia'],
  pt: ['Obter', 'mais', 'Compras dentro do app', 'Avaliações', 'Idade', 'Categoria', 'Desenvolvido por', 'Idioma', 'Avaliações e opiniões', 'Novidades', 'Privacidade do app', 'Informações',
    'Site do desenvolvedor', 'Suporte do app', 'Política de privacidade', 'Hoje', 'Jogos', 'Apps', 'Arcade', 'Buscar', 'Instalar', 'Compras no app', 'Downloads', 'Sobre este app', 'Segurança dos dados', 'Notas e avaliações', 'Compartilhar', 'Vendedor', 'Livros', 'Grátis',
    'Anúncio', 'Sugestões', 'Você também pode gostar de', 'Jogos, apps, histórias e mais', 'Explorar'],
  nl: ['Download', 'meer', 'In-app-aankopen', 'Beoordelingen', 'Leeftijd', 'Categorie', 'Ontwikkelaar', 'Taal', 'Beoordelingen en recensies', 'Nieuw', 'App-privacy', 'Informatie',
    'Website van ontwikkelaar', 'App-ondersteuning', 'Privacybeleid', 'Vandaag', 'Games', 'Apps', 'Arcade', 'Zoek', 'Installeren', 'In-app-aankopen', 'Downloads', 'Over deze app', 'Gegevensveiligheid', 'Beoordelingen en reviews', 'Delen', 'Verkoper', 'Boeken', 'Gratis',
    'Advertentie', 'Suggesties', 'Suggesties voor jou', 'Games, apps, verhalen en meer', 'Blader'],
  ja: ['入手', 'さらに見る', 'アプリ内課金', '評価', '年齢', 'カテゴリ', 'デベロッパ', '言語', '評価とレビュー', 'アップデート', 'アプリのプライバシー', '情報',
    'デベロッパWebサイト', 'Appサポート', 'プライバシーポリシー', 'Today', 'ゲーム', 'アプリ', 'Arcade', '検索', 'インストール', 'アプリ内課金あり', 'ダウンロード', 'このアプリについて', 'データ セーフティ', '評価とレビュー', '共有', '販売元', '書籍', '無料',
    '広告', 'おすすめ', 'その他のおすすめ', 'ゲーム、アプリ、ストーリーなど', 'ブラウズ'],
  ko: ['받기', '더 보기', '앱 내 구입', '평가', '연령', '카테고리', '개발자', '언어', '평가 및 리뷰', '새로운 기능', '앱이 수집하는 개인정보', '정보',
    '개발자 웹 사이트', '앱 지원', '개인정보 처리방침', '투데이', '게임', '앱', 'Arcade', '검색', '설치', '인앱 구매', '다운로드', '앱 정보', '데이터 보안', '평점 및 리뷰', '공유', '제공자', '도서', '무료',
    '광고', '추천', '좋아할 만한 다른 앱', '게임, 앱, 스토리 등', '둘러보기'],
  'zh-Hans': ['获取', '更多', 'App 内购买', '评分', '年龄', '类别', '开发者', '语言', '评分及评论', '新功能', 'App 隐私', '信息',
    '开发者网站', 'App 支持', '隐私政策', 'Today', '游戏', 'App', 'Arcade', '搜索', '安装', '提供应用内购买', '次下载', '关于此应用', '数据安全', '评分和评价', '分享', '供应商', '图书', '免费',
    '广告', '建议', '你可能也会喜欢', '游戏、App、故事等', '浏览'],
  'zh-Hant': ['取得', '更多', 'App 內購買', '評分', '年齡', '類別', '開發者', '語言', '評分與評論', '新功能', 'App 隱私權', '資訊',
    '開發者網站', 'App 支援', '隱私權政策', 'Today', '遊戲', 'App', 'Arcade', '搜尋', '安裝', '應用程式內購', '次下載', '關於這個應用程式', '資料安全性', '評分和評論', '分享', '銷售商', '圖書', '免費',
    '廣告', '建議', '你可能也會喜歡', '遊戲、App、故事等', '瀏覽'],
  ar: ['تنزيل', 'المزيد', 'عمليات الشراء داخل التطبيق', 'التقييمات', 'العمر', 'الفئة', 'المطور', 'اللغة', 'التقييمات والمراجعات', 'ما الجديد', 'خصوصية التطبيق', 'المعلومات',
    'موقع المطور', 'دعم التطبيق', 'سياسة الخصوصية', 'اليوم', 'الألعاب', 'التطبيقات', 'Arcade', 'بحث', 'تثبيت', 'عمليات شراء داخل التطبيق', 'عمليات التنزيل', 'لمحة عن هذا التطبيق', 'أمان البيانات', 'التقييمات والمراجعات', 'مشاركة', 'البائع', 'الكتب', 'مجاني',
    'إعلان', 'اقتراحات', 'ربما يعجبك أيضًا', 'ألعاب وتطبيقات وقصص والمزيد', 'تصفح'],
};

/** The key in STRINGS that goes with a store's language code */
function wordLanguage(language) {
  const base = language.split('-')[0];
  return base === 'zh' ? (/Hant|TW|HK|MO/i.test(language) ? 'zh-Hant' : 'zh-Hans') : base;
}
function word(language, key) { return (STRINGS[wordLanguage(language)] || STRINGS.en)[WORDS.indexOf(key)]; }

const isRtl = (language) => /^(ar|he|iw|fa|ur)\b/.test(language);

/** In English, or in the language itself with `own`; 'short' is English (UK). */
function languageName(code, own = false, style = 'long') {
  try {
    const name = new Intl.DisplayNames([own ? code : 'en'], { type: 'language', languageDisplay: 'standard', style }).of(code);
    return name && name !== code ? name : code;
  } catch { return code; }
}
