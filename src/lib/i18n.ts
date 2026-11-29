import type { LanguageCode } from '../types.ts';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', dir: 'ltr' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', dir: 'ltr' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', dir: 'ltr' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', dir: 'ltr' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', dir: 'ltr' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', dir: 'ltr' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', dir: 'ltr' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', dir: 'ltr' },
  { code: 'or', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', dir: 'ltr' },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া', dir: 'ltr' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl' },
];

export interface TranslationStrings {
  navHome: string;
  navDiscover: string;
  navSaved: string;
  navProfile: string;
  navAdmin: string;
  signIn: string;
  signOut: string;
  openDashboard: string;
  createProfile: string;
  browseExams: string;
  heroTitle: string;
  heroSubtitle: string;
  eligibleHeading: string;
  notEligibleHeading: string;
  viewExaminations: string;
  hideExaminations: string;
  searchPlaceholder: string;
  allRegions: string;
  allIndia: string;
  myStateShortcut: string;
  includeCentralExams: string;
  statusEligible: string;
  statusPotentiallyEligible: string;
  statusNotEligible: string;
  viewDetails: string;
  applicationGuide: string;
  saveExam: string;
  savedExam: string;
  officialPortal: string;
  aiAssistantTitle: string;
  aiWelcome: string;
  aiPlaceholder: string;
  newConversation: string;
}

const EN: TranslationStrings = {
  navHome: 'Home',
  navDiscover: 'Examinations',
  navSaved: 'Saved',
  navProfile: 'Profile',
  navAdmin: 'Catalog Admin',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  openDashboard: 'Open Dashboard',
  createProfile: 'Create Free Profile',
  browseExams: 'Explore Examinations',
  heroTitle: 'Find every Indian government exam you qualify for, with clear steps to apply.',
  heroSubtitle:
    'Match your education, age, category, and state against verified Central, State, and Union Territory recruitment portals across all 28 states and 8 UTs.',
  eligibleHeading: 'Examinations You Can Apply For',
  notEligibleHeading: 'Not Eligible Yet',
  viewExaminations: 'View examinations',
  hideExaminations: 'Hide examinations',
  searchPlaceholder: 'Search by exam name, authority (UPSC, SSC, TNPSC, IBPS), or state...',
  allRegions: 'All Regions (37)',
  allIndia: 'All India (Central)',
  myStateShortcut: 'My State / UT',
  includeCentralExams: 'Also include All India central exams',
  statusEligible: 'Likely Eligible',
  statusPotentiallyEligible: 'Check Conditions',
  statusNotEligible: 'Not Eligible Yet',
  viewDetails: 'View Details',
  applicationGuide: 'Application Guide',
  saveExam: 'Save',
  savedExam: 'Saved',
  officialPortal: 'Official Website',
  aiAssistantTitle: 'GovPath AI Companion',
  aiWelcome:
    'Namaste! Ask me about Indian government examinations, eligibility criteria, age relaxations, document checklists, or state PSC recruitment in your preferred language.',
  aiPlaceholder: 'Ask about SSC CGL, UPSC, state PSCs, eligibility, or documents...',
  newConversation: 'New Chat',
};

const TRANSLATIONS: Partial<Record<LanguageCode, Partial<TranslationStrings>>> = {
  hi: {
    navHome: 'होम',
    navDiscover: 'परीक्षाएँ',
    navSaved: 'सहेजी गईं',
    navProfile: 'प्रोफ़ाइल',
    signIn: 'साइन इन',
    signOut: 'साइन आउट',
    openDashboard: 'डैशबोर्ड खोलें',
    createProfile: 'निःशुल्क प्रोफ़ाइल बनाएँ',
    browseExams: 'परीक्षाएँ देखें',
    heroTitle: 'भारत की हर सरकारी परीक्षा खोजें जिसके लिए आप पात्र हैं, स्पष्ट आवेदन मार्गदर्शन के साथ।',
    heroSubtitle:
      'सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों की सत्यापित केंद्रीय और राज्य स्तरीय भर्ती परीक्षाओं से अपनी योग्यता, आयु और श्रेणी का मिलान करें।',
    eligibleHeading: 'वे परीक्षाएँ जिनके लिए आप आवेदन कर सकते हैं',
    notEligibleHeading: 'अभी पात्र नहीं हैं',
    viewExaminations: 'परीक्षाएँ देखें',
    hideExaminations: 'परीक्षाएँ छिपाएँ',
    searchPlaceholder: 'परीक्षा, आयोग (UPSC, SSC, UPPSC, IBPS) या राज्य खोजें...',
    allRegions: 'सभी क्षेत्र (37)',
    allIndia: 'अखिल भारतीय (केंद्रीय)',
    myStateShortcut: 'मेरा राज्य / केंद्र शासित प्रदेश',
    includeCentralExams: 'अखिल भारतीय केंद्रीय परीक्षाएँ भी शामिल करें',
    statusEligible: 'संभावित रूप से पात्र',
    statusPotentiallyEligible: 'शर्तें जांचें',
    statusNotEligible: 'अभी पात्र नहीं',
    viewDetails: 'विवरण देखें',
    applicationGuide: 'आवेदन मार्गदर्शिका',
    saveExam: 'सहेजें',
    savedExam: 'सहेजा गया',
    officialPortal: 'आधिकारिक वेबसाइट',
    aiAssistantTitle: 'GovPath AI सहायक',
    aiWelcome:
      'नमस्ते! मुझसे भारतीय सरकारी परीक्षाओं, पात्रता मानदंड, आयु छूट, आवश्यक दस्तावेज़ों या राज्य PSC भर्तियों के बारे में हिंदी या अपनी भाषा में पूछें।',
    aiPlaceholder: 'SSC CGL, UPSC, राज्य PSC, पात्रता या दस्तावेज़ों के बारे में पूछें...',
    newConversation: 'नई बातचीत',
  },
  ta: {
    navHome: 'முகப்பு',
    navDiscover: 'தேர்வுகள்',
    navSaved: 'சேமித்தவை',
    navProfile: 'சுயவிவரம்',
    signIn: 'உள்நுழை',
    signOut: 'வெளியேறு',
    openDashboard: 'டாஷ்போர்டு',
    createProfile: 'இலவச கணக்கு உருவாக்கு',
    browseExams: 'தேர்வுகளைப் பார்க்க',
    heroTitle: 'நீங்கள் தகுதியான இந்திய அரசுத் தேர்வுகளைத் தெளிவான விண்ணப்ப வழிகாட்டியுடன் கண்டறியுங்கள்.',
    heroSubtitle:
      'இந்தியாவின் 28 மாநிலங்கள் மற்றும் 8 யூனியன் பிரதேசங்களின் மத்திய மற்றும் மாநில அரசுத் தேர்வுகளை உங்கள் கல்வி, வயது மற்றும் பிரிவுக்கு ஏற்ப பொருத்துங்கள்.',
    eligibleHeading: 'நீங்கள் விண்ணப்பிக்கக்கூடிய தேர்வுகள்',
    notEligibleHeading: 'இன்னும் தகுதியில்லாதவை',
    viewExaminations: 'தேர்வுகளைக் காண்க',
    hideExaminations: 'தேர்வுகளை மறைக்க',
    searchPlaceholder: 'தேர்வு பெயர், ஆணையம் (UPSC, TNPSC, SSC) அல்லது மாநிலம் தேடுங்கள்...',
    allRegions: 'அனைத்து பகுதிகள் (37)',
    allIndia: 'அனைத்திந்திய (மத்திய அரசு)',
    myStateShortcut: 'என் மாநிலம் / யூனியன் பிரதேசம்',
    includeCentralExams: 'மத்திய அரசு தேர்வுகளையும் சேர்க்கவும்',
    statusEligible: 'தகுதியிருக்கலாம்',
    statusPotentiallyEligible: 'நிபந்தனைகளைச் சரிபார்க்கவும்',
    statusNotEligible: 'இன்னும் தகுதியில்லை',
    viewDetails: 'விவரங்கள்',
    applicationGuide: 'விண்ணப்ப வழிகாட்டி',
    saveExam: 'சேமி',
    savedExam: 'சேமிக்கப்பட்டது',
    officialPortal: 'அதிகாரப்பூர்வ தளம்',
    aiAssistantTitle: 'GovPath AI உதவியாளர்',
    aiWelcome:
      'வணக்கம்! இந்திய அரசுத் தேர்வுகள், TNPSC, UPSC, SSC தகுதி வரம்புகள் மற்றும் ஆவணங்கள் குறித்து தமிழில் கேளுங்கள்.',
    aiPlaceholder: 'TNPSC, SSC CGL, UPSC அல்லது ஆவணங்கள் குறித்து கேளுங்கள்...',
    newConversation: 'புதிய உரையாடல்',
  },
  te: {
    navHome: 'హోమ్',
    navDiscover: 'పరీక్షలు',
    navSaved: 'సేవ్ చేసినవి',
    navProfile: 'ప్రొఫైల్',
    signIn: 'సైన్ ఇన్',
    signOut: 'సైన్ అవుట్',
    openDashboard: 'డ్యాష్‌బోర్డ్',
    eligibleHeading: 'మీరు దరఖాస్తు చేసుకోగల పరీక్షలు',
    notEligibleHeading: 'ఇంకా అర్హత లేదు',
    viewExaminations: 'పరీక్షలు చూడండి',
    hideExaminations: 'పరీక్షలు దాచండి',
    searchPlaceholder: 'పరీక్ష పేరు, బోర్డు (UPSC, APPSC, TGPSC, SSC) లేదా రాష్ట్రం వెతకండి...',
    allRegions: 'అన్ని ప్రాంతాలు (37)',
    allIndia: 'ఆల్ ఇండియా (కేంద్రం)',
    statusEligible: 'అర్హత అవకాశం ఉంది',
    statusPotentiallyEligible: 'నిబంధనలు సరిచూడండి',
    statusNotEligible: 'ఇంకా అర్హత లేదు',
    viewDetails: 'వివరాలు',
    applicationGuide: 'దరఖాస్తు గైడ్',
    aiAssistantTitle: 'GovPath AI సహాయకుడు',
    aiWelcome: 'నమస్కారం! భారత ప్రభుత్వ పరీక్షలు, అర్హతలు, APPSC/TGPSC మరియు డాక్యుమెంట్ల గురించి అడగండి.',
    newConversation: 'కొత్త చాట్',
  },
  kn: {
    navHome: 'ಮುಖಪುಟ',
    navDiscover: 'ಪರೀಕ್ಷೆಗಳು',
    navSaved: 'ಉಳಿಸಿದವು',
    navProfile: 'ಪ್ರೊಫೈಲ್',
    signIn: 'ಸೈನ್ ಇನ್',
    eligibleHeading: 'ನೀವು ಅರ್ಜಿ ಸಲ್ಲಿಸಬಹುದಾದ ಪರೀಕ್ಷೆಗಳು',
    notEligibleHeading: 'ಇನ್ನೂ ಅರ್ಹರಲ್ಲ',
    viewExaminations: 'ಪರೀಕ್ಷೆಗಳನ್ನು ನೋಡಿ',
    hideExaminations: 'ಪರೀಕ್ಷೆಗಳನ್ನು ಮರೆಮಾಡಿ',
    aiAssistantTitle: 'GovPath AI ಸಹಾಯಕ',
    aiWelcome: 'ನಮಸ್ಕಾರ! ಭಾರತೀಯ ಸರ್ಕಾರಿ ಪರೀಕ್ಷೆಗಳು, KPSC, UPSC ಮತ್ತು ಅರ್ಹತಾ ನಿಯಮಗಳ ಬಗ್ಗೆ ಕೇಳಿ.',
  },
  ml: {
    navHome: 'ഹോം',
    navDiscover: 'പരീക്ഷകൾ',
    navSaved: 'സേവ് ചെയ്തവ',
    navProfile: 'പ്രൊഫൈൽ',
    signIn: 'സൈൻ ഇൻ',
    eligibleHeading: 'നിങ്ങൾക്ക് അപേക്ഷിക്കാവുന്ന പരീക്ഷകൾ',
    notEligibleHeading: 'ഇതുവരെ യോഗ്യതയില്ല',
    viewExaminations: 'പരീക്ഷകൾ കാണുക',
    hideExaminations: 'പരീക്ഷകൾ മറയ്ക്കുക',
    aiAssistantTitle: 'GovPath AI സഹായി',
    aiWelcome: 'നമസ്കാരം! കേന്ദ്ര-സംസ്ഥാന സർക്കാർ പരീക്ഷകൾ, Kerala PSC, യോഗ്യത എന്നിവയെക്കുറിച്ച് ചോദിക്കാം.',
  },
  bn: {
    navHome: 'হোম',
    navDiscover: 'পরীক্ষা',
    navSaved: 'সংরক্ষিত',
    navProfile: 'প্রোফাইল',
    signIn: 'সাইন ইন',
    eligibleHeading: 'যে পরীক্ষাগুলিতে আপনি আবেদন করতে পারেন',
    notEligibleHeading: 'এখনও যোগ্য নন',
    viewExaminations: 'পরীক্ষা দেখুন',
    hideExaminations: 'পরীক্ষা লুকান',
    aiAssistantTitle: 'GovPath AI সহায়ক',
    aiWelcome: 'নমস্কার! কেন্দ্রীয় ও রাজ্য সরকারি পরীক্ষা, WBPSC, যোগ্যতা ও আবেদন প্রক্রিয়া সম্পর্কে জিজ্ঞাসা করুন।',
  },
  mr: {
    navHome: 'मुख्यपृष्ठ',
    navDiscover: 'परीक्षा',
    navSaved: 'जतन केलेल्या',
    navProfile: 'प्रोफाइल',
    signIn: 'साइन इन',
    eligibleHeading: 'तुम्ही अर्ज करू शकता अशा परीक्षा',
    notEligibleHeading: 'अद्याप पात्र नाही',
    viewExaminations: 'परीक्षा पहा',
    hideExaminations: 'परीक्षा लपवा',
    aiAssistantTitle: 'GovPath AI सहाय्यक',
    aiWelcome: 'नमस्कार! केंद्र व राज्य सरकारी परीक्षा, MPSC, पात्रता आणि अर्जाच्या प्रक्रियेबद्दल विचारा.',
  },
  gu: {
    navHome: 'હોમ',
    navDiscover: 'પરીક્ષાઓ',
    navSaved: 'સાચવેલ',
    navProfile: 'પ્રોફાઇલ',
    signIn: 'સાઇન ઇન',
    eligibleHeading: 'તમે અરજી કરી શકો તેવી પરીક્ષાઓ',
    notEligibleHeading: 'હજી પાત્ર નથી',
    viewExaminations: 'પરીક્ષાઓ જુઓ',
    hideExaminations: 'પરીક્ષાઓ છુપાવો',
    aiAssistantTitle: 'GovPath AI સહાયક',
    aiWelcome: 'નમસ્તે! ભારતની સરકારી પરીક્ષાઓ, GPSC, UPSC અને લાયકાત વિશે પૂછો.',
  },
  pa: {
    navHome: 'ਹੋਮ',
    navDiscover: 'ਪ੍ਰੀਖਿਆਵਾਂ',
    navSaved: 'ਸੰਭਾਲੀਆਂ',
    navProfile: 'ਪ੍ਰੋਫਾਈਲ',
    signIn: 'ਸਾਈਨ ਇਨ',
    eligibleHeading: 'ਪ੍ਰੀਖਿਆਵਾਂ ਜਿਨ੍ਹਾਂ ਲਈ ਤੁਸੀਂ ਅਰਜ਼ੀ ਦੇ ਸਕਦੇ ਹੋ',
    notEligibleHeading: 'ਅਜੇ ਯੋਗ ਨਹੀਂ',
    viewExaminations: 'ਪ੍ਰੀਖਿਆਵਾਂ ਵੇਖੋ',
    hideExaminations: 'ਪ੍ਰੀਖਿਆਵਾਂ ਲੁਕਾਓ',
    aiAssistantTitle: 'GovPath AI ਸਹਾਇਕ',
    aiWelcome: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਸਰਕਾਰੀ ਪ੍ਰੀਖਿਆਵਾਂ, PPSC, SSC ਅਤੇ ਯੋਗਤਾ ਬਾਰੇ ਪੁੱਛੋ।',
  },
  or: {
    navHome: 'ହୋମ୍',
    navDiscover: 'ପରୀକ୍ଷା',
    navSaved: 'ସଂରକ୍ଷିତ',
    navProfile: 'ପ୍ରୋଫାଇଲ୍',
    signIn: 'ସାଇନ୍ ଇନ୍',
    eligibleHeading: 'ଆପଣ ଆବେଦନ କରିପାରିବା ପରୀକ୍ଷା',
    notEligibleHeading: 'ଏପର୍ଯ୍ୟନ୍ତ ଯୋଗ୍ୟ ନୁହଁନ୍ତି',
    viewExaminations: 'ପରୀକ୍ଷା ଦେଖନ୍ତୁ',
    hideExaminations: 'ପରୀକ୍ଷା ଲୁଚାନ୍ତୁ',
    aiAssistantTitle: 'GovPath AI ସହାୟକ',
    aiWelcome: 'ନମସ୍କାର! କେନ୍ଦ୍ର ଓ ରାଜ୍ୟ ସରକାରୀ ପରୀକ୍ଷା, OPSC ଏବଂ ଯୋଗ୍ୟତା ବିଷୟରେ ପଚାରନ୍ତୁ।',
  },
  as: {
    navHome: 'হোম',
    navDiscover: 'পৰীক্ষা',
    navSaved: 'সঞ্চিত',
    navProfile: 'প্ৰ’ফাইল',
    signIn: 'চাইন ইন',
    eligibleHeading: 'আপুনি আবেদন কৰিব পৰা পৰীক্ষাসমূহ',
    notEligibleHeading: 'এতিয়াও যোগ্য নহয়',
    viewExaminations: 'পৰীক্ষাসমূহ চাওক',
    hideExaminations: 'পৰীক্ষাসমূহ লুকুৱাওক',
    aiAssistantTitle: 'GovPath AI সহায়ক',
    aiWelcome: 'নমস্কাৰ! কেন্দ্ৰীয় আৰু ৰাজ্যিক চৰকাৰী পৰীক্ষা, APSC আৰু যোগ্যতাৰ বিষয়ে সোধক।',
  },
  ur: {
    navHome: 'ہوم',
    navDiscover: 'امتحانات',
    navSaved: 'محفوظ شدہ',
    navProfile: 'پروفائل',
    signIn: 'سائن ان',
    signOut: 'سائن آؤٹ',
    eligibleHeading: 'وہ امتحانات جن کے لیے آپ درخواست دے سکتے ہیں',
    notEligibleHeading: 'ابھی اہل نہیں',
    viewExaminations: 'امتحانات دیکھیں',
    hideExaminations: 'امتحانات چھپائیں',
    aiAssistantTitle: 'GovPath AI معاون',
    aiWelcome: 'السلام علیکم! بھارتی سرکاری امتحانات، اہلیت، عمر کی رعایت اور دستاویزات کے بارے میں پوچھیں۔',
    newConversation: 'نئی گفتگو',
  },
};

export function getTranslations(lang: LanguageCode): TranslationStrings {
  return {
    ...EN,
    ...(TRANSLATIONS[lang] ?? {}),
  };
}

export function getLanguageMeta(lang: LanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0];
}
