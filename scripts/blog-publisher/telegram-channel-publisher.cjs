#!/usr/bin/env node
/**
 * telegram-channel-publisher.cjs
 * الناشر اليومي المتعدد الوسائط لقناة تيليجرام الرسمية (@MohamiDigital)
 *
 * الأوضاع (--mode):
 *   --mode=morning    (09:00 ص القاهرة) — صباح المحاكم والرول (241 محكمة ونيابة)
 *   --mode=precedent  (11:30 ص القاهرة) — مبدأ وقواعد قانونية + بطاقة بصرية
 *   --mode=template   (02:30 ع القاهرة) — صيغة اليوم الجاهزة (+2,750 صيغة وعقد)
 *   --mode=article    (05:30 م القاهرة) — أحدث مقال تشريعي من المدونة + صورة
 *   --mode=quiz       (09:00 م السبت/الاثنين/الأربعاء/الجمعة) — سؤال قانوني تفاعلي (Quiz Poll)
 *   --mode=tool       (09:00 م الأحد/الثلاثاء/الخميس) — أداة / حاسبة قانونية مجانية
 *   --auto            (يختار الوضع تلقائياً حسب الساعة واليوم بتوقيت القاهرة UTC+2)
 *   --dry-run         (معاينة بدون إرسال فعلي)
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
try {
  require('dotenv').config({ path: path.join(ROOT, '.env') });
} catch (_) {}

const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TG_PUBLIC_CHANNEL = process.env.TELEGRAM_PUBLIC_CHANNEL_ID || '@MohamiDigital';
const BLOG_DIR = path.join(ROOT, 'public', 'blog');
const LOG_PATH = path.join(__dirname, 'telegram-channel-log.json');
const BASE_URL = 'https://mohamidigital.online';
const CHANNEL_LINK = 'https://t.me/MohamiDigital';

const FOOTER = `\n\n📲 القناة الرسمية: @MohamiDigital\n🌐 المنصة: ${BASE_URL}`;

const MORNING_POOL = [
  {
    title: '🏛️ صباح المحاكم — بوابة رول وباركود جلسات مصر (241 محكمة ونيابة)',
    body: 'قبل النزول للمحكمة أو النيابة، راجع رول الجلسات اليومي وقرارات الدوائر عبر الروابط المباشرة لملفات Google Drive وقنوات Telegram الرسمية بجميع محافظات مصر الـ 27 — بدون إعلانات أو روابط وسيطة.',
    url: `${BASE_URL}/courts-session-rolls.html`,
    photo: `${BASE_URL}/images/legal-court-bg.jpg`,
    btnText: '🏛️ افتح بوابة رول المحاكم'
  },
  {
    title: '📷 ماسح باركود الجلسات الفوري من الصور',
    body: 'لو معك صورة إعلان أو منشور على فيسبوك أو واتساب لباركود رول جلسات، ارفع الصورة مباشرة على بوابة المحاكم لفك شفرة الرابط والوصول لملف الجلسة فوراً.',
    url: `${BASE_URL}/courts-session-rolls.html#qrScannerCard`,
    photo: `${BASE_URL}/images/legal-court-bg.jpg`,
    btnText: '📷 امسح باركود الجلسة الآن'
  },
  {
    title: '⏱️ تذكير إجرائي صباحي: مراجعة مواعيد الطعن والإعلانات',
    body: 'تأكد قبل انعقاد الجلسة من استيفاء إعلان صحيفة الدعوى أو إعادة الإعلان في الميعاد القانوني، ومراجعة أصل السند والمستندات المقدمة بالحافظة، وحساب مواعيد الاستئناف أو المعارضة بدقة.',
    url: `${BASE_URL}/courts-session-rolls.html`,
    photo: `${BASE_URL}/images/legal-bg.jpg`,
    btnText: '⚖️ دخول بوابة المحاكم والخدمات'
  }
];

const LEGAL_PRINCIPLES_POOL = [
  {
    title: '⚖️ التفرقة بين دعوى صحة التوقيع وصحة ونفاذ العقد',
    body: 'دعوى صحة التوقيع دعوى تحفظية لا تمس أصل الحق أو الملكية، بل تقتصر على إثبات صدور التوقيع من المنسوب إليه؛ أما نقل الملكية القضائي فيستلزم دعوى صحة ونفاذ مستوفية لأركان التسجيل.',
    url: `${BASE_URL}/court-precedents.html`,
    photo: `${BASE_URL}/images/og-blog-main.jpg`
  },
  {
    title: '⚖️ الشرط الفاسخ الصريح في العقود المدنية',
    body: 'لكي يُنتج الشرط الفاسخ الصريح أثره التلقائي دون تدخل تقديري من القاضي، يجب النص صراحةً على اعتبار العقد مفسوخاً «من تلقاء نفسه دون حاجة إلى تنبيه أو إنذار أو حكم قضائي» عند الإخلال.',
    url: `${BASE_URL}/contract-generator.html`,
    photo: `${BASE_URL}/images/og-contract-generator.jpg`
  },
  {
    title: '⚖️ مستحقات العامل عند الفصل التعسفي (قانون العمل 14 لسنة 2025)',
    body: 'تنص المادة (165) من قانون العمل المصري الجديد رقم 14 لسنة 2025 على أن التعويض عن الإنهاء غير المشروع للعقد غير محدد المدة لا يقل عن أجر شهرين عن كل سنة من سنوات الخدمة، بخلاف رصيد الإجازات ومهلة الإخطار.',
    url: `${BASE_URL}/calculate-end-of-service.html`,
    photo: `${BASE_URL}/images/og-blog-main.jpg`
  },
  {
    title: '⚖️ قاعدة السنة الماضية في دعوى النفقة الزوجية',
    body: 'وفقاً للمادة (1) من القانون رقم 25 لسنة 1920 المعدل بالقانون 100 لسنة 1985، تُعد النفقة ديناً في ذمة الزوج من تاريخ امتناعه عن الإنفاق، ولا تُسمع دعوى النفقة عن مدة ماضية تزيد على سنة نهايتها تاريخ رفع الدعوى.',
    url: `${BASE_URL}/calculate-alimony.html`,
    photo: `${BASE_URL}/images/og-blog-main.jpg`
  },
  {
    title: '⚖️ توقيع كافة صفحات العقد لحمايته من الطعن',
    body: 'الاكتفاء بالتوقيع على الورقة الأخيرة من العقد قد يفتح باب المنازعة حول استبدال الصفحات الوسطى؛ يُنصح دائماً بتوقيع الطرفين والشهود على كل صفحة من صفحات المحرر العرفي.',
    url: `${BASE_URL}/contract-generator.html`,
    photo: `${BASE_URL}/images/og-contract-generator.jpg`
  },
  {
    title: '⚖️ الميزة الأفضل للعامل هي الواجبة التطبيق',
    body: 'الأحكام الواردة في قانون العمل تمثل الحد الأدنى لحقوق العامل؛ فإذا تضمن عقد العمل أو اللائحة الداخلية للمنشأة مكافأة أو إجازة أو ميزة أعلى، وجب تطبيق الأصلح للعامل.',
    url: `${BASE_URL}/calculate-end-of-service.html`,
    photo: `${BASE_URL}/images/og-blog-main.jpg`
  },
  {
    title: '⚖️ أثر الصورية في العقود على الغير حسن النية',
    body: 'تخضع الصورية في التصرفات القانونية لضوابط الإثبات بين المتعاقدين، بينما يملك الغير حسن النية التمسك بالعقد الظاهر أو بالعقد المستتر وفق مصلحته المشروعة متى أثبت الصورية.',
    url: `${BASE_URL}/court-precedents.html`,
    photo: `${BASE_URL}/images/legal-bg.jpg`
  },
  {
    title: '⚖️ حجية الصورة الضوئية أمام المحاكم عند الجحد',
    body: 'الصورة الضوئية للمحرر العرفي لا تحمل بذاتها حجية في الإثبات إذا جحدها الخصم، ما لم يقدّم المتمسك بها أصل المحرر أو يستند إلى مبدأ ثبوت بالكتابة تعززه القرائن أو البينة وفق أحكام قانون الإثبات.',
    url: `${BASE_URL}/court-precedents.html`,
    photo: `${BASE_URL}/images/legal-court-bg.jpg`
  }
];

const TEMPLATES_POOL = [
  {
    title: '📂 صيغة اليوم: عقد بيع ابتدائي لعقار أو شقة سكنية (محكم البنود)',
    body: 'يتضمن توصيفاً دقيقاً للحدود والمعالم، تسلسل الملكية، إقرار البائع بخلو العين من الحقوق العينية، والشرط الفاسخ الصريح والشرط الجزائي.',
    url: `${BASE_URL}/contract-generator.html`,
    photo: `${BASE_URL}/images/og-contract-generator.jpg`,
    btnText: '📝 صُغ واطبع العقد مجاناً'
  },
  {
    title: '📂 صيغة اليوم: عقد إيجار محدد المدة وفق القانون المدني',
    body: 'صياغة متوازنة تحفظ حق المؤجر في القيمة الإيجارية والتأمين واستلام العين، مع تحديد مدة الإيجار والشرط الصريح لانتهاء العلاقة الإيجارية.',
    url: `${BASE_URL}/contract-generator.html`,
    photo: `${BASE_URL}/images/og-contract-generator.jpg`,
    btnText: '📝 افتح مولّد العقود'
  },
  {
    title: '📂 صيغة اليوم: عقد عمل فردي محدّد/غير محدّد المدة (قانون 14 لسنة 2025)',
    body: 'صيغة محدثة وفق أحكام قانون العمل الجديد تشمل الأجر، فترة الاختبار، ساعات العمل، الإجازات السنوية، والتزامات السرية.',
    url: `${BASE_URL}/templates.html`,
    photo: `${BASE_URL}/images/og-contract-generator.jpg`,
    btnText: '📂 تصفح +2,750 صيغة جاهزة'
  },
  {
    title: '📂 صيغة اليوم: صحيفة دعوى صحة توقيع على عقد بيع',
    body: 'نموذج جاهز ببيانات الخصوم، موضوع الدعوى، الأسانيد القانونية، والطلبات الختامية للطباعة المباشرة بمقاس A4.',
    url: `${BASE_URL}/templates.html`,
    photo: `${BASE_URL}/images/og-lawyers-directory.jpg`,
    btnText: '📂 حمل الصيغة من المكتبة'
  },
  {
    title: '📂 صيغة اليوم: إنذار رسمي على يد محضر بسداد مستحقات / فسخ عقد',
    body: 'صيغة إنذار رسمي محكمة لوضع المنذر إليه في حالة تأخير قانوني (إعذار) قبل إقامة الدعوى القضائية.',
    url: `${BASE_URL}/templates.html`,
    photo: `${BASE_URL}/images/og-lawyers-directory.jpg`,
    btnText: '📂 استعراض الصيغ والإنذارات'
  },
  {
    title: '📂 صيغة اليوم: عقد شراكة وتأسيس نشاط تجاري بين شركاء',
    body: 'ينظم الحصص في رأس المال، نسب توزيع الأرباح والخسائر، صلاحيات الإدارة والتوقيع، وإجراءات التخارج وفض النزاع.',
    url: `${BASE_URL}/contract-generator.html`,
    photo: `${BASE_URL}/images/og-contract-generator.jpg`,
    btnText: '📝 أنشئ عقد الشراكة الآن'
  }
];

const QUIZZES_POOL = [
  {
    question: '🧠 سؤال قانوني: في دعوى صحة التوقيع، هل يبحث القاضي ملكية البائع للعقار أم يقتصر على التوقيع؟',
    options: [
      'يقتصر على التحقق من صدور التوقيع فقط',
      'يبحث تسلسل الملكية وأصل الحق بالكامل',
      'يقضي بنقل الملكية وسداد رسوم الشهر العقاري',
      'يشترط معاينة العقار من خبير هندسي'
    ],
    correctIndex: 0,
    explanation: 'دعوى صحة التوقيع دعوى تحفظية تقتصر على إثبات نسبة التوقيع للمنسوب إليه ولا تمس أصل الحق.'
  },
  {
    question: '🧠 سؤال عمالي (قانون 14 لسنة 2025): الحد الأدنى لتعويض الفصل التعسفي في العقد غير محدد المدة هو:',
    options: [
      'أجر نصف شهر عن كل سنة',
      'أجر شهر واحد عن كل سنة',
      'أجر شهرين على الأقل عن كل سنة خدمة',
      'أجر 3 أشهر فقط إجمالاً'
    ],
    correctIndex: 2,
    explanation: 'تنص المادة (165) من قانون العمل رقم 14 لسنة 2025 على ألا يقل التعويض عن أجر شهرين عن كل سنة خدمة.'
  },
  {
    question: '🧠 سؤال أحوال شخصية: أقصى مدة ماضية تُسمع فيها دعوى النفقة الزوجية قبل تاريخ رفع الدعوى هي:',
    options: [
      '6 أشهر فقط',
      'سنة واحدة (12 شهراً)',
      '3 سنوات',
      '5 سنوات'
    ],
    correctIndex: 1,
    explanation: 'وفق المادة (1) من القانون 25 لسنة 1920 المعدل بالقانون 100 لسنة 1985 لا تُسمع دعوى النفقة لمدة ماضية تزيد على سنة.'
  },
  {
    question: '🧠 سؤال صياغة عقود: ما أثر جحد الخصم للصورة الضوئية من المحرر العرفي أمام المحكمة؟',
    options: [
      'تُعد دليلاً قاطعاً رغم الجحد',
      'تفقد حجيتها ما لم يُقدم الأصل أو مبدأ ثبوت بالكتابة',
      'تتحول تلقائياً إلى محرر رسمي',
      'يلتزم القاضي بأخذها كقرينة مطلقة'
    ],
    correctIndex: 1,
    explanation: 'الصورة الضوئية لا حجية لها عند جحدها إلا بتقديم الأصل أو قيام مبدأ ثبوت بالكتابة تعززه البينة أو القرائن.'
  }
];

const TOOLS_POOL = [
  {
    title: '💻 برنامج إدارة مكاتب المحاماة الذكي 2026 (ويندوز، أندرويد، آيفون)',
    body: 'منظومة رقمية متكاملة لإدارة القضايا، رول الجلسات التفاعلي، أوراق المحضرين، الموكلين والأتعاب، وتصدير المذكرات Word و PDF — يعمل محلياً بدون إنترنت 100% مع فترة تجريبية مجانية 30 يوماً.',
    url: `${BASE_URL}/download.html`,
    photo: `${BASE_URL}/images/og-download.jpg`,
    btnText: '⬇️ تحميل برنامج المحامي الرقمي'
  },
  {
    title: '🧮 حاسبة مكافأة نهاية الخدمة 2026 (وفق قانون العمل الجديد 14 لسنة 2025)',
    body: 'احسب بدقة مكافأة نهاية الخدمة، مقابل رصيد الإجازات، وبدل مهلة الإخطار، وتعويض الفصل التعسفي بالجنيه المصري وفق المواد (154، 165، 172، 241) من قانون العمل الجديد.',
    url: `${BASE_URL}/calculate-end-of-service.html`,
    photo: `${BASE_URL}/images/og-blog-main.jpg`,
    btnText: '🧮 احسب المستحقات الآن'
  },
  {
    title: '📱 بوابة رول وباركود جلسات محاكم ونيابات مصر (241 محكمة وبوابة)',
    body: 'ادخل مباشرة على مجلدات Google Drive وقنوات Telegram الرسمية لرول الجلسات اليومية بجميع محافظات مصر الـ 27 + البوابات السيادية لوزارة العدل ومجلس الدولة والنقض بدون إعلانات.',
    url: `${BASE_URL}/courts-session-rolls.html`,
    photo: `${BASE_URL}/images/legal-court-bg.jpg`,
    btnText: '🏛️ فتح بوابة رول المحاكم'
  },
  {
    title: '📝 المولّد الذكي للعقود والدعاوى والتوكيلات (+2,750 نموذجاً)',
    body: 'صُغ عقد بيع، إيجار، عمل، شراكة، أو صحيفة دعوى بالملء الآلي والطباعة المباشرة A4، مع أداة فحص الثغرات القانونية قبل التوقيع مجاناً 100%.',
    url: `${BASE_URL}/contract-generator.html`,
    photo: `${BASE_URL}/images/og-contract-generator.jpg`,
    btnText: '📝 افتح مولّد العقود'
  },
  {
    title: '🕌 حاسبة المواريث والتركات الشرعية الدقيقة',
    body: 'حساب فوري لأنصبة الورثة الشرعيين والفروض والتعصيب والرد والعول مع عرض السند الشرعي والقانوني لكل وارث وإمكانية الطباعة وحفظ PDF.',
    url: `${BASE_URL}/calculate-inheritance.html`,
    photo: `${BASE_URL}/images/og-blog-main.jpg`,
    btnText: '🕌 احسب المواريث الآن'
  },
  {
    title: '🏠 حاسبة رسوم الشهر العقاري 2026 ودليل الفروع المطور',
    body: 'تعرف على رسوم التسجيل العقاري والتوثيق وأقرب مأمورية أو فرع شهر عقاري مسائي أو سيارة توثيق متنقلة في محافظتك.',
    url: `${BASE_URL}/real-estate-registration-fees.html`,
    photo: `${BASE_URL}/images/og-lawyers-directory.jpg`,
    btnText: '🏠 احسب رسوم الشهر العقاري'
  }
];

function readState() {
  try {
    return JSON.parse(fs.readFileSync(LOG_PATH, 'utf8'));
  } catch {
    return { sentArticles: [], morningIdx: 0, principleIdx: 0, templateIdx: 0, quizIdx: 0, toolIdx: 0 };
  }
}

function writeState(state) {
  fs.writeFileSync(LOG_PATH, JSON.stringify(state, null, 2), 'utf8');
}

function resolveMode(args) {
  const m = args.find((a) => a.startsWith('--mode='));
  if (m) return m.split('=')[1];
  // Auto based on Cairo time (UTC+2)
  const now = new Date();
  const cairoTime = new Date(now.getTime() + 2 * 3600 * 1000);
  const cairoHour = cairoTime.getUTCHours();
  const cairoDay = cairoTime.getUTCDay(); // 0=Sun..6=Sat

  if (cairoHour < 11) return 'morning';
  if (cairoHour < 14) return 'precedent';
  if (cairoHour < 17) return 'template';
  if (cairoHour < 20) return 'article';
  // Evening 9 PM: Quiz on Sat(6), Mon(1), Wed(3), Fri(5); Tool on Sun(0), Tue(2), Thu(4)
  return [1, 3, 5, 6].includes(cairoDay) ? 'quiz' : 'tool';
}

function pickNextArticle(state) {
  const sentSet = new Set(state.sentArticles || []);
  const files = fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith('.html'))
    .map((f) => ({
      file: f,
      mtime: fs.statSync(path.join(BLOG_DIR, f)).mtimeMs
    }))
    .sort((a, b) => b.mtime - a.mtime);

  for (const entry of files) {
    const slug = entry.file.replace(/\.html$/, '');
    if (sentSet.has(slug)) continue;

    const html = fs.readFileSync(path.join(BLOG_DIR, entry.file), 'utf8');
    if (/content=["'][^"']*noindex/i.test(html)) continue;

    const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    const imgMatch = html.match(/<meta\s+[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);

    const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').replace(/\|.*$/, '').trim() : slug;
    const desc = descMatch ? descMatch[1].trim() : '';
    let photo = imgMatch ? imgMatch[1].trim() : `${BASE_URL}/images/og-blog-main.jpg`;
    if (photo.startsWith('/')) photo = `${BASE_URL}${photo}`;

    return {
      slug,
      title,
      desc,
      photo,
      url: `${BASE_URL}/blog/${entry.file}`
    };
  }
  return null;
}

function buildKeyboard(primaryText, primaryUrl) {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(CHANNEL_LINK)}&text=${encodeURIComponent('انضم لقناة منصة المحامي الرقمية على تيليجرام للمبادئ والصيغ ورول المحاكم')}`;
  return {
    inline_keyboard: [
      [{ text: primaryText, url: primaryUrl }],
      [
        { text: '🏛️ رول المحاكم (241)', url: `${BASE_URL}/courts-session-rolls.html` },
        { text: '📢 شارك زميلك', url: shareUrl }
      ]
    ]
  };
}

async function tgCall(method, body) {
  if (!TG_TOKEN) {
    throw new Error('TELEGRAM_BOT_TOKEN غير مضبوط');
  }
  const resp = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await resp.json();
  if (!resp.ok || !data.ok) {
    throw new Error(`Telegram ${method} failed: ${JSON.stringify(data)}`);
  }
  return data.result;
}

async function sendRichPost({ photo, text, keyboard }) {
  const caption = text.length > 980 ? text.slice(0, 977) + '...' : text;
  if (photo) {
    try {
      return await tgCall('sendPhoto', {
        chat_id: TG_PUBLIC_CHANNEL,
        photo,
        caption,
        reply_markup: keyboard
      });
    } catch (err) {
      console.warn(`⚠️ تعذر إرسال الصورة (${err.message}) — التحويل التلقائي للرسالة النصية.`);
    }
  }
  return tgCall('sendMessage', {
    chat_id: TG_PUBLIC_CHANNEL,
    text,
    disable_web_page_preview: false,
    reply_markup: keyboard
  });
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const mode = resolveMode(args);
  const state = readState();

  console.log(`📢 Telegram Channel Mode: ${mode} | Target: ${TG_PUBLIC_CHANNEL}`);

  if (mode === 'quiz') {
    const idx = (state.quizIdx || 0) % QUIZZES_POOL.length;
    const q = QUIZZES_POOL[idx];
    state.quizIdx = idx + 1;
    if (dryRun) {
      console.log('\n[DRY RUN - QUIZ POLL]:\n' + JSON.stringify(q, null, 2));
      return;
    }
    const res = await tgCall('sendPoll', {
      chat_id: TG_PUBLIC_CHANNEL,
      question: q.question,
      options: q.options.map((o) => ({ text: o })),
      type: 'quiz',
      correct_option_id: q.correctIndex,
      explanation: q.explanation,
      is_anonymous: true
    });
    writeState(state);
    console.log(`✅ تم نشر الاستفتاء التفاعلي في ${TG_PUBLIC_CHANNEL} (message_id: ${res.message_id})`);
    return;
  }

  let post = null;

  if (mode === 'morning') {
    const idx = (state.morningIdx || 0) % MORNING_POOL.length;
    const item = MORNING_POOL[idx];
    state.morningIdx = idx + 1;
    post = {
      photo: item.photo,
      text: `${item.title}\n\n${item.body}\n\n🔗 الرابط المباشر:\n${item.url}${FOOTER}`,
      keyboard: buildKeyboard(item.btnText, item.url)
    };
  } else if (mode === 'precedent') {
    const idx = (state.principleIdx || 0) % LEGAL_PRINCIPLES_POOL.length;
    const item = LEGAL_PRINCIPLES_POOL[idx];
    state.principleIdx = idx + 1;
    post = {
      photo: item.photo,
      text: `${item.title}\n\n${item.body}\n\n🔗 طالع المزيد عبر المنصة:\n${item.url}${FOOTER}`,
      keyboard: buildKeyboard('⚖️ موسوعة المبادئ والسوابق', item.url)
    };
  } else if (mode === 'template') {
    const idx = (state.templateIdx || 0) % TEMPLATES_POOL.length;
    const item = TEMPLATES_POOL[idx];
    state.templateIdx = idx + 1;
    post = {
      photo: item.photo,
      text: `${item.title}\n\n${item.body}\n\n🔗 افتح الصيغة للتحرير والطباعة:\n${item.url}${FOOTER}`,
      keyboard: buildKeyboard(item.btnText, item.url)
    };
  } else if (mode === 'tool') {
    const idx = (state.toolIdx || 0) % TOOLS_POOL.length;
    const item = TOOLS_POOL[idx];
    state.toolIdx = idx + 1;
    post = {
      photo: item.photo,
      text: `${item.title}\n\n${item.body}\n\n🔗 استخدم الأداة مجاناً الآن:\n${item.url}${FOOTER}`,
      keyboard: buildKeyboard(item.btnText, item.url)
    };
  } else {
    const art = pickNextArticle(state);
    if (!art) {
      console.log('ℹ️ تم نشر جميع المقالات المتاحة بالفعل.');
      return;
    }
    state.sentArticles = state.sentArticles || [];
    state.sentArticles.push(art.slug);
    post = {
      photo: art.photo,
      text: `📰 ${art.title}\n\n${art.desc}\n\n🔗 اقرأ الدليل القانوني كاملاً:\n${art.url}${FOOTER}`,
      keyboard: buildKeyboard('📖 اقرأ الدليل كاملاً', art.url)
    };
  }

  if (dryRun) {
    console.log('\n[DRY RUN] الصورة: ' + post.photo);
    console.log('[DRY RUN] النص:\n' + post.text);
    console.log('[DRY RUN] الأزرار:\n' + JSON.stringify(post.keyboard));
    return;
  }

  const res = await sendRichPost(post);
  writeState(state);
  console.log(`✅ تم النشر في قناة ${TG_PUBLIC_CHANNEL} بنجاح (message_id: ${res.message_id})`);
}

main().catch((err) => {
  console.error('❌ خطأ:', err.message);
  process.exit(1);
});
