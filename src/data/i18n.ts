export type LangCode = "en" | "es" | "fr" | "de" | "hi" | "ja";

export const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "es", label: "ES" },
  { code: "fr", label: "FR" },
  { code: "de", label: "DE" },
  { code: "hi", label: "HI" },
  { code: "ja", label: "JA" },
];

export const UI_STRINGS: Record<
  LangCode,
  {
    heroTitleA: string;
    heroTitleB: string;
    heroSubtitle: string;
    exploreTools: string;
    privacyArch: string;
    smartDrop: string;
    chooseFile: string;
    home: string;
    recent: string;
    favorites: string;
    settings: string;
    quickLaunch: string;
    popularTools: string;
  }
> = {
  en: {
    heroTitleA: "Private browser tools,",
    heroTitleB: "built for speed.",
    heroSubtitle:
      "Process images, PDFs, JSON, code, archives, and media directly on your device using native Web APIs. Fast, offline-ready, and zero server uploads.",
    exploreTools: "Explore",
    privacyArch: "Privacy Architecture",
    smartDrop: "Smart File Dropzone",
    chooseFile: "Choose file",
    home: "Home",
    recent: "Recent",
    favorites: "Favorites",
    settings: "Settings",
    quickLaunch: "QUICK LAUNCH",
    popularTools: "Popular Tools",
  },
  es: {
    heroTitleA: "Herramientas privadas,",
    heroTitleB: "rápidas en tu navegador.",
    heroSubtitle:
      "Procesa imágenes, PDF, JSON, código y archivos directamente en tu dispositivo. Sin subidas al servidor y listo sin conexión.",
    exploreTools: "Explorar",
    privacyArch: "Privacidad",
    smartDrop: "Zona Inteligente",
    chooseFile: "Elegir archivo",
    home: "Inicio",
    recent: "Recientes",
    favorites: "Favoritos",
    settings: "Ajustes",
    quickLaunch: "ACCESO RÁPIDO",
    popularTools: "Más Populares",
  },
  fr: {
    heroTitleA: "Outils privés,",
    heroTitleB: "rapides dans le navigateur.",
    heroSubtitle:
      "Traitez images, PDF, JSON, code et archives localement sur votre appareil. Zéro envoi serveur, prêt hors ligne.",
    exploreTools: "Explorer",
    privacyArch: "Confidentialité",
    smartDrop: "Dépôt Intelligent",
    chooseFile: "Choisir un fichier",
    home: "Accueil",
    recent: "Récents",
    favorites: "Favoris",
    settings: "Paramètres",
    quickLaunch: "ACCÈS RAPIDE",
    popularTools: "Outils Populaires",
  },
  de: {
    heroTitleA: "Private Browser-Tools,",
    heroTitleB: "gebaut für Tempo.",
    heroSubtitle:
      "Verarbeite Bilder, PDFs, JSON, Code und Dateien direkt auf deinem Gerät. Keine Uploads, offline bereit.",
    exploreTools: "Entdecken",
    privacyArch: "Datenschutz",
    smartDrop: "Smarte Ablage",
    chooseFile: "Datei wählen",
    home: "Start",
    recent: "Zuletzt",
    favorites: "Favoriten",
    settings: "Einstellungen",
    quickLaunch: "SCHNELLSTART",
    popularTools: "Beliebte Tools",
  },
  hi: {
    heroTitleA: "प्राइवेट ब्राउज़र टूल्स,",
    heroTitleB: "तेज़ और सुरक्षित।",
    heroSubtitle:
      "इमेज, PDF, JSON, कोड और फाइलें सीधे अपने डिवाइस पर प्रोसेस करें। कोई सर्वर अपलोड नहीं, ऑफ़लाइन तैयार।",
    exploreTools: "सभी टूल्स",
    privacyArch: "प्राइवेसी",
    smartDrop: "स्मार्ट ड्रॉपज़ोन",
    chooseFile: "फ़ाइल चुनें",
    home: "होम",
    recent: "हाल ही में",
    favorites: "पसंदीदा",
    settings: "सेटिंग्स",
    quickLaunch: "क्विक लॉन्च",
    popularTools: "लोकप्रिय टूल्स",
  },
  ja: {
    heroTitleA: "プライベートツールを、",
    heroTitleB: "ブラウザで高速に。",
    heroSubtitle:
      "画像、PDF、JSON、コード、アーカイブをデバイス上で直接処理。サーバーアップロードなし・オフライン対応。",
    exploreTools: "ツールを見る",
    privacyArch: "プライバシー",
    smartDrop: "スマートドロップ",
    chooseFile: "ファイルを選択",
    home: "ホーム",
    recent: "最近",
    favorites: "お気に入り",
    settings: "設定",
    quickLaunch: "クイック起動",
    popularTools: "人気のツール",
  },
};
