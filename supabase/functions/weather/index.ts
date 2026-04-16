import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

// Map app language codes to OpenWeatherMap lang codes
const OWM_LANG_MAP: Record<string, string> = {
  en: "en", hi: "hi", te: "te", ta: "ta", kn: "kn",
  mr: "mr", bn: "bn", gu: "gu", pa: "pa", ml: "ml", or: "or",
};

// Localized alert messages
const ALERTS_I18N: Record<string, Record<string, string>> = {
  heatwave: {
    en: "🔥 Heatwave Alert — Extreme heat risk, crops under severe stress. Increase irrigation immediately.",
    hi: "🔥 लू चेतावनी — अत्यधिक गर्मी का खतरा, फसलें गंभीर तनाव में। तुरंत सिंचाई बढ़ाएं।",
    te: "🔥 వేడి తరంగ హెచ్చరిక — తీవ్ర వేడి ప్రమాదం, పంటలు తీవ్ర ఒత్తిడిలో ఉన్నాయి. వెంటనే నీటిపారుదల పెంచండి.",
    ta: "🔥 வெப்ப அலை எச்சரிக்கை — கடுமையான வெப்ப ஆபத்து, பயிர்கள் கடுமையான அழுத்தத்தில். உடனடியாக நீர்ப்பாசனம் அதிகரிக்கவும்.",
    kn: "🔥 ಶಾಖದ ಅಲೆ ಎಚ್ಚರಿಕೆ — ತೀವ್ರ ಶಾಖ ಅಪಾಯ, ಬೆಳೆಗಳು ತೀವ್ರ ಒತ್ತಡದಲ್ಲಿ. ತಕ್ಷಣ ನೀರಾವರಿ ಹೆಚ್ಚಿಸಿ.",
    mr: "🔥 उष्णतेची लाट — अत्यंत उष्णतेचा धोका, पिके तीव्र ताणात. तात्काळ सिंचन वाढवा.",
    bn: "🔥 তাপপ্রবাহ সতর্কতা — চরম তাপ ঝুঁকি, ফসল গুরুতর চাপে। অবিলম্বে সেচ বাড়ান।",
    gu: "🔥 હીટવેવ ચેતવણી — ભારે ગરમીનો ખતરો, પાક ગંભીર તણાવમાં. તરત જ સિંચાઈ વધારો.",
    pa: "🔥 ਹੀਟਵੇਵ ਚੇਤਾਵਨੀ — ਬਹੁਤ ਗਰਮੀ ਦਾ ਖ਼ਤਰਾ, ਫ਼ਸਲਾਂ ਗੰਭੀਰ ਤਣਾਅ ਵਿੱਚ। ਤੁਰੰਤ ਸਿੰਚਾਈ ਵਧਾਓ।",
    ml: "🔥 ഹീറ്റ്‌വേവ് മുന്നറിയിപ്പ് — കടുത്ത ചൂട് അപകടം, വിളകൾ കടുത്ത സമ്മർദ്ദത്തിൽ. ഉടൻ ജലസേചനം വർധിപ്പിക്കുക.",
    or: "🔥 ଉତ୍ତାପ ତରଙ୍ଗ ସତର୍କତା — ଅତ୍ୟଧିକ ଗରମ ବିପଦ, ଫସଲ ଗମ୍ଭୀର ଚାପରେ। ତୁରନ୍ତ ଜଳସେଚନ ବଢ଼ାନ୍ତୁ।",
  },
  highTemp: {
    en: "🌡️ High Temperature — Consider increasing irrigation frequency to prevent wilting.",
    hi: "🌡️ उच्च तापमान — मुरझाने से रोकने के लिए सिंचाई की आवृत्ति बढ़ाने पर विचार करें।",
    te: "🌡️ అధిక ఉష్ణోగ్రత — వాడిపోవడం నివారించడానికి నీటిపారుదల తరచుదనం పెంచడం పరిగణించండి.",
    ta: "🌡️ அதிக வெப்பநிலை — வாடுவதைத் தடுக்க நீர்ப்பாசன அதிர்வெண்ணை அதிகரிக்க பரிசீலிக்கவும்.",
    kn: "🌡️ ಹೆಚ್ಚಿನ ತಾಪಮಾನ — ಬಾಡುವಿಕೆ ತಡೆಯಲು ನೀರಾವರಿ ಆವರ್ತನ ಹೆಚ್ಚಿಸಲು ಪರಿಗಣಿಸಿ.",
    mr: "🌡️ उच्च तापमान — कोमेजणे टाळण्यासाठी सिंचन वारंवारता वाढवण्याचा विचार करा.",
    bn: "🌡️ উচ্চ তাপমাত্রা — ঝিমিয়ে যাওয়া রোধে সেচের ফ্রিকোয়েন্সি বাড়ানোর কথা বিবেচনা করুন।",
    gu: "🌡️ ઊંચું તાપમાન — સુકાવું ટાળવા સિંચાઈની આવર્તન વધારવાનું વિચારો.",
    pa: "🌡️ ਉੱਚ ਤਾਪਮਾਨ — ਮੁਰਝਾਉਣ ਤੋਂ ਬਚਾਅ ਲਈ ਸਿੰਚਾਈ ਵਧਾਉਣ ਬਾਰੇ ਵਿਚਾਰ ਕਰੋ।",
    ml: "🌡️ ഉയർന്ന താപനില — വാട്ടം തടയാൻ ജലസേചന ആവൃത്തി വർധിപ്പിക്കുക.",
    or: "🌡️ ଅଧିକ ତାପମାତ୍ରା — ଶୁଖିବା ରୋକିବାକୁ ଜଳସେଚନ ବାରମ୍ବାରତା ବଢ଼ାନ୍ତୁ।",
  },
  frost: {
    en: "❄️ Frost Risk — Protect sensitive crops with covers or mulching.",
    hi: "❄️ पाला खतरा — कवर या मल्चिंग से संवेदनशील फसलों की रक्षा करें।",
    te: "❄️ మంచు ప్రమాదం — కవర్లు లేదా మల్చింగ్‌తో సున్నితమైన పంటలను రక్షించండి.",
    ta: "❄️ பனி ஆபத்து — மூடிகள் அல்லது மல்ச்சிங் மூலம் உணர்வான பயிர்களைப் பாதுகாக்கவும்.",
    kn: "❄️ ಹಿಮ ಅಪಾಯ — ಮುಚ್ಚುಗೆ ಅಥವಾ ಮಲ್ಚಿಂಗ್‌ನಿಂದ ಸೂಕ್ಷ್ಮ ಬೆಳೆಗಳನ್ನು ರಕ್ಷಿಸಿ.",
    mr: "❄️ दंव धोका — आच्छादन किंवा मल्चिंगने संवेदनशील पिकांचे रक्षण करा.",
    bn: "❄️ তুষারপাত ঝুঁকি — আবরণ বা মালচিং দিয়ে সংবেদনশীল ফসল রক্ষা করুন।",
    gu: "❄️ હિમ જોખમ — આવરણ અથવા મલ્ચિંગથી સંવેદનશીલ પાકનું રક્ષણ કરો.",
    pa: "❄️ ਠੰਡ ਖ਼ਤਰਾ — ਕਵਰ ਜਾਂ ਮਲਚਿੰਗ ਨਾਲ ਸੰਵੇਦਨਸ਼ੀਲ ਫ਼ਸਲਾਂ ਦੀ ਰੱਖਿਆ ਕਰੋ।",
    ml: "❄️ ഹിമ അപകടം — ആവരണങ്ങളോ മൾച്ചിങ്ങോ ഉപയോഗിച്ച് ദുർബല വിളകളെ സംരക്ഷിക്കുക.",
    or: "❄️ ତୁଷାରପାତ ବିପଦ — ଆବରଣ କିମ୍ବା ମଲ୍ଚିଂ ସହିତ ସମ୍ବେଦନଶୀଳ ଫସଲ ସୁରକ୍ଷିତ କରନ୍ତୁ।",
  },
  heavyRain: {
    en: "🌧️ Heavy Rain Warning — Waterlogging risk, ensure proper field drainage.",
    hi: "🌧️ भारी बारिश चेतावनी — जलभराव का खतरा, उचित खेत जल निकासी सुनिश्चित करें।",
    te: "🌧️ భారీ వర్షం హెచ్చరిక — నీరు నిలిచే ప్రమాదం, సరైన పొలం నీటి నిర్వహణ చేయండి.",
    ta: "🌧️ கனமழை எச்சரிக்கை — நீர்த்தேக்க ஆபத்து, சரியான வடிகால் உறுதி செய்யவும்.",
    kn: "🌧️ ಭಾರೀ ಮಳೆ ಎಚ್ಚರಿಕೆ — ನೀರು ನಿಲ್ಲುವ ಅಪಾಯ, ಸರಿಯಾದ ಬಸಿ ವ್ಯವಸ್ಥೆ ಖಚಿತಪಡಿಸಿ.",
    mr: "🌧️ जोरदार पाऊस इशारा — पाणी साचण्याचा धोका, योग्य निचरा सुनिश्चित करा.",
    bn: "🌧️ ভারী বৃষ্টি সতর্কতা — জলাবদ্ধতার ঝুঁকি, সঠিক নিষ্কাশন নিশ্চিত করুন।",
    gu: "🌧️ ભારે વરસાદ ચેતવણી — પાણી ભરાવાનો ખતરો, યોગ્ય ડ્રેનેજ સુનિશ્ચિત કરો.",
    pa: "🌧️ ਭਾਰੀ ਮੀਂਹ ਚੇਤਾਵਨੀ — ਪਾਣੀ ਭਰਨ ਦਾ ਖ਼ਤਰਾ, ਸਹੀ ਡ੍ਰੇਨੇਜ ਯਕੀਨੀ ਬਣਾਓ।",
    ml: "🌧️ കനത്ത മഴ മുന്നറിയിപ്പ് — വെള്ളക്കെട്ട് അപകടം, ശരിയായ ഡ്രെയിനേജ് ഉറപ്പാക്കുക.",
    or: "🌧️ ପ୍ରବଳ ବର୍ଷା ସତର୍କତା — ଜଳାଶୟ ବିପଦ, ଉଚିତ ନିଷ୍କାସନ ସୁନିଶ୍ଚିତ କରନ୍ତୁ।",
  },
  moderateRain: {
    en: "🌦️ Moderate Rain Expected — Adjust irrigation schedules accordingly.",
    hi: "🌦️ मध्यम बारिश अपेक्षित — तदनुसार सिंचाई अनुसूची समायोजित करें।",
    te: "🌦️ మోస్తరు వర్షం అంచనా — నీటిపారుదల షెడ్యూల్ సర్దుబాటు చేయండి.",
    ta: "🌦️ மிதமான மழை எதிர்பார்க்கப்படுகிறது — நீர்ப்பாசன அட்டவணையை சரிசெய்யவும்.",
    kn: "🌦️ ಮಧ್ಯಮ ಮಳೆ ನಿರೀಕ್ಷಿತ — ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ ಸರಿಹೊಂದಿಸಿ.",
    mr: "🌦️ मध्यम पाऊस अपेक्षित — सिंचन वेळापत्रक समायोजित करा.",
    bn: "🌦️ মাঝারি বৃষ্টি প্রত্যাশিত — সেচ সময়সূচী সামঞ্জস্য করুন।",
    gu: "🌦️ મધ્યમ વરસાદ અપેક્ષિત — સિંચાઈ શેડ્યૂલ ગોઠવો.",
    pa: "🌦️ ਦਰਮਿਆਨੀ ਬਾਰਿਸ਼ ਦੀ ਸੰਭਾਵਨਾ — ਸਿੰਚਾਈ ਸਮਾਂ-ਸੂਚੀ ਅਨੁਸਾਰ ਬਦਲੋ।",
    ml: "🌦️ മിതമായ മഴ പ്രതീക്ഷിക്കുന്നു — ജലസേചന ഷെഡ്യൂൾ ക്രമീകരിക്കുക.",
    or: "🌦️ ମଧ୍ୟମ ବର୍ଷା ଆଶା — ଜଳସେଚନ ସୂଚୀ ସଜାଡ଼ନ୍ତୁ।",
  },
  drought: {
    en: "🏜️ Drought Risk — Low humidity with minimal rain expected. Conserve water.",
    hi: "🏜️ सूखे का खतरा — न्यूनतम बारिश के साथ कम नमी। पानी बचाएं।",
    te: "🏜️ కరువు ప్రమాదం — తక్కువ తేమ మరియు కనిష్ట వర్షం. నీటిని ఆదా చేయండి.",
    ta: "🏜️ வறட்சி ஆபத்து — குறைந்த ஈரப்பதம், குறைந்த மழை. நீரை சேமிக்கவும்.",
    kn: "🏜️ ಬರ ಅಪಾಯ — ಕಡಿಮೆ ತೇವಾಂಶ ಮತ್ತು ಕನಿಷ್ಠ ಮಳೆ. ನೀರು ಉಳಿಸಿ.",
    mr: "🏜️ दुष्काळ धोका — कमी आर्द्रता आणि किमान पाऊस. पाणी वाचवा.",
    bn: "🏜️ খরা ঝুঁকি — কম আর্দ্রতা ও সামান্য বৃষ্টি। পানি সংরক্ষণ করুন।",
    gu: "🏜️ દુકાળ જોખમ — ઓછી ભેજ અને ન્યૂનતમ વરસાદ. પાણી બચાવો.",
    pa: "🏜️ ਸੋਕੇ ਦਾ ਖ਼ਤਰਾ — ਘੱਟ ਨਮੀ ਅਤੇ ਘੱਟ ਬਾਰਿਸ਼। ਪਾਣੀ ਬਚਾਓ।",
    ml: "🏜️ വരൾച്ച അപകടം — കുറഞ്ഞ ഈർപ്പവും കുറഞ്ഞ മഴയും. വെള്ളം ലാഭിക്കുക.",
    or: "🏜️ ଖରା ବିପଦ — କମ ଆର୍ଦ୍ରତା ଓ ସାମାନ୍ୟ ବର୍ଷା। ଜଳ ସଂରକ୍ଷଣ କରନ୍ତୁ।",
  },
  storm: {
    en: "🌪️ Storm Alert — Dangerous winds expected. Secure equipment and protect crops.",
    hi: "🌪️ तूफान चेतावनी — खतरनाक हवाएं अपेक्षित। उपकरण सुरक्षित करें और फसलों की रक्षा करें।",
    te: "🌪️ తుఫాను హెచ్చరిక — ప్రమాదకర గాలులు. పరికరాలను భద్రపరచండి మరియు పంటలను రక్షించండి.",
    ta: "🌪️ புயல் எச்சரிக்கை — ஆபத்தான காற்று எதிர்பார்க்கப்படுகிறது. உபகரணங்களைப் பாதுகாக்கவும்.",
    kn: "🌪️ ಬಿರುಗಾಳಿ ಎಚ್ಚರಿಕೆ — ಅಪಾಯಕಾರಿ ಗಾಳಿ ನಿರೀಕ್ಷಿತ. ಸಲಕರಣೆ ಭದ್ರಪಡಿಸಿ.",
    mr: "🌪️ वादळ इशारा — धोकादायक वारे अपेक्षित. उपकरणे सुरक्षित करा आणि पिकांचे रक्षण करा.",
    bn: "🌪️ ঝড় সতর্কতা — বিপজ্জনক বাতাস প্রত্যাশিত। সরঞ্জাম সুরক্ষিত করুন ও ফসল রক্ষা করুন।",
    gu: "🌪️ તોફાન ચેતવણી — ખતરનાક પવન અપેક્ષિત. સાધનો સુરક્ષિત કરો અને પાકનું રક્ષણ કરો.",
    pa: "🌪️ ਤੂਫ਼ਾਨ ਚੇਤਾਵਨੀ — ਖ਼ਤਰਨਾਕ ਹਵਾਵਾਂ। ਸਾਜ਼ੋ-ਸਮਾਨ ਸੁਰੱਖਿਅਤ ਕਰੋ ਅਤੇ ਫ਼ਸਲਾਂ ਦੀ ਰੱਖਿਆ ਕਰੋ।",
    ml: "🌪️ കൊടുങ്കാറ്റ് മുന്നറിയിപ്പ് — അപകടകരമായ കാറ്റ്. ഉപകരണങ്ങൾ സുരക്ഷിതമാക്കി വിളകൾ സംരക്ഷിക്കുക.",
    or: "🌪️ ଝଡ଼ ସତର୍କତା — ବିପଜ୍ଜନକ ପବନ ଆଶା। ଯନ୍ତ୍ରପାତି ସୁରକ୍ଷିତ କରନ୍ତୁ ଓ ଫସଲ ରକ୍ଷା କରନ୍ତୁ।",
  },
  strongWind: {
    en: "💨 Strong Wind Advisory — Monitor fields and secure lightweight structures.",
    hi: "💨 तेज़ हवा सलाह — खेतों की निगरानी करें और हल्की संरचनाओं को सुरक्षित करें।",
    te: "💨 బలమైన గాలి సలహా — పొలాలు పర్యవేక్షించండి మరియు తేలికపాటి నిర్మాణాలు భద్రపరచండి.",
    ta: "💨 வலுவான காற்று ஆலோசனை — வயல்களைக் கண்காணிக்கவும், இலகுவான கட்டமைப்புகளைப் பாதுகாக்கவும்.",
    kn: "💨 ಬಲವಾದ ಗಾಳಿ ಸಲಹೆ — ಹೊಲಗಳನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ ಮತ್ತು ಹಗುರ ರಚನೆಗಳನ್ನು ಭದ್ರಪಡಿಸಿ.",
    mr: "💨 जोरदार वारा सल्ला — शेतांवर लक्ष ठेवा आणि हलक्या संरचना सुरक्षित करा.",
    bn: "💨 তীব্র বাতাস পরামর্শ — মাঠ পর্যবেক্ষণ করুন এবং হালকা কাঠামো সুরক্ষিত করুন।",
    gu: "💨 તીવ્ર પવન સલાહ — ખેતરોનું નિરીક્ષણ કરો અને હલકા બાંધકામ સુરક્ષિત કરો.",
    pa: "💨 ਤੇਜ਼ ਹਵਾ ਸਲਾਹ — ਖੇਤਾਂ ਦੀ ਨਿਗਰਾਨੀ ਕਰੋ ਅਤੇ ਹਲਕੇ ਢਾਂਚੇ ਸੁਰੱਖਿਅਤ ਕਰੋ।",
    ml: "💨 ശക്തമായ കാറ്റ് ഉപദേശം — വയലുകൾ നിരീക്ഷിക്കുക, ഭാരം കുറഞ്ഞ ഘടനകൾ ഉറപ്പിക്കുക.",
    or: "💨 ପ୍ରବଳ ପବନ ପରାମର୍ଶ — ଜମି ନିରୀକ୍ଷଣ କରନ୍ତୁ ଓ ହାଲୁକା ଗଠନ ସୁରକ୍ଷିତ କରନ୍ତୁ।",
  },
};

function getAlert(key: string, lang: string): string {
  return ALERTS_I18N[key]?.[lang] || ALERTS_I18N[key]?.en || "";
}

type WeatherResponse = {
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    condition: string;
    description: string;
    icon?: string;
    uv?: number;
  };
  forecast: Array<{
    day: string;
    high: number;
    low: number;
    rain: number;
    condition: string;
    description: string;
  }>;
  alerts: Array<{
    type: string;
    severity: "low" | "medium" | "high";
    message: string;
  }>;
  source?: "live" | "fallback";
  warning?: string;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;

    if (!checkRateLimit(userId)) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait a minute." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const latitude = Number(body?.latitude);
    const longitude = Number(body?.longitude);
    const lang = body?.language || "en";

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return json({ error: "Latitude and longitude required" }, 400);
    }

    const API_KEY = Deno.env.get("OPENWEATHERMAP_API_KEY");
    if (!API_KEY) {
      return json(
        buildFallbackWeather("Weather API key is missing. Showing fallback weather data.", lang),
      );
    }

    const owmLang = OWM_LANG_MAP[lang] || "en";

    const currentRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&lang=${owmLang}&appid=${API_KEY}`,
    );

    if (!currentRes.ok) {
      const errText = await currentRes.text();
      console.error("OpenWeatherMap current error:", currentRes.status, errText);
      return json(
        buildFallbackWeather("Weather service unavailable. Showing fallback weather data.", lang),
      );
    }

    const currentData = await currentRes.json();

    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&lang=${owmLang}&appid=${API_KEY}`,
    );

    if (!forecastRes.ok) {
      const errText = await forecastRes.text();
      console.error("OpenWeatherMap forecast error:", forecastRes.status, errText);
      return json(
        buildFallbackWeather("Forecast unavailable. Showing fallback weather data.", lang),
      );
    }

    const forecastData = await forecastRes.json();

    const current = {
      temp: Math.round(currentData.main.temp),
      feelsLike: Math.round(currentData.main.feels_like),
      humidity: currentData.main.humidity,
      windSpeed: Math.round(currentData.wind.speed * 3.6),
      condition: currentData.weather[0].main,
      description: currentData.weather[0].description,
      icon: currentData.weather[0].icon,
      uv: 0,
    };

    const dailyMap = new Map<string, any[]>();
    for (const item of forecastData.list) {
      const date = new Date(item.dt * 1000).toDateString();
      if (!dailyMap.has(date)) dailyMap.set(date, []);
      dailyMap.get(date)!.push(item);
    }

    const forecast: WeatherResponse["forecast"] = [];
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let count = 0;

    for (const [date, items] of dailyMap) {
      if (count >= 5) break;
      const temps = items.map((i) => i.main.temp);
      const rainProbs = items.map((i) => (i.pop || 0) * 100);
      const mainWeather = items[Math.floor(items.length / 2)].weather[0];

      forecast.push({
        day: days[new Date(date).getDay()],
        high: Math.round(Math.max(...temps)),
        low: Math.round(Math.min(...temps)),
        rain: Math.round(Math.max(...rainProbs)),
        condition: getWeatherEmoji(mainWeather.main),
        description: mainWeather.description,
      });
      count++;
    }

    const alerts: WeatherResponse["alerts"] = [];

    if (current.temp > 40) {
      alerts.push({ type: "heat", severity: "high", message: getAlert("heatwave", lang) });
    } else if (current.temp > 35) {
      alerts.push({ type: "heat", severity: "medium", message: getAlert("highTemp", lang) });
    }

    if (current.temp < 5) {
      alerts.push({ type: "frost", severity: "high", message: getAlert("frost", lang) });
    }

    const maxRain = Math.max(...forecast.map((f) => f.rain), 0);
    if (maxRain > 80) {
      alerts.push({ type: "rain", severity: "high", message: getAlert("heavyRain", lang) });
    } else if (maxRain > 50) {
      alerts.push({ type: "rain", severity: "medium", message: getAlert("moderateRain", lang) });
    }

    if (current.humidity < 30 && maxRain < 20) {
      alerts.push({ type: "drought", severity: "medium", message: getAlert("drought", lang) });
    }

    if (current.windSpeed > 60) {
      alerts.push({ type: "wind", severity: "high", message: getAlert("storm", lang) });
    } else if (current.windSpeed > 50) {
      alerts.push({ type: "wind", severity: "medium", message: getAlert("strongWind", lang) });
    }

    return json({ current, forecast, alerts, source: "live" });
  } catch (e) {
    console.error("weather error:", e);
    return json(buildFallbackWeather("Unexpected error. Showing fallback weather data.", "en"));
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function buildFallbackWeather(warning: string, lang = "en"): WeatherResponse {
  return {
    source: "fallback",
    warning,
    current: {
      temp: 32,
      feelsLike: 34,
      humidity: 45,
      windSpeed: 12,
      condition: "Partly Cloudy",
      description: "partly cloudy",
      uv: 0,
    },
    forecast: [
      { day: "Today", high: 35, low: 22, rain: 10, condition: "⛅", description: "partly cloudy" },
      { day: "Tomorrow", high: 33, low: 21, rain: 15, condition: "⛅", description: "light clouds" },
      { day: "Day 3", high: 30, low: 20, rain: 55, condition: "🌧️", description: "rain likely" },
      { day: "Day 4", high: 29, low: 19, rain: 70, condition: "🌧️", description: "moderate rain" },
      { day: "Day 5", high: 31, low: 20, rain: 20, condition: "⛅", description: "partly cloudy" },
    ],
    alerts: [
      { type: "rain", severity: "medium", message: getAlert("moderateRain", lang) },
    ],
  };
}

function getWeatherEmoji(condition: string): string {
  const map: Record<string, string> = {
    Clear: "☀️",
    Clouds: "☁️",
    Rain: "🌧️",
    Drizzle: "🌦️",
    Thunderstorm: "⛈️",
    Snow: "❄️",
    Mist: "🌫️",
    Fog: "🌫️",
    Haze: "🌫️",
  };
  return map[condition] || "🌤️";
}
