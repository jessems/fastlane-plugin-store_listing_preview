// Category names as the stores show them (Apple's genre list and play.google.com, December 2026).
// Apple's list has no Arabic. Names that aren't here are shown as typed.
const CATEGORY_LANGUAGES = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'ja', 'ko', 'zh-Hans', 'zh-Hant', 'ar'];
const CATEGORIES = {
  ios: {
    'Books': ['Bücher', 'Livres', 'Libros', 'Libri', 'Livros', 'Boeken', 'ブック', '도서', '图书', '書籍'],
    'Business': ['Wirtschaft', 'Économie et entreprise', 'Economía y empresa', 'Economia', 'Negócios', 'Zakelijk', 'ビジネス', '비즈니스', '商务', '商業'],
    'Developer Tools': ['Entwickler-Tools', 'Outils de développement', 'Para desarrolladores', 'Sviluppatori', 'Para desenvolvedores', 'Ontwikkelaarstools', '開発ツール', '개발자 도구', '软件开发工具', '開發者工具'],
    'Education': ['Bildung', 'Éducation', 'Educación', 'Istruzione', 'Educação', 'Onderwijs', '教育', '교육', '教育', '教育'],
    'Entertainment': ['Unterhaltung', 'Divertissement', 'Entretenimiento', 'Intrattenimento', 'Entreteni\u00admento', 'Amusement', 'エンターテインメント', '엔터테인먼트', '娱乐', '娛樂'],
    'Finance': ['Finanzen', 'Finance', 'Finanzas', 'Finanza', 'Finanças', 'Financiën', 'ファイナンス', '금융', '财务', '財經'],
    'Food & Drink': ['Essen und Trinken', 'Cuisine et boissons', 'Comida y bebida', 'Cibi e bevande', 'Gastronomia e bebidas', 'Eten en drinken', 'フード／ドリンク', '음식 및 음료', '美食佳饮', '美食佳飲'],
    'Games': ['Spiele', 'Jeux', 'Juegos', 'Giochi', 'Jogos', 'Games', 'ゲーム', '게임', '游戏', '遊戲'],
    'Graphics & Design': ['Grafik und Design', 'Graphisme et design', 'Diseño gráfico', 'Grafica e design', 'Artes gráficas e design', 'Grafisch en ontwerp', 'グラフィック／デザイン', '그래픽 및 디자인', '图形与设计', '圖像與設計'],
    'Health & Fitness': ['Gesundheit und Fitness', 'Forme et santé', 'Salud y forma física', 'Salute e benessere', 'Saúde e fitness', 'Gezondheid en fitness', 'ヘルスケア／フィットネス', '건강 및 피트니스', '健康健美', '健康與健身'],
    'Lifestyle': ['Lifestyle', 'Style de vie', 'Estilo de vida', 'Stili e tendenze', 'Estilo de vida', 'Lifestyle', 'ライフスタイル', '라이프스타일', '生活', '生活風格'],
    'Magazines & Newspapers': ['Zeitungen und Zeitschriften', 'Journaux et magazines', 'Revistas y periódicos', 'Riviste e giornali', 'Revistas e jornais', 'Tijdschriften en kranten', '雑誌／新聞', '잡지 및 신문', '报刊杂志', '報章雜誌'],
    'Medical': ['Medizin', 'Médecine', 'Medicina', 'Medicina', 'Medicina', 'Geneeskunde', 'メディカル', '의료', '医疗', '醫藥'],
    'Music': ['Musik', 'Musique', 'Música', 'Musica', 'Música', 'Muziek', 'ミュージック', '음악', '音乐', '音樂'],
    'Navigation': ['Navigation', 'Navigation', 'Navegación', 'Navigazione', 'Navegação', 'Navigatie', 'ナビゲーション', '내비게이션', '导航', '導航'],
    'News': ['Nachrichten', 'Actualités', 'Noticias', 'News', 'Notícias', 'Nieuws', 'ニュース', '뉴스', '新闻', '新聞'],
    'Photo & Video': ['Foto und Video', 'Photo et vidéo', 'Foto y vídeo', 'Foto e video', 'Foto e vídeo', 'Foto en video', '写真／ビデオ', '사진 및 비디오', '摄影与录像', '照片和影片'],
    'Productivity': ['Produktivität', 'Productivité', 'Productividad', 'Produttività', 'Produtividade', 'Productiviteit', '仕事効率化', '생산성', '效率', '生產力工具'],
    'Reference': ['Nachschlagewerke', 'Références', 'Referencia', 'Consultazione', 'Referência', 'Naslagwerken', '辞書／辞典／その他', '참고', '参考资料', '參考'],
    'Shopping': ['Shopping', 'Shopping', 'Compras', 'Shopping', 'Compras', 'Winkelen', 'ショッピング', '쇼핑', '购物', '購物'],
    'Social Networking': ['Soziale Netze', 'Réseaux sociaux', 'Redes sociales', 'Social network', 'Redes sociais', 'Sociaal netwerken', 'ソーシャルネットワーキング', '소셜 네트워킹', '社交', '社交'],
    'Sports': ['Sport', 'Sports', 'Deportes', 'Sport', 'Esportes', 'Sport', 'スポーツ', '스포츠', '体育', '運動'],
    'Travel': ['Reisen', 'Voyages', 'Viajes', 'Viaggi', 'Viagens', 'Reizen', '旅行', '여행', '旅游', '旅遊'],
    'Utilities': ['Dienst\u00adprogramme', 'Utilitaires', 'Utilidades', 'Utility', 'Utilidades', 'Diensten', 'ユーティリティ', '유틸리티', '工具', '工具程式'],
    'Weather': ['Wetter', 'Météo', 'Tiempo', 'Meteorologia', 'Previsão do tempo', 'Het weer', '天気', '날씨', '天气', '天氣'],
  },
  android: {
    'Art & Design': ['Kunst & Design', 'Art et design', 'Arte y diseño', 'Arte e design', 'Arte e design', 'Kunst en design', 'アート＆デザイン', '예술/디자인', '艺术和设计', '藝術與設計', 'فن وتصميم'],
    'Auto & Vehicles': ['Autos & Fahrzeuge', 'Auto et véhicules', 'Automoción', 'Auto e veicoli', 'Veículos', 'Auto\'s en voertuigen', '自動車', '자동차', '车辆和交通', '汽車與車輛', 'سيارات ومركبات'],
    'Beauty': ['Beauty', 'Beauté', 'Belleza', 'Bellezza', 'Beleza', 'Beauty', '美容', '뷰티', '美容时尚', '美妝造型', 'الجمال'],
    'Books & Reference': ['Bücher & Nachschlagewerke', 'Livres et références', 'Libros y obras de consulta', 'Libri e consultazione', 'Livros e referências', 'Boeken en referentie', '書籍＆参考書', '도서/참고자료', '图书与工具书', '圖書與參考資源', 'الكتب والمراجع'],
    'Business': ['Business', 'Professionnel', 'Empresa', 'Affari', 'Negócios', 'Zakelijk', 'ビジネス', '비즈니스', '办公', '商業', 'أعمال'],
    'Comics': ['Comics', 'BD', 'Cómics', 'Fumetti', 'Quadrinhos', 'Comics', 'マンガ', '만화', '漫画', '漫畫', 'كتب مصوّرة'],
    'Communication': ['Kommunikation', 'Communication', 'Comunicación', 'Comunicazione', 'Comunicação', 'Communicatie', '通信', '커뮤니케이션', '通讯', '通訊', 'الاتصال'],
    'Dating': ['Dating', 'Rencontres', 'Citas', 'Incontri', 'Encontros', 'Dating', '出会い', '데이트', '约会交友', '约会交友', 'تعارف'],
    'Education': ['Lernen', 'Enseignement', 'Educación', 'Istruzione', 'Educação', 'Onderwijs', '教育', '교육', '教育', '教育', 'التعليم'],
    'Entertainment': ['Unterhaltung', 'Divertissement', 'Entretenimiento', 'Intrattenimento', 'Entretenimento', 'Entertainment', 'エンタメ', '엔터테인먼트', '娱乐', '娛樂', 'ترفيه'],
    'Events': ['Events', 'Spectacles et billets', 'Eventos', 'Eventi', 'Eventos', 'Evenementen', 'イベント', '이벤트', '活动', '活動', 'الأحداث'],
    'Finance': ['Finanzen', 'Finance', 'Finanzas', 'Finanza', 'Finanças', 'Financiën', 'ファイナンス', '금융', '财务', '財經', 'شؤون مالية'],
    'Food & Drink': ['Essen & Trinken', 'Cuisine et boissons', 'Comer y beber', 'Mangiare e bere', 'Comer e beber', 'Eten en drinken', 'フード＆ドリンク', '식음료', '餐饮美食', '美食佳飲', 'طعام ومشروب'],
    'Games': ['Spiele', 'Jeux', 'Juegos', 'Giochi', 'Jogos', 'Games', 'ゲーム', '게임', '游戏', '遊戲', 'ألعاب'],
    'Health & Fitness': ['Gesundheit & Fitness', 'Santé et remise en forme', 'Salud y bienestar', 'Salute e fitness', 'Saúde e fitness', 'Gezondheid en fitness', '健康＆フィットネス', '건강/운동', '健康与健身', '健康塑身', 'الصحة واللياقة البدنية'],
    'House & Home': ['Haus & Garten', 'Habitat et décoration', 'Casa y hogar', 'Casa e arredamento', 'Casa e decoração', 'Wonen', '住まい＆インテリア', '부동산/홈 인테리어', '家居装修', '房屋與房產', 'المنزل'],
    'Libraries & Demo': ['Software & Demos', 'Divers', 'Bibliotecas y demos', 'Librerie e demo', 'Bibliotecas e demos', 'Bibliotheken en demo', 'ライブラリ＆デモ', '라이브러리/데모', '软件库与演示', '程式庫與試用程式', 'المكتبات والعروض التوضيحية'],
    'Lifestyle': ['Lifestyle', 'Style de vie', 'Estilo de vida', 'Lifestyle', 'Estilo de vida', 'Lifestyle', 'ライフスタイル', '라이프스타일', '生活时尚', '生活品味', 'نمط حياة'],
    'Maps & Navigation': ['Karten & Navigation', 'Cartes et navigation', 'Mapas y navegación', 'Mappe e navigatori', 'Mapas e navegação', 'Navigatie', '地図＆ナビ', '지도/내비게이션', '地图和导航', '地圖與導航', 'الخرائط والتنقل'],
    'Medical': ['Medizin', 'Médecine', 'Medicina', 'Medicina', 'Medicina', 'Medisch', '医療', '의료', '医疗', '醫療', 'طب'],
    'Music & Audio': ['Musik & Audio', 'Musique et audio', 'Música y audio', 'Musica e audio', 'Música e áudio', 'Muziek en audio', '音楽＆オーディオ', '음악/오디오', '音乐与音频', '音樂與音效', 'الموسيقى والصوت'],
    'News & Magazines': ['Nachrichten & Zeitschriften', 'Actualités et magazines', 'Noticias y revistas', 'Notizie e riviste', 'Notícias e revistas', 'Nieuws en tijdschriften', 'ニュース＆雑誌', '뉴스/잡지', '新闻杂志', '新聞與雜誌', 'الأخبار والمجلات'],
    'Parenting': ['Eltern', 'Parents', 'Ser padres', 'Genitori', 'Criação de filhos', 'Ouderschap', '出産＆育児', '출산/육아', '育儿', '懷孕與育兒', 'الأهل والأطفال'],
    'Personalization': ['Personalisierung', 'Personnalisation', 'Personalización', 'Personalizzazione', 'Personalização', 'Personalisatie', 'カスタマイズ', '맞춤 설정', '个性定制', '個人化', 'تخصيص'],
    'Photography': ['Fotografie', 'Photographie', 'Fotografía', 'Fotografia', 'Fotografia', 'Fotografie', '写真', '사진', '摄影', '攝影', 'الصور الفوتوغرافية'],
    'Productivity': ['Effizienz', 'Productivité', 'Productividad', 'Produttività', 'Produtividade', 'Productiviteit', '仕事効率化', '생산성', '效率', '效率提升', 'الإنتاجية'],
    'Shopping': ['Shopping', 'Shopping', 'Compras', 'Shopping', 'Compras', 'Winkelen', 'ショッピング', '쇼핑', '购物', '購物', 'تسوّق'],
    'Social': ['Soziale Netzwerke', 'Réseaux sociaux', 'Social', 'Social', 'Social', 'Sociaal', 'ソーシャルネットワーク', '소셜', '社交', '社交', 'اجتماعي'],
    'Sports': ['Sport', 'Sports', 'Deportes', 'Sport', 'Esportes', 'Sport', 'スポーツ', '스포츠', '体育', '運動', 'ألعاب رياضية'],
    'Tools': ['Tools', 'Outils', 'Herramientas', 'Strumenti', 'Ferramentas', 'Tools', 'ツール', '도구', '工具', '工具', 'الأدوات'],
    'Travel & Local': ['Reisen & Lokales', 'Voyages et infos locales', 'Viajes y guías', 'Viaggi e info locali', 'Viagem e Turismo', 'Reizen en lokaal', '旅行＆地域', '여행 및 지역정보', '外出旅行与本地生活', '旅遊與地方資訊', 'سفر وخدمات محلية'],
    'Video Players & Editors': ['Videoplayer & Editors', 'Lecteurs et éditeurs vidéo', 'Aplicaciones de vídeo', 'Strumenti video', 'Reproduzir e editar vídeos', 'Videospelers en -editors', '動画プレーヤー＆エディタ', '동영상 플레이어/편집기', '视频播放和编辑', '影音播放與編輯', 'أدوات الفيديو'],
    'Weather': ['Wetter', 'Météo', 'Tiempo', 'Meteo', 'Clima', 'Weer', '天気', '날씨', '天气', '天氣', 'الطقس'],
  },
};

/** The category in the listing's language; `name` is the English one. */
function categoryName(store, language, name) {
  if (!name) return null;
  const key = Object.keys(CATEGORIES[store]).find((known) => known.toLowerCase() === name.toLowerCase());
  return (key && CATEGORIES[store][key][CATEGORY_LANGUAGES.indexOf(wordLanguage(language))]) || name;
}
