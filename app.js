/* Cinema Translate — Phase 1 frontend (vanilla JS SPA) */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isAr = () => state.lang === 'ar';
const L = (ar, en) => isAr() ? ar : en;

const LANGS = [
  ['ar','العربية','العربية'],['en','الإنجليزية','English'],['fr','الفرنسية','Français'],
  ['es','الإسبانية','Español'],['de','الألمانية','Deutsch'],['it','الإيطالية','Italiano'],
  ['pt','البرتغالية','Português'],['nl','الهولندية','Nederlands'],['sv','السويدية','Svenska'],
  ['da','الدنماركية','Dansk'],['no','النرويجية','Norsk'],['fi','الفنلندية','Suomi'],
  ['pl','البولندية','Polski'],['cs','التشيكية','Čeština'],['ro','الرومانية','Română'],
  ['hu','المجرية','Magyar'],['el','اليونانية','Ελληνικά'],['ru','الروسية','Русский'],
  ['uk','الأوكرانية','Українська'],['bg','البلغارية','Български'],['hr','الكرواتية','Hrvatski'],
  ['sr','الصربية','Српски'],['tr','التركية','Türkçe'],['hi','الهندية','हिन्दी'],
  ['ur','الأردية','اردو'],['fa','الفارسية','فارسی'],['bn','البنغالية','বাংলা'],
  ['ta','التاميل','தமிழ்'],['te','التيلجو','తెలుగు'],['ml','الماليالامية','മലയാളം'],
  ['th','التايلاندية','ไทย'],['vi','الفيتنامية','Tiếng Việt'],['id','الإندونيسية','Bahasa Indonesia'],
  ['ms','الماليزية','Bahasa Melayu'],['zh','الصينية','中文'],['ja','اليابانية','日本語'],
  ['ko','الكورية','한국어'],['he','العبرية','עברית'],['am','الأمهرية','አማርኛ'],
  ['sw','السواحلية','Kiswahili'],['az','الأذرية','Azərbaycanca'],['kk','الكازاخية','Қазақша'],
  ['uz','الأوزبكية',"Oʻzbekcha"],['ha','الهوسا','Hausa'],['yo','اليوربا','Yorùbá'],
  ['so','الصومالية','Soomaali'],['ka','الجورجية','ქართული']
];
const langName = code => { const f = LANGS.find(l => l[0] === code); return f ? f[1] : code; };

/* ================= i18n ================= */
const I18N = {
ar:{brand:'سينما الترجمة',brand2:'سينما الترجمة',brand3:'سينما الترجمة',brand4:'سينما الترجمة',nav_features:'المميزات',nav_how:'كيف يعمل؟',nav_langs:'اللغات',nav_pricing:'الأسعار',nav_faq:'الأسئلة الشائعة',signin:'تسجيل الدخول',register:'إنشاء حساب',dashboard:'لوحة التحكم',logout:'خروج',logout2:'تسجيل الخروج',hero_badge:'ترجمة سينمائية بالذكاء الاصطناعي · أكثر من 40 لغة',hero_t1:'نكسر حواجز اللغة…',hero_t2:'ونعيش كل قصة',hero_sub:'ترجم الأفلام والمسلسلات وملفات الترجمة بأدوات ذكاء اصطناعي متقدمة لترجمة سينمائية بجودة احترافية.',cta_start:'ابدأ الترجمة',cta_demo:'جرّب العرض التجريبي',hero_drop_t:'اسحب ملف الترجمة هنا أو دوس للاختيار',hero_drop_s:'SRT · VTT · ASS · SSA · TXT — حجم الملف التجريبي آمن للتجربة الفورية',stat_lang:'لغة',stat_fast:'ترجمة فورية حقيقية',stat_editor:'محرر ترجمة احترافي',demo_title:'جرّب الترجمة بنفسك',demo_sub:'دي جملة حقيقية من فيلم وثائقي — اختار لغة الهدف ودوس ترجمة وشوف النتيجة فورًا (ترجمة حقيقية عبر السيرفر، مش عرض تجريبي وهمي).',demo_before:'قبل — النص الأصلي',demo_after:'بعد — الترجمة',demo_btn:'ترجم الجملة',feat_title:'مميزات المنصة',feat_sub:'كل ما يحتاجه مترجم الأفلام والمسلسلات المحترف في مكان واحد.',f1t:'ترجمة سياقية ذكية',f1d:'ترجمة تراعي سياق الحوار والشخصيات والمصطلحات بين الحلقات، مع قاموس مصطلحات خاص بكل مشروع.',f2t:'محرر ترجمة احترافي',f2d:'محرر كامل داخل المتصفح: خط زمني، معاينة حية على الفيديو، مزامنة، دمج وتقسيم وحفظ تلقائي.',f3t:'مزامنة فورية',f3d:'إزاحة التوقيتات، إصلاح التداخلات، وتحويل معدلات الإطارات (23.976 حتى 60fps) بضغطة واحدة.',f4t:'تفريغ صوتي Whisper',f4d:'للفيديوهات بدون ملف ترجمة: ارفع الفيديو فيُفرَّغ الكلام بـ Whisper ويُترجم تلقائياً ويظهر على الفيديو في المحرر.',f5t:'مراقبة جودة تلقائية',f5d:'فحص طول السطر وسرعة القراءة والمدة والتداخلات والأجزاء غير المترجمة، مع إصلاح تلقائي بضغطة واحدة.',f6t:'عربي احترافي',f6d:'دعم كامل للعربية: فصحى وعاميات مصرية وخليجية وشامية وغيرها، مع إعدادات اتجاه RTL صحيحة.',how_title:'كيف يعمل؟',how1t:'ارفع الملف',how1d:'ارفع ملفات الترجمة أو فيديو — SRT وVTT وASS وغيرها، وحلقات كاملة دفعة واحدة.',how2t:'اختار اللغة وترجم',how2d:'أكثر من 40 لغة مع اكتشاف تلقائي، وقاموس مصطلحات يحافظ على أسماء الشخصيات.',how3t:'حرّر وصدّر',how3d:'راجع الجمل في المحرر الاحترافي، عاينها على الفيديو، وصدّر بأي صيغة تريدها.',lang_title:'لغات حول العالم 🌍',lang_sub:'من العربية والإنجليزية والفرنسية… إلى اليابانية والسواحيلية والأمهرية.',price_title:'خطط الأسعار',price_sub:'ابدأ مجانًا، ورقِّ خطتك وقت ما تحتاج قوة أكبر. الدفع الإلكتروني يُفعّل بعد إضافة مفاتيح Stripe في إعدادات السيرفر.',pf1:'دقائق ترجمة شهرية محدودة',pf2:'جودة ترجمة أساسية',plan_start:'ابدأ مجانًا',popular:'الأكثر شيوعًا',pp1:'دقائق ترجمة أكثر',pp2:'محرر احترافي كامل',pp3:'كل صيغ التصدير + Batch',pp4:'Translation Memory',plan_upgrade:'رقِّ الآن',plan_upgrade2:'رقِّ الآن',pr1:'حدود معالجة أعلى',pr2:'نماذج AI مميزة',pr3:'حرق الترجمة في الفيديو',pr4:'ترجمة مواسم كاملة',pb1:'تعاون فريق كامل',pb2:'قواميس مخصصة + API',pb3:'موارد معالجة مخصصة',pb4:'دعم ذو أولوية',plan_contact:'تواصل معنا',faq_title:'الأسئلة الشائعة',q1:'ما الصيغ المدعومة لملفات الترجمة؟',a1:'في هذه النسخة (المرحلة الأولى): SRT وVTT وASS/SSA وTXT — قراءة وتصدير كاملين. صيغ مثل TTML وSTL مدعومة في التصدير، وقارئها الكامل ضمن المرحلة التالية.',q2:'هل يمكنني ترجمة فيديو بدون ملف ترجمة؟',a2:'نعم — ارفع الفيديو في صفحة التفريغ الصوتي: هيتفرغ الكلام بـ Whisper ويتترجم تلقائياً للغة اللي تختارها، ويفتح جاهزاً في المحرر مع الفيديو.',q3:'هل الترجمة عربية بجودة حقيقية؟',a3:'الترجمة تتم فعليًا عبر مزودات ترجمة (MyMemory افتراضيًا، مع دعم OpenAI وGemini وDeepL عند إضافة مفاتيحها في السيرفر). جودة العربية العامة ممتازة، والعاميات المتخصصة تحتاج مفاتيح نماذج ذكاء اصطناعي.',q4:'أين تُحفظ ملفاتي ومشاريعي؟',a4:'مشاريعك تُحفظ في قاعدة بيانات حسابك على السيرفر، وملفات الوسائط التي ترفعها تبقى في متصفحك للمعاينة. في وضع الضيف تُحفظ النسخة التجريبية محليًا في متصفحك فقط.',q5:'كيف أفعّل الدفع والنماذج الذكية المدفوعة؟',a5:'أضف المفاتيح في ملف إعدادات السيرفر (.env) — راجع قسم «تهيئة النماذج والدفع» في صفحة الإدارة أو ملف README. بدون مفاتيح تظهر رسالة واضحة بدل أي نتائج وهمية.',contact_title:'تواصل معنا',ct_name_ph:'الاسم',ct_subj_ph:'الموضوع',ct_msg_ph:'رسالتك…',ct_send:'إرسال الرسالة',footer_tag:'نترجم قصصًا… لتصل إلى كل قلب في العالم',f_privacy:'الخصوصية',f_terms:'الشروط',f_help:'المساعدة',f_api:'وثائق API',back_home:'العودة للرئيسية',forgot:'نسيت كلمة المرور',email:'البريد الإلكتروني',password:'كلمة المرور',signin2:'دخول',name:'الاسم',register2:'إنشاء الحساب',reg_hint:'ملحوظة: أول حساب يُنشاء على السيرفر يصبح مدير النظام تلقائيًا.',send_code:'إرسال كود الاستعادة',code:'كود الاستعادة',new_password:'كلمة المرور الجديدة',reset_password:'تعيين كلمة المرور الجديدة',guest:'المتابعة كضيف (وضع تجريبي)',m_dashboard:'لوحة التحكم',m_new:'ترجمة جديدة',m_editor:'محرر الترجمة',m_transcribe:'تفريغ صوتي',m_settings:'الإعدادات',m_admin:'الإدارة',m_site:'الموقع',dash_welcome:'أهلاً بك 👋',dash_sub:'مشاريعك وأعمال الترجمة الأخيرة في مكان واحد — كل الأرقام هنا محسوبة من بياناتك الحقيقية.',st_projects:'المشاريع',st_cues:'الجمل المترجمة',st_minutes:'دقائق مترجمة',st_storage:'حجم المشاريع',active_jobs:'المهام الجارية',new_trans:'ترجمة جديدة',no_jobs:'لا توجد مهام جارية الآن.',recent_projects:'المشاريع الأخيرة',refresh:'تحديث',tr_title:'ترجمة جديدة ⚡',tr_sub:'ارفع ملفات الترجمة (عدة حلقات معًا ممكن)، اختار اللغات والأسلوب، وابدأ الترجمة السياقية دفعة واحدة.',p_name:'اسم المشروع',from_lang:'من لغة',to_lang:'إلى لغة',ar_variant:'أسلوب العربية',preset:'أسلوب الترجمة',preset_hint:'ملحوظة: الأساليب والعاميات الدقيقة تُطبّق كاملة مع نماذج ذكاء اصطناعي (GPT/Gemini) عند إضافة مفاتيحها للسيرفر؛ بدونها تُستخدم الترجمة القياسية مع حفظ الإعداد في المشروع.',glossary:'قاموس المصطلحات 📖',glossary_hint:'أسماء شخصيات ومصطلحات ثابتة — ستُحترم في كل الحلقات (مثل: اسم شخصية ← مقابله العربي).',gl_src_ph:'المصطلح الأصلي',gl_tgt_ph:'الترجمة المعتمدة',gl_add:'＋ إضافة',drop_t:'اسحب ملفات الترجمة هنا أو دوس للاختيار',drop_s:'SRT · VTT · ASS · SSA · TXT — تقدر ترفع عدة حلقات معًا',sample_btn:'حمّل الملف التجريبي (وثائقي)',auto_tr:'ترجم تلقائيًا بعد إنشاء المشروع',create_project:'إنشاء المشروع وبدء الترجمة',cancel_job:'⏹ إيقاف',resume_job:'▶ استكمال الترجمة',formats_note:'حدود الإصدار الأول: تحويل صيغ مثل STL وTTML كمصدر واستخراج الترجمات المدمجة من الفيديو ضمن مراحل لاحقة — الصيغ غير المدعومة كمصدر ستظهر لك رسالة واضحة عند رفعها.',back_dash:'المشاريع',save:'حفظ',save_version:'حفظ نسخة',export:'تصدير',export_zip:'⬇ ZIP لكل الحلقات',render_btn:'تنزيل بالترجمة',download_video_btn:'الفيديو الأصلي (بدون ترجمة)',exp_translated:'المترجمة فقط',exp_original:'الأصلية فقط',exp_bilingual:'ثنائية اللغة',cues_list:'الجمل',search_ph:'بحث في الجمل…',find_ph:'بحث واستبدال: النص',replace_ph:'الاستبدال',replace_all:'استبدال الكل',upload_video:'فيديو',sample_film:'فيلم تجريبي',pv_translated:'المترجمة',pv_original:'الأصلية',pv_bilingual:'ثنائية',timeline:'الخط الزمني',tl_hint:'دوس على أي جملة للانتقال إليها',edit_cue:'تحرير الجملة',only_start:'البداية',only_end:'النهاية',only_dur:'المدة',snap_start:'البداية = المشغّل',snap_end:'النهاية = المشغّل',shift_m:'−0.1ث',shift_p:'+0.1ث',orig_text:'النص الأصلي',trans_text:'الترجمة',ins_after:'＋ جملة بعدها',duplicate:'تكرار',split_cue:'تقسيم عند المشغّل',merge_prev:'دمج مع السابقة',delete_cue:'حذف',sync_tools:'أدوات المزامنة:',shift_all_m:'كل الجمل −0.5ث',shift_all_p:'كل الجمل +0.5ث',fix_overlap:'إصلاح التداخل',convert_fps:'تحويل التوقيتات إلى 24fps',ai_assistant:'مساعد الترجمة الذكي',a_retranslate:'🔄 إعادة ترجمة',a_natural:'✨ اجعلها طبيعية',a_shorter:'✂️ اختصرها',a_emotional:'❤️ أكثر عاطفية',a_formal:'📚 فصحى رسمية',a_egyptian:'🇪🇬 عامية مصرية',a_grammar:'✔️ تدقيق لغوي',a_explain:'💡 اشرح المعنى',a_fix:'🧹 إصلاح أساسي',apply:'تطبيق المقترح',dismiss:'تجاهل',assist_hint:'الاقتراحات تُعرض للمراجعة ولا تُطبّق تلقائيًا على النصوص المعتمدة. الإجراءات الذكية تحتاج مفتاح OpenAI/Gemini في السيرفر.',qc_title:'مراقبة الجودة',auto_fix:'إصلاحات تلقائية آمنة',wh_title:'التفريغ الصوتي 🎙',wh_sub:'حوّل صوت الفيديو إلى ملف ترجمة تلقائيًا بمحرك Whisper — مفيد للفيديوهات التي لا تملك ملف ترجمة.',wh_sample:'🎞 تجربة على الفيلم الوثائقي الجاهز',wh_sample_d:'سيتم تفريغ صوت الفيلم التجريبي كاملًا (دقيقتان) ثم تحميل الجمل في المحرر كحلقة جديدة.',wh_start:'ابدأ التفريغ الصوتي',wh_open:'فتح النتيجة في المحرر',wh_upload_t:'📤 رفع ملفات صوتية خاصة',wh_upload_d:'هذه الميزة ضمن المرحلة الثانية (رفع مقاطع كبيرة مع معالجة خلفية) — الزر مُعطّل حاليًا بعلامة واضحة، بينما التفريغ التجريبي أعلاه يعمل فعليًا.',wh_upload_btn:'ارفع الفيديو وابدأ',wh2_title:'📤 فيديو → تفريغ → ترجمة',wh2_sub:'ارفع أي فيديو أو ملف صوتي: هيتفرغ الكلام بـ Whisper ويتترجم تلقائياً للغة اللي تختارها، ويفتح في المحرر مع الفيديو.',wh2_drop_t:'اسحب فيديو أو تسجيل صوتي هنا أو دوس للاختيار',wh2_drop_s:'MP4 · MOV · MKV · WebM · MP3 · WAV · M4A · OPUS — حتى 4GB',vid_url_ph:'الصق رابط فيديو من يوتيوب أو أي موقع — أو رابط MP4/Drive…',vid_url_btn:'جلب الرابط',cookies_btn:'كوكيز الدخول (اختياري)',cookies_ph:'الصق كوكيز متصفحك هنا (cookies.txt) — لمواقع بتطلب تسجيل دخول',cookies_hint:'الكوكيز بتتبعت للسيرفر مرة واحدة للجلب ده بس وبتتمسح بعده تلقائيًا. على الكمبيوتر: ثبّت إضافة «Get cookies.txt LOCALLY» وصدّر كوكيز الموقع اللي عايز تجيب منه.',wh_from:'لغة الصوت في الفيديو',wh_auto:'تلقائي (اكتشاف اللغة)',wh_to:'الترجمة إلى',wh_auto_tr:'ترجم تلقائياً بعد التفريغ',wh_go:'ابدأ: فرّغ وترجم',wh_done_open:'فتح في المحرر ▶',set_title:'الإعدادات ⚙️',set_ui:'واجهة الموقع',ui_lang:'لغة الواجهة',ui_theme:'المظهر',th_dark:'داكن',th_light:'فاتح',set_style:'أسلوب الترجمة على الفيديو',font_family:'الخط',font_size:'الحجم',font_color:'اللون',bg_opacity:'شفافية الخلفية',pos:'الموضع',pos_bottom:'أسفل',pos_top:'أعلى',line_height:'تباعد الأسطر',bold:'خط عريض',sp_cine:'سينمائي',sp_min:'بسيط',sp_bold:'عريض واضح',sp_soft:'ناعم',style_hint:'تُطبّق الإعدادات فورًا على معاينة الترجمة في المحرر، وتُستخدم أيضًا في تصدير ASS.',set_qc:'إرشادات الجودة (QC)',qc_maxlines:'أقصى سطرين للجملة',qc_maxchars:'أقصى حرف في السطر',qc_cps:'سرعة القراءة المستهدفة (حرف/ث)',qc_mindur:'الحد الأدنى للمدة (ث)',qc_maxdur:'الحد الأقصى للمدة (ث)',save_settings:'حفظ الإعدادات',admin_title:'لوحة الإدارة',admin_sub:'حالة النظام وإعدادات المزودات — تُقرأ من السيرفر مباشرة (المفاتيح لا تظهر أبدًا في الواجهة).',providers:'مزودات الترجمة والخدمات',refresh2:'تحديث الحالة',admin_hint:'لتفعيل OpenAI/Gemini/DeepL/Stripe: أضف المفاتيح في ملف `.env` بجانب السيرفر ثم أعد تشغيله — راجع README وملف .env.example.'},
en:{brand:'Cinema Translate',brand2:'Cinema Translate',brand3:'Cinema Translate',brand4:'Cinema Translate',nav_features:'Features',nav_how:'How it works',nav_langs:'Languages',nav_pricing:'Pricing',nav_faq:'FAQ',signin:'Sign in',register:'Create account',dashboard:'Dashboard',logout:'Logout',logout2:'Sign out',hero_badge:'AI cinematic translation · 40+ languages',hero_t1:'Break Language Barriers.',hero_t2:'Experience Every Story.',hero_sub:'Translate movies, TV series, and subtitles with advanced AI-powered cinematic translation.',cta_start:'Start Translating',cta_demo:'Try Free Demo',hero_drop_t:'Drag subtitle file here or click to choose',hero_drop_s:'SRT · VTT · ASS · SSA · TXT — instant demo with the sample file',stat_lang:'languages',stat_fast:'Real instant translation',stat_editor:'Professional subtitle editor',demo_title:'Try the translation yourself',demo_sub:'A real line from a documentary — pick a target language and translate it instantly (real server translation, not a fake demo).',demo_before:'Before — original',demo_after:'After — translation',demo_btn:'Translate the line',feat_title:'Platform features',feat_sub:'Everything a professional film and series translator needs in one place.',f1t:'Contextual AI translation',f1d:'Translation that respects dialogue context, character voices and series terminology — with a per-project glossary.',f2t:'Professional subtitle editor',f2d:'A full in-browser editor: timeline, live video preview, sync tools, merge/split and autosave.',f3t:'Instant synchronization',f3d:'Shift timings, fix overlaps, and convert frame rates (23.976 to 60fps) in one click.',f4t:'Whisper speech-to-text',f4d:'For videos without subtitles: upload your video — speech is transcribed with Whisper, auto-translated, and shown over the video in the editor.',f5t:'Automatic quality control',f5d:'Checks line length, reading speed, duration, overlaps and untranslated lines — with one-click safe fixes.',f6t:'Professional Arabic',f6d:'Full Arabic support: MSA and Egyptian, Gulf, Levantine and other dialects, with proper RTL handling.',how_title:'How it works',how1t:'Upload your file',how1d:'Upload subtitle files or video — SRT, VTT, ASS and more, whole seasons at once.',how2t:'Pick a language & translate',how2d:'40+ languages with automatic detection and a glossary that keeps character names consistent.',how3t:'Edit & export',how3d:'Review lines in the pro editor, preview them on the video, and export in any format.',lang_title:'Languages around the world 🌍',lang_sub:'From Arabic, English and French… to Japanese, Swahili and Amharic.',price_title:'Pricing plans',price_sub:'Start free and upgrade when you need more power. Online payments activate after adding Stripe keys to the server settings.',pf1:'Limited monthly translation minutes',pf2:'Standard translation quality',plan_start:'Start free',popular:'Most popular',pp1:'More translation minutes',pp2:'Full professional editor',pp3:'All export formats + Batch',pp4:'Translation memory',plan_upgrade:'Upgrade now',plan_upgrade2:'Upgrade now',pr1:'Higher processing limits',pr2:'Premium AI models',pr3:'Burn subtitles into video',pr4:'Full-season translation',pb1:'Full team collaboration',pb2:'Custom glossaries + API',pb3:'Dedicated processing resources',pb4:'Priority support',plan_contact:'Contact us',faq_title:'Frequently asked questions',q1:'Which subtitle formats are supported?',a1:'In this Phase 1 build: SRT, VTT, ASS/SSA and TXT — full read/write. TTML and STL export is supported; their full readers come in the next phase.',q2:'Can I translate a video without subtitles?',a2:'Yes — upload your video on the Transcription page: Whisper transcribes the speech, it auto-translates to your chosen language, and opens ready in the editor with your video.',q3:'Is the Arabic translation real quality?',a3:'Translation really happens through providers (MyMemory by default, with OpenAI, Gemini and DeepL support when their keys are added to the server). General Arabic is excellent; specialized dialects need AI model keys.',q4:'Where are my files and projects stored?',a4:'Your projects are stored in your account database on the server; media you upload stays in your browser for preview. Guest demos are saved only in your browser.',q5:'How do I enable payments and paid AI models?',a5:'Add the keys to the server settings file (.env) — see the Admin page or README. Without keys you get a clear message instead of fake results.',contact_title:'Contact us',ct_name_ph:'Name',ct_subj_ph:'Subject',ct_msg_ph:'Your message…',ct_send:'Send message',footer_tag:'We translate stories… to reach every heart in the world',f_privacy:'Privacy',f_terms:'Terms',f_help:'Help',f_api:'API Docs',back_home:'Back to home',forgot:'Forgot password',email:'Email',password:'Password',signin2:'Sign in',name:'Name',register2:'Create account',reg_hint:'Note: the first account created on the server automatically becomes the admin.',send_code:'Send reset code',code:'Reset code',new_password:'New password',reset_password:'Set new password',guest:'Continue as guest (demo)',m_dashboard:'Dashboard',m_new:'New translation',m_editor:'Subtitle editor',m_transcribe:'Transcription',m_settings:'Settings',m_admin:'Admin',m_site:'Website',dash_welcome:'Welcome 👋',dash_sub:'Your recent projects and translation work in one place — every number here is computed from your real data.',st_projects:'Projects',st_cues:'Translated lines',st_minutes:'Translated minutes',st_storage:'Projects size',active_jobs:'Active jobs',new_trans:'New translation',no_jobs:'No active jobs right now.',recent_projects:'Recent projects',refresh:'Refresh',tr_title:'New translation ⚡',tr_sub:'Upload subtitle files (multiple episodes at once), choose languages and style, and start contextual batch translation.',p_name:'Project name',from_lang:'From language',to_lang:'To language',ar_variant:'Arabic style',preset:'Translation style',preset_hint:'Note: precise styles and dialects fully apply with AI models (GPT/Gemini) when their keys are added to the server; otherwise standard translation is used and the setting is saved to the project.',glossary:'Terminology glossary 📖',glossary_hint:'Fixed character names and terms — respected across every episode.',gl_src_ph:'Original term',gl_tgt_ph:'Approved translation',gl_add:'＋ Add',drop_t:'Drag subtitle files here or click to choose',drop_s:'SRT · VTT · ASS · SSA · TXT — upload many episodes at once',sample_btn:'Load the sample file (documentary)',auto_tr:'Translate automatically after creating the project',create_project:'Create project & start translating',cancel_job:'⏹ Stop',resume_job:'▶ Resume translation',formats_note:'Phase 1 limits: STL/TTML as source formats and embedded-track extraction come in later phases — unsupported formats show a clear message when uploaded.',back_dash:'Projects',save:'Save',save_version:'Save version',export:'Export',export_zip:'⬇ ZIP all episodes',render_btn:'Download with subtitles',download_video_btn:'Original (no subs)',exp_translated:'Translated only',exp_original:'Original only',exp_bilingual:'Bilingual',cues_list:'Lines',search_ph:'Search lines…',find_ph:'Find & replace: text',replace_ph:'Replacement',replace_all:'Replace all',upload_video:'Video',sample_film:'Sample film',pv_translated:'Translated',pv_original:'Original',pv_bilingual:'Bilingual',timeline:'Timeline',tl_hint:'Click any block to jump to it',edit_cue:'Edit line',only_start:'Start',only_end:'End',only_dur:'Duration',snap_start:'Start = playhead',snap_end:'End = playhead',shift_m:'−0.1s',shift_p:'+0.1s',orig_text:'Original text',trans_text:'Translation',ins_after:'＋ Line after',duplicate:'Duplicate',split_cue:'Split at playhead',merge_prev:'Merge with previous',delete_cue:'Delete',sync_tools:'Sync tools:',shift_all_m:'All lines −0.5s',shift_all_p:'All lines +0.5s',fix_overlap:'Fix overlaps',convert_fps:'Convert timings to 24fps',ai_assistant:'AI translation assistant',a_retranslate:'🔄 Re-translate',a_natural:'✨ Make natural',a_shorter:'✂️ Shorten',a_emotional:'❤️ More emotional',a_formal:'📚 Formal Arabic',a_egyptian:'🇪🇬 Egyptian Arabic',a_grammar:'✔️ Proofread',a_explain:'💡 Explain meaning',a_fix:'🧹 Basic fix',apply:'Apply suggestion',dismiss:'Dismiss',assist_hint:'Suggestions are shown for review and never overwrite approved text automatically. Smart actions need an OpenAI/Gemini key on the server.',qc_title:'Quality control',auto_fix:'Safe automatic fixes',wh_title:'Speech transcription 🎙',wh_sub:'Turn video audio into subtitles automatically with Whisper — great for videos without subtitle files.',wh_sample:'🎞 Try it on the sample film',wh_sample_d:'The full sample film audio (2 minutes) will be transcribed and loaded into the editor as a new episode.',wh_start:'Start transcription',wh_open:'Open result in editor',wh_upload_t:'📤 Upload your own audio',wh_upload_d:'This arrives in Phase 2 (large uploads with background processing) — the button is clearly disabled, while the sample transcription above works now.',wh_upload_btn:'Upload your video & start',wh2_title:'📤 Video → Transcribe → Translate',wh2_sub:'Upload any video or audio: Whisper transcribes the speech, it auto-translates to your chosen language, and opens in the editor with your video.',wh2_drop_t:'Drag a video or audio recording here or click to choose',wh2_drop_s:'MP4 · MOV · MKV · WebM · MP3 · WAV · M4A · OPUS — up to 4GB',vid_url_ph:'Paste a video link (YouTube, any site, Drive) or direct MP4…',vid_url_btn:'Fetch link',cookies_btn:'Login cookies (optional)',cookies_ph:'Paste your browser cookies here (cookies.txt) — for sites that need login',cookies_hint:'Cookies are sent to the server once for this fetch only and deleted right after. On a computer: install the "Get cookies.txt LOCALLY" extension and export that site cookies.',wh_from:'Audio language in the video',wh_auto:'Auto (detect language)',wh_to:'Translate to',wh_auto_tr:'Auto-translate after transcription',wh_go:'Start: transcribe & translate',wh_done_open:'Open in editor ▶',set_title:'Settings ⚙️',set_ui:'Website interface',ui_lang:'Interface language',ui_theme:'Theme',th_dark:'Dark',th_light:'Light',set_style:'Subtitle style on video',font_family:'Font',font_size:'Size',font_color:'Color',bg_opacity:'Background opacity',pos:'Position',pos_bottom:'Bottom',pos_top:'Top',line_height:'Line spacing',bold:'Bold',sp_cine:'Cinematic',sp_min:'Minimal',sp_bold:'Bold clear',sp_soft:'Soft',style_hint:'Settings apply instantly to the editor preview and are used in ASS export.',set_qc:'Quality guidelines (QC)',qc_maxlines:'Max lines per subtitle',qc_maxchars:'Max characters per line',qc_cps:'Target reading speed (char/s)',qc_mindur:'Minimum duration (sec)',qc_maxdur:'Maximum duration (sec)',save_settings:'Save settings',admin_title:'Admin dashboard',admin_sub:'System status and provider configuration — read live from the server (keys never appear in the frontend).',providers:'Translation & service providers',refresh2:'Refresh status',admin_hint:'To enable OpenAI/Gemini/DeepL/Stripe: add the keys to the `.env` file next to the server and restart it — see README and .env.example.'}
};
function t(key){ return (I18N[state.lang] && I18N[state.lang][key]) || I18N.ar[key] || key; }

/* ================= state ================= */
const DEFAULT_SETTINGS = {
  lang:'ar', theme:'dark',
  style:{font:'Noto Sans Arabic', size:38, color:'#ffffff', bgOpacity:0, position:'bottom', bold:true, lineHeight:1.7},
  qc:{maxLines:2, maxChars:42, cps:17, minDur:1, maxDur:7}
};
let state = {
  lang:'ar', theme:'dark', settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
  user:null, project:null, serverProjects:[], pendingEpisodes:[], draftGlossary:[],
  selIdx:0, job:{running:false, cancel:false}, notifications:[],
  assistText:'', assistAction:'', saveTimer:null
};
try {
  const saved = JSON.parse(localStorage.getItem('ct_settings') || 'null');
  if (saved) state.settings = {...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), ...saved,
    style:{...DEFAULT_SETTINGS.style, ...(saved.style||{})}, qc:{...DEFAULT_SETTINGS.qc, ...(saved.qc||{})}};
  state.lang = state.settings.lang || 'ar';
  state.theme = state.settings.theme || 'dark';
  if (state.settings.style && state.settings.style.bgOpacity === 62) state.settings.style.bgOpacity = 0;
} catch(e){}

/* ================= helpers ================= */
function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(()=>el.classList.remove('show'), 3200);
}
function notify(msg){ state.notifications.unshift({msg, at:new Date()}); }
function fillSelect(el, def, withAuto){
  if (!el) return;
  el.innerHTML = '';
  if (withAuto){
    const o = document.createElement('option'); o.value = 'auto';
    o.textContent = isAr() ? '🌐 اكتشاف تلقائي للغة' : '🌐 Auto-detect language'; el.appendChild(o);
  }
  for (const [c, ar, native] of LANGS){
    const o = document.createElement('option'); o.value = c;
    o.textContent = native === ar ? ar : `${ar} (${native})`; el.appendChild(o);
  }
  if (def) el.value = def;
}
async function apiPost(path, body){
  const res = await fetch(path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
  return data;
}
async function apiGet(path){
  const res = await fetch(path);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
  return data;
}
async function translateAPI(text, source, target, opts = {}){
  const payload = {text, source, target};
  if (opts.provider) payload.provider = opts.provider;
  if (opts.context) payload.context = opts.context;
  if (opts.style) payload.style = opts.style;
  if (opts.glossary && opts.glossary.length) payload.glossary = opts.glossary;
  return apiPost('/api/translate', payload);
}
function downloadBlob(filename, blob){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{ a.remove(); URL.revokeObjectURL(url); }, 15000);
}
function downloadText(filename, content){
  downloadBlob(filename, new Blob([content], {type:'text/plain;charset=utf-8'}));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* time utils */
function msToSrtTime(ms){
  ms = Math.max(0, Math.round(ms));
  const p2 = n => String(n).padStart(2,'0');
  return `${p2(Math.floor(ms/3600000))}:${p2(Math.floor(ms%3600000/60000))}:${p2(Math.floor(ms%60000/1000))},${String(ms%1000).padStart(3,'0')}`;
}
function msToInputTime(ms){ return msToSrtTime(ms).replace(',', '.'); }
function parseTimeInput(str){
  if (str === null || str === undefined) return null;
  str = String(str).trim().replace(',', '.');
  if (!str) return null;
  if (/^\d+(\.\d+)?$/.test(str)) return Math.round(parseFloat(str) * 1000);
  const m = str.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\.(\d{1,3})$/);
  if (!m) return null;
  const frac = (m[4] + '000').slice(0,3);
  return (((+m[1] || 0)*60 + +m[2])*60 + +m[3]) * 1000 + +frac;
}
function fmtAssTime(ms){
  let totalCs = Math.round(Math.max(0, ms) / 10);
  const cs = totalCs % 100; totalCs = Math.floor(totalCs/100);
  const s = totalCs % 60, m = Math.floor(totalCs/60) % 60, h = Math.floor(totalCs/3600);
  const p2 = n => String(n).padStart(2,'0');
  return `${h}:${p2(m)}:${p2(s)}.${p2(cs)}`;
}
function escapeXml(s){
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function stripTags(s){
  return String(s ?? '').replace(/<[^>]*>/g, '').replace(/\{[^}]*\}/g, '').replace(/\\N/g, '\n').replace(/\\h/g, ' ').trim();
}

/* ================= subtitle parse / build ================= */
function srtTimeToMs(h,m,s,ms){ return ((+h*60 + +m)*60 + +s)*1000 + +ms; }
function parseSrtLike(text){
  const blocks = text.replace(/\r\n/g,'\n').split(/\n\s*\n/);
  const cues = [];
  for (const b of blocks){
    const lines = b.split('\n');
    const ti = lines.findIndex(l => l.includes('-->'));
    if (ti < 0) continue;
    const m = lines[ti].match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) continue;
    const txt = lines.slice(ti+1).join('\n').trim();
    cues.push({start: srtTimeToMs(m[1],m[2],m[3],m[4]), end: srtTimeToMs(m[5],m[6],m[7],m[8]), text: txt, translated:''});
  }
  return cues;
}
function parseAss(text){
  const lines = text.replace(/\r\n/g,'\n').split('\n');
  let fmt = null; const cues = [];
  for (const line of lines){
    const t = line.trim();
    if (t.toLowerCase().startsWith('format:') && t.toLowerCase().includes('dialogue') === false && fmt === null && cues.length === 0){
      const cols = t.slice(7).split(',').map(x => x.trim().toLowerCase());
      if (cols.includes('start') && cols.includes('text')) fmt = cols;
    } else if (t.toLowerCase().startsWith('dialogue:')){
      const body = t.slice(9);
      const cols = fmt || ['layer','start','end','style','name','marginl','marginr','marginv','effect','text'];
      const si = cols.indexOf('start'), ei = cols.indexOf('end'), ti = cols.indexOf('text');
      const parts = body.split(',');
      const get = i => (parts[i] ?? '').trim();
      const parseT = v => { const m = v.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
        return m ? ((+m[1]*60 + +m[2])*60 + +m[3])*1000 + (+m[4])*10 : 0; };
      const rawText = ti >= 0 ? parts.slice(ti).join(',') : parts.join(',');
      cues.push({start: parseT(get(si)), end: parseT(get(ei)), text: stripTags(rawText), translated:''});
    }
  }
  return cues;
}
function parseSubtitles(text, filename = ''){
  const ext = (filename.split('.').pop() || '').toLowerCase();
  if (ext === 'ass' || ext === 'ssa') return parseAss(text);
  if (ext === 'vtt' || ext === 'srt') return parseSrtLike(text);
  if (ext === 'txt'){
    const c = parseSrtLike(text);
    if (c.length) return c;
    const lines = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    return lines.map((line, i) => ({start: i*3000, end: i*3000+2600, text: line, translated:''}));
  }
  return parseSrtLike(text);
}
function cueTextForMode(cue, mode){
  if (mode === 'original') return cue.text || '';
  if (mode === 'bilingual') return [cue.text, cue.translated].filter(Boolean).join('\n');
  return cue.translated || cue.text || '';
}
function buildExport(cues, format, mode){
  const clean = c => stripTags(cueTextForMode(c, mode));
  if (format === 'srt'){
    return cues.map((c,i) => `${i+1}\n${msToSrtTime(c.start)} --> ${msToSrtTime(c.end)}\n${clean(c)}`).join('\n\n') + '\n';
  }
  if (format === 'vtt'){
    return 'WEBVTT\n\n' + cues.map(c => `${msToSrtTime(c.start).replace(',', '.')} --> ${msToSrtTime(c.end).replace(',', '.')}\n${clean(c)}`).join('\n\n') + '\n';
  }
  if (format === 'ass' || format === 'ssa'){
    const st = state.settings.style;
    const hex = (st.color || '#ffffff').replace('#','');
    const primary = `&H00${hex.slice(4,6)}${hex.slice(2,4)}${hex.slice(0,2)}`.toUpperCase();
    const backAlpha = Math.round(255 * (1 - (st.bgOpacity||0)/100)).toString(16).padStart(2,'0').toUpperCase();
    const back = `&H${backAlpha}000000`;
    const fontName = st.font || 'Noto Sans Arabic';
    const assText = c => clean(c).replace(/\n/g, '\\N');
    const head = `[Script Info]\nTitle: ${state.project ? state.project.name : 'Subtitles'}\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,${fontName},${st.size},${primary},${primary},&H80000000,${back},${st.bold ? -1 : 0},0,0,0,100,100,0,0,1,2,1,2,20,20,${st.position === 'top' ? 30 : 52},1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
    return head + cues.map(c => `Dialogue: 0,${fmtAssTime(c.start)},${fmtAssTime(c.end)},Default,,0,0,0,,${assText(c)}`).join('\n') + '\n';
  }
  if (format === 'txt'){
    return cues.map(c => `[${msToSrtTime(c.start)}] ${clean(c).replace(/\n/g,' ')}`).join('\n') + '\n';
  }
  if (format === 'ttml'){
    const ps = cues.map(c => `    <p begin="${msToSrtTime(c.start).replace(',', '.')}" end="${msToSrtTime(c.end).replace(',', '.')}">${escapeXml(clean(c)).replace(/\n/g,'<br/>')}</p>`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<tt xmlns="http://www.w3.org/ns/ttml" xml:lang="${state.project?.target || 'en'}"><body><div>\n${ps}\n</div></body></tt>\n`;
  }
  if (format === 'json'){
    return JSON.stringify({title: state.project?.name || '', cues: cues.map(c => ({start:c.start, end:c.end, original:c.text||'', translated:c.translated||'', text:cueTextForMode(c, mode)}))}, null, 2);
  }
  if (format === 'csv'){
    const q = v => '"' + String(v ?? '').replace(/"/g,'""').replace(/\n/g,' ') + '"';
    return 'index,start_ms,end_ms,start,end,original,translated\n' + cues.map((c,i) =>
      [i+1, c.start, c.end, msToSrtTime(c.start), msToSrtTime(c.end), q(c.text), q(c.translated)].join(',')).join('\n') + '\n';
  }
  return '';
}

/* ================= project model ================= */
let epSeq = 1;
function newEpisode(name, cues){
  return {id: 'ep' + Date.now() + '_' + (epSeq++), name, cues};
}
function currentEpisode(){
  if (!state.project || !state.project.episodes?.length) return null;
  const i = Math.min(state.project.epIndex || 0, state.project.episodes.length - 1);
  state.project.epIndex = i;
  return state.project.episodes[i];
}
function currentCues(){ const e = currentEpisode(); return e ? e.cues : []; }
function normalizeProject(p, meta = {}){
  p = p || {};
  return {
    id: meta.id || p.id || null, serverId: meta.id || p.serverId || null,
    name: meta.name || p.name || (isAr() ? 'مشروع بدون عنوان' : 'Untitled project'),
    source: meta.source_lang || p.source || 'auto',
    target: meta.target_lang || p.target || 'ar',
    preset: meta.preset || p.preset || 'cinematic',
    arabicVariant: p.arabicVariant || 'msa',
    glossary: Array.isArray(p.glossary) ? p.glossary : [],
    episodes: (p.episodes || []).map(e => ({id: e.id || ('ep'+Math.random()), name: e.name || 'Episode', mediaUrl: e.mediaUrl || '', mediaName: e.mediaName || '', cues: (e.cues||[]).map(c => ({start:+c.start||0, end:+c.end||(+c.start||0)+2000, text:c.text||'', translated:c.translated||''}))})),
    epIndex: p.epIndex || 0,
    versions: Array.isArray(p.versions) ? p.versions : []
  };
}
function projectStats(p){
  let cues = 0, translated = 0, ms = 0;
  for (const ep of (p?.episodes || [])) for (const c of ep.cues){
    cues++; if ((c.translated||'').trim()) translated++;
    ms += Math.max(0, (c.end||0) - (c.start||0));
  }
  return {cues, translated, minutes: Math.round(ms/600)/100};
}
async function saveProject(manual = false){
  renderEpSelect();
  if (!state.project) return;
  const st = $('saveStatus'); if (st) st.textContent = isAr() ? 'جاري الحفظ…' : 'Saving…';
  try {
    if (state.user){
      const payload = {name: state.project.name, source: state.project.source, target: state.project.target, preset: state.project.preset, data: state.project};
      if (state.project.serverId){
        const r = await fetch('/api/projects/' + state.project.serverId, {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)});
        if (!r.ok) throw new Error('save failed');
      } else {
        const r = await apiPost('/api/projects', payload);
        state.project.serverId = r.id; state.project.id = r.id;
      }
      loadProjectsList();
    } else {
      localStorage.setItem('ct_demo_project', JSON.stringify(state.project));
    }
    if (st) st.textContent = (isAr()?'تم الحفظ ':'Saved ') + new Date().toLocaleTimeString(isAr()?'ar-EG':'en-US', {hour:'2-digit', minute:'2-digit'});
    if (manual) toast(isAr() ? 'تم حفظ المشروع ✅' : 'Project saved ✅');
  } catch(e){
    if (st) st.textContent = isAr() ? 'تعذّر الحفظ' : 'Save failed';
    if (manual) toast(L('تعذّر الحفظ: ', 'Save failed: ') + e.message);
  }
}
function scheduleSave(){ clearTimeout(state.saveTimer); state.saveTimer = setTimeout(() => saveProject(false), 900); }

/* history (undo/redo) */
let undoStack = [], redoStack = [], preEditSnap = null;
function snap(){ return JSON.stringify(currentCues()); }
function pushHistory(){ undoStack.push(snap()); if (undoStack.length > 60) undoStack.shift(); redoStack = []; }
function pushHistoryValue(v){ if (v !== null && v !== undefined){ undoStack.push(v); redoStack = []; } }
function restoreSnap(s){
  const ep = currentEpisode(); if (!ep) return;
  ep.cues = JSON.parse(s);
  state.selIdx = Math.min(state.selIdx, Math.max(0, ep.cues.length - 1));
  afterCuesChanged(false);
}
function doUndo(){ if (!undoStack.length){ toast(L('لا شيء للتراجع عنه','Nothing to undo')); return; } redoStack.push(snap()); restoreSnap(undoStack.pop()); }
function doRedo(){ if (!redoStack.length){ toast(L('لا شيء للإعادة','Nothing to redo')); return; } undoStack.push(snap()); restoreSnap(redoStack.pop()); }

/* ================= QC ================= */
function analyzeCue(cue, idx, cues){
  const qc = state.settings.qc; const w = [];
  const orig = (cue.text||'').trim(), trans = (cue.translated||'').trim();
  const dur = (cue.end - cue.start) / 1000;
  if (!orig) w.push({level:'crit', code:'empty_orig'});
  if (!trans) w.push({level:'crit', code:'empty_trans'});
  else {
    const lines = trans.split('\n');
    if (lines.length > qc.maxLines) w.push({level:'warn', code:'many_lines', val:lines.length});
    const longLine = lines.find(l => l.length > qc.maxChars);
    if (longLine) w.push({level:'warn', code:'long_line', val:longLine.length});
    if (orig && trans === orig && orig.length > 3) w.push({level:'warn', code:'untranslated'});
    if (dur > 0){
      const cps = trans.length / dur;
      if (cps > qc.cps) w.push({level:'warn', code:'high_cps', val:Math.round(cps)});
    }
  }
  if (dur < qc.minDur) w.push({level:'warn', code:'short_dur', val:dur.toFixed(1)});
  if (dur > qc.maxDur) w.push({level:'warn', code:'long_dur', val:Math.round(dur)});
  const prev = cues[idx-1], next = cues[idx+1];
  if ((prev && cue.start < prev.end) || (next && cue.end > next.start)) w.push({level:'crit', code:'overlap'});
  return w;
}
function qcMsg(w){
  const ar = {empty_orig:'النص الأصلي فارغ', empty_trans:'غير مترجمة بعد', many_lines:`أسطر زائدة (${w.val})`, long_line:`سطر طويل (${w.val} حرف)`, untranslated:'تبدو غير مترجمة (مطابقة للأصل)', high_cps:`سرعة قراءة عالية (${w.val} حرف/ث)`, short_dur:`مدة قصيرة (${w.val}ث)`, long_dur:`مدة طويلة (${w.val}ث)`, overlap:'تداخل مع جملة مجاورة'};
  const en = {empty_orig:'Original text is empty', empty_trans:'Not translated yet', many_lines:`Too many lines (${w.val})`, long_line:`Long line (${w.val} chars)`, untranslated:'Looks untranslated (same as original)', high_cps:`High reading speed (${w.val} char/s)`, short_dur:`Too short (${w.val}s)`, long_dur:`Too long (${w.val}s)`, overlap:'Overlaps a neighbouring line'};
  return (isAr() ? ar : en)[w.code] || w.code;
}
function cueCps(cue){
  const dur = (cue.end - cue.start)/1000;
  const txt = (cue.translated || '').trim();
  return dur > 0 && txt ? Math.round(txt.length/dur) : 0;
}
function ruleFixLocal(text){
  let t = String(text || '').replace(/\s+/g,' ').trim();
  t = t.replace(/\s+([،,.!؟?;:])/g, '$1').replace(/([،,.!؟?;:])([^\s])/g, '$1 $2');
  t = t.replace(/\b(\w+)( \1\b)+/gi, '$1');
  if (t && t[0] === t[0].toLowerCase()) t = t[0].toUpperCase() + t.slice(1);
  return t;
}
function wrapText(text, maxChars){
  const words = String(text).replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
  const lines = []; let cur = '';
  for (let w of words){
    while (w.length > maxChars){ if (cur){ lines.push(cur); cur=''; } lines.push(w.slice(0,maxChars)); w = w.slice(maxChars); }
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function fixOverlaps(cues){
  let n = 0;
  for (let i=0;i<cues.length-1;i++){
    if (cues[i].end > cues[i+1].start - 40){
      cues[i].end = Math.max(cues[i].start + 100, cues[i+1].start - 40); n++;
    }
  }
  return n;
}
function renderQC(){
  const cues = currentCues(); const qc = state.settings.qc;
  $('guidelinesText').textContent = L(`الحد: ${qc.maxLines} سطر · ${qc.maxChars} حرف/سطر · ${qc.cps} حرف/ث · ${qc.minDur}–${qc.maxDur} ث`,
    `Limits: ${qc.maxLines} lines · ${qc.maxChars} chars/line · ${qc.cps} char/s · ${qc.minDur}–${qc.maxDur}s`);
  if (!cues.length){ $('qcScore').textContent = '—'; $('qcList').innerHTML = ''; return; }
  let bad = 0; const items = [];
  cues.forEach((c,i) => {
    const w = analyzeCue(c, i, cues);
    if (w.length) bad++;
    w.forEach(x => { if (items.length < 14) items.push(`<div class="qc-item ${x.level==='crit'?'crit':''}">#${i+1} — ${esc(qcMsg(x))}</div>`); });
  });
  const score = Math.round((cues.length-bad)/cues.length*100);
  const sc = $('qcScore'); sc.textContent = score + '%'; sc.classList.toggle('bad', score < 70);
  $('qcList').innerHTML = items.length ? items.join('') :
    `<div class="qc-item">✅ ${L('لا توجد مشكلات مكتشفة في الجمل الحالية','No issues found in the current lines')}</div>`;
}

/* ================= glossary ================= */
function renderGloss(){
  const g = state.draftGlossary;
  $('glossList').innerHTML = g.length ? g.map((t,i) =>
    `<div class="gloss-item"><span>${esc(t.s)} ← <b>${esc(t.t)}</b></span><button data-del-gloss="${i}" title="حذف">✕</button></div>`).join('')
    : `<p class="hint">${L('لا توجد مصطلحات بعد — أضف أسماء الشخصيات والمصطلحات الثابتة.','No terms yet — add character names and fixed terms.')}</p>`;
}
function applyGlossary(cue){
  if (!state.project) return;
  for (const g of state.project.glossary || []){
    if (g.s && cue.text.toLowerCase().includes(g.s.toLowerCase()) && cue.translated.includes(g.s)){
      cue.translated = cue.translated.split(g.s).join(g.t);
    }
  }
}

/* ================= translation engine (frontend) ================= */
function buildContext(ep, idx){
  const ctx = [];
  const prev = ep.cues[idx-1], next = ep.cues[idx+1];
  if (prev) ctx.push({role:'previous', text:prev.text, translated:prev.translated||''});
  if (prev && ep.cues[idx-2]) ctx.push({role:'earlier', text:ep.cues[idx-2].text, translated:ep.cues[idx-2].translated||''});
  if (next) ctx.push({role:'next', text:next.text, translated:''});
  return ctx;
}
function setJobUI(running, text, pct){
  $('transProgressWrap').classList.toggle('hidden', !running && pct === 0);
  if (pct !== undefined) $('transProgressBar').style.width = pct + '%';
  if (text !== undefined) $('transProgressText').textContent = text;
  $('activeJobText').textContent = text || (isAr() ? 'لا توجد مهام جارية الآن.' : 'No active jobs right now.');
  $('btnCancelJob').classList.toggle('hidden', !running);
}
async function translateCue(ep, idx){
  const cue = ep.cues[idx];
  const plain = (cue.text||'').replace(/\n/g,' ').trim();
  if (!plain){ cue.translated = ''; return true; }
  const styleLabel = ($('pPreset')?.value || state.project?.preset || 'cinematic') + (state.project?.arabicVariant && state.project.target === 'ar' ? ' / Arabic variant: ' + state.project.arabicVariant : '');
  const doCall = () => translateAPI(plain, state.project.source, state.project.target, {
    context: buildContext(ep, idx), style: styleLabel, glossary: state.project.glossary || []});
  try {
    const r = await doCall(); cue.translated = r.translated; applyGlossary(cue); return true;
  } catch(e){
    try { await sleep(700); const r = await doCall(); cue.translated = r.translated; applyGlossary(cue); return true; }
    catch(e2){ cue.translated = ''; return false; }
  }
}
const TRANSLATE_CONCURRENCY = 4;
async function translateCuesPool(ep, indices, onStep, isCancelled){
  const batches = [];
  let cur = [], curChars = 0;
  for (const i of indices){
    const len = (ep.cues[i].text || '').length + 1;
    if (cur.length && (cur.length >= 6 || curChars + len > 1800)){ batches.push(cur); cur = []; curChars = 0; }
    cur.push(i); curChars += len;
  }
  if (cur.length) batches.push(cur);
  let okN = 0, failN = 0, doneN = 0;
  const step = () => { if (onStep) onStep(doneN, okN, failN); };
  async function oneBatch(batch){
    const texts = batch.map(i => (ep.cues[i].text || '').replace(/\n/g, ' ').trim());
    let results = batch.map(() => '');
    try {
      const r = await apiPost('/api/translate-batch', {texts, source: state.project.source, target: state.project.target});
      if (Array.isArray(r.translated)) results = r.translated;
    } catch(e){ /* fall through to per-cue translation below */ }
    for (let k = 0; k < batch.length; k++){
      const cue = ep.cues[batch[k]];
      const res = (results[k] || '').trim();
      if (res){ cue.translated = results[k]; applyGlossary(cue); okN++; }
      else if (!texts[k]){ cue.translated = ''; okN++; }
      else { (await translateCue(ep, batch[k])) ? okN++ : failN++; }
      doneN++; step();
    }
  }
  let next = 0;
  async function worker(){
    while (next < batches.length){
      const batch = batches[next++];
      if (isCancelled && isCancelled()){ failN += batch.length; doneN += batch.length; step(); continue; }
      await oneBatch(batch);
    }
  }
  await Promise.all(Array.from({length: Math.min(2, Math.max(1, batches.length))}, worker));
  return {okN, failN};
}
async function translateProjectEpisodes({resume = false} = {}){
  if (!state.project || !state.project.episodes.length){ toast(L('لا توجد حلقات للترجمة بعد','No episodes to translate yet')); return; }
  state.job = {running:true, cancel:false};
  $('btnCreateProject').disabled = true;
  const total = state.project.episodes.reduce((a,e) => a + e.cues.length, 0);
  let done = 0, failed = 0;
  const isCurrentEp = ep => ep === currentEpisode();
  for (const ep of state.project.episodes){
    const todo = [];
    ep.cues.forEach((c, i) => { if (resume && c.translated?.trim()) done++; else todo.push(i); });
    if (state.job.cancel) break;
    const base = done;
    const rr = await translateCuesPool(ep, todo, (n) => {
      const cur = base + n;
      const pct = Math.round(cur/Math.max(1,total)*100);
      setJobUI(true, `${ep.name}: ${cur}/${total} (${pct}%)`, pct);
      if (isCurrentEp(ep) && cur % 5 === 0){ renderCueListEd(); renderQC(); }
    }, () => state.job.cancel);
    done = base + rr.okN + rr.failN; failed += rr.failN;
    if (isCurrentEp(ep)){ renderCueListEd(); renderQC(); }
    if (state.job.cancel) break;
  }
  state.job.running = false;
  $('btnCreateProject').disabled = false;
  $('btnResumeJob').classList.toggle('hidden', !state.job.cancel);
  if (state.job.cancel){
    setJobUI(false, L('⏸ توقفت الترجمة — يمكنك الاستكمال لاحقًا','⏸ Translation paused — you can resume later'), Math.round(done/Math.max(1,total)*100));
    toast(L('توقفت الترجمة — الاستكمال متاح من زر «استكمال»','Translation paused — use Resume'));
  } else {
    setJobUI(false, failed ? L(`✅ اكتملت مع ${failed} جملة فاشلة`,'✅ Finished with some failed lines') : L('✅ اكتملت ترجمة كل الجمل','✅ All lines translated'), 100);
    toast(failed ? L(`اكتملت مع ${failed} خطأ`,'Finished with errors') : L('تمت ترجمة المشروع كله 🎉','Project fully translated 🎉'));
    notify(L('اكتملت ترجمة مشروع','Translation finished'));
    $('btnResumeJob').classList.add('hidden');
  }
  afterCuesChanged(true);
  saveProject(false);
  renderDashboard();
}

/* ================= views / navigation ================= */
function showView(name){
  for (const v of ['home','auth','app']){
    const el = $('view' + v.charAt(0).toUpperCase() + v.slice(1));
    if (el) el.classList.toggle('hidden', v !== name);
  }
  window.scrollTo({top:0});
  if (name === 'app'){ applySubtitleStyle(); renderDashboard(); }
}
function switchPage(name){
  document.querySelectorAll('.side-btn[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === name));
  document.querySelectorAll('.app-page').forEach(p => p.classList.toggle('active', p.dataset.pagePanel === name));
  document.querySelector('.side-btn.active')?.scrollIntoView({behavior: 'smooth', inline: 'center', block: 'nearest'});
  if (name === 'editor'){ onEnterEditor(); }
  if (name === 'dashboard'){ renderDashboard(); }
  if (name === 'admin'){ loadAdmin(); }
}
document.querySelectorAll('.side-btn[data-page]').forEach(b => b.addEventListener('click', () => switchPage(b.dataset.page)));
document.querySelectorAll('[data-nav-home]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); showView('home'); }));
document.querySelectorAll('[data-nav="home"]').forEach(a => a.addEventListener('click', e => {
  if ($('viewHome').classList.contains('hidden')){
    e.preventDefault(); showView('home');
    const id = a.getAttribute('href');
    setTimeout(() => { const t = document.querySelector(id); if (t) t.scrollIntoView({behavior:'smooth'}); }, 60);
  }
}));
$('btnCollapse').addEventListener('click', () => $('appShell').classList.toggle('collapsed'));
$('btnSideHome').addEventListener('click', () => showView('home'));

/* ================= theme & language ================= */
function applyTheme(){
  document.documentElement.dataset.theme = state.theme;
  $('btnTheme').textContent = state.theme === 'dark' ? '☀️' : '🌙';
  const sel = $('setTheme'); if (sel) sel.value = state.theme;
}
function applyLang(){
  document.documentElement.lang = state.lang;
  document.documentElement.dir = isAr() ? 'rtl' : 'ltr';
  document.title = isAr() ? 'سينما الترجمة | ترجمة فيديوهات وملفات SRT' : 'Cinema Translate | Film & Subtitle Translation';
  $('btnLang').textContent = isAr() ? 'EN' : 'عربي';
  const sel = $('setLang'); if (sel) sel.value = state.lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n; const v = t(k); if (v && v !== k) el.textContent = v;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const k = el.dataset.i18nPh; const v = t(k); if (v && v !== k) el.placeholder = v;
  });
  // refresh dynamic lists in the new language
  renderGloss(); renderEpList(); renderDashboard(false);
  if (state.project){ renderCueListEd(); fillEditorForm(); renderQC(); updateContextBox(); }
}
function persistSettings(){
  state.settings.lang = state.lang; state.settings.theme = state.theme;
  localStorage.setItem('ct_settings', JSON.stringify(state.settings));
}
$('btnTheme').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; applyTheme(); persistSettings(); });
$('btnLang').addEventListener('click', () => { state.lang = isAr() ? 'en' : 'ar'; applyLang(); persistSettings(); toast(isAr() ? 'تم التبديل إلى العربية' : 'Switched to English'); });

/* ================= auth ================= */
let authTab = 'login';
function setAuthTab(name){
  authTab = name;
  document.querySelectorAll('[data-auth-tab]').forEach(b => b.classList.toggle('active', b.dataset.authTab === name));
  $('formLogin').classList.toggle('hidden', name !== 'login');
  $('formRegister').classList.toggle('hidden', name !== 'register');
  $('formForgot').classList.toggle('hidden', name !== 'forgot');
  if (name !== 'forgot'){ $('forgotStep1').classList.remove('hidden'); $('forgotStep2').classList.add('hidden'); }
}
document.querySelectorAll('[data-auth-tab]').forEach(b => b.addEventListener('click', () => setAuthTab(b.dataset.authTab)));
function openAuth(tab = 'login'){ setAuthTab(tab); showView('auth'); }
$('btnSignin').addEventListener('click', () => openAuth('login'));
$('btnRegister').addEventListener('click', () => openAuth('register'));

function updateAuthUI(){
  const u = state.user;
  $('authButtons').classList.toggle('hidden', !!u);
  $('userChip').classList.toggle('hidden', !u);
  if (u){
    $('userAvatar').textContent = (u.name || u.email || '?').trim().charAt(0).toUpperCase();
    $('userEmailNav').textContent = u.email;
    $('sideAvatar').textContent = (u.name || '?').trim().charAt(0).toUpperCase();
    $('sideUserEmail').textContent = u.email;
    $('sideAdminBtn').classList.toggle('hidden', u.role !== 'admin');
  } else {
    $('sideAvatar').textContent = '؟';
    $('sideUserEmail').textContent = isAr() ? 'ضيف' : 'Guest';
    $('sideAdminBtn').classList.add('hidden');
  }
}
async function onAuthSuccess(user){
  state.user = user; updateAuthUI();
  await loadProjectsList();
  showView('app'); switchPage('dashboard');
  toast(L('أهلاً بك، ' + (user.name || '') + ' 👋', 'Welcome, ' + (user.name || '') + ' 👋'));
  notify(L('تم تسجيل الدخول','Signed in'));
}
$('formLogin').addEventListener('submit', async e => {
  e.preventDefault(); $('loginErr').textContent = '';
  try {
    const r = await apiPost('/api/auth/login', {email: $('liEmail').value.trim(), password: $('liPass').value});
    onAuthSuccess(r.user);
  } catch(err){ $('loginErr').textContent = err.message; }
});
$('formRegister').addEventListener('submit', async e => {
  e.preventDefault(); $('regErr').textContent = '';
  try {
    const r = await apiPost('/api/auth/register', {name: $('rgName').value.trim(), email: $('rgEmail').value.trim(), password: $('rgPass').value});
    onAuthSuccess(r.user);
  } catch(err){ $('regErr').textContent = err.message; }
});
$('forgotStep1').addEventListener('submit', async e => {
  e.preventDefault(); $('forgotErr').textContent = '';
  try {
    const r = await apiPost('/api/auth/forgot', {email: $('fgEmail').value.trim()});
    $('forgotStep1').classList.add('hidden'); $('forgotStep2').classList.remove('hidden');
    $('forgotHint').textContent = r.dev_code
      ? L(`كود الاستعادة التجريبي (وضع التطوير): ${r.dev_code}`, `Dev reset code: ${r.dev_code}`)
      : L('لو البريد مسجل، سيصلك كود الاستعادة على بريدك.','If the email exists, a reset code was sent to it.');
  } catch(err){ $('forgotErr').textContent = err.message; }
});
$('forgotStep2').addEventListener('submit', async e => {
  e.preventDefault(); $('forgotErr').textContent = '';
  try {
    await apiPost('/api/auth/reset', {email: $('fgEmail').value.trim(), code: $('fgCode').value.trim(), new_password: $('fgPass').value});
    toast(L('تم تعيين كلمة المرور الجديدة ✅ سجل الدخول الآن','New password set ✅ — sign in now'));
    setAuthTab('login');
  } catch(err){ $('forgotErr').textContent = err.message; }
});
async function doLogout(){
  try { await apiPost('/api/auth/logout', {}); } catch(e){}
  state.user = null; state.serverProjects = []; updateAuthUI(); renderDashboard();
  showView('home'); toast(L('تم تسجيل الخروج','Signed out'));
}
$('btnLogoutNav').addEventListener('click', doLogout);
$('btnLogoutSide').addEventListener('click', doLogout);
$('btnGuestAuth').addEventListener('click', async () => {
  state.user = null; updateAuthUI();
  await ensureDemoProject();
  showView('app'); switchPage('dashboard');
});
$('btnNavDashboard').addEventListener('click', () => { showView('app'); switchPage('dashboard'); });

/* ================= dashboard & projects ================= */
async function loadProjectsList(){
  if (!state.user){ state.serverProjects = []; renderDashboard(false); return; }
  try {
    const r = await apiGet('/api/projects');
    state.serverProjects = r.projects || [];
  } catch(e){ state.serverProjects = []; }
  renderDashboard(false);
}
$('btnRefreshProjects').addEventListener('click', () => loadProjectsList());
function renderDashboard(recalc = true){
  const u = state.user;
  $('dashWelcome').textContent = u ? `${L('أهلاً بك،','Welcome,')} ${u.name || u.email} 👋` : t('dash_welcome');
  let projects = 0, cues = 0, minutes = 0, bytes = 0;
  if (u){
    projects = state.serverProjects.length;
    cues = state.serverProjects.reduce((a,p) => a + (p.translated_count || 0), 0);
    minutes = state.serverProjects.reduce((a,p) => a + (p.minutes || 0), 0);
  } else if (state.project){
    const st = projectStats(state.project);
    projects = 1; cues = st.translated; minutes = st.minutes;
  }
  if (state.project) bytes = JSON.stringify(state.project).length;
  $('statProjects').textContent = projects;
  $('statCues').textContent = cues;
  $('statMinutes').textContent = minutes;
  $('statStorage').textContent = bytes > 1048576 ? (bytes/1048576).toFixed(1) + ' MB' : Math.max(0, Math.round(bytes/1024)) + ' KB';
  $('projListNote').textContent = u ? '' :
    L('أنت في وضع الضيف — المشروع التجريبي محفوظ في متصفحك فقط. سجل الدخول لحفظ مشاريعك على السيرفر.','You are in guest mode — the demo project is saved only in your browser. Sign in to save projects on the server.');
  const cards = [];
  if (u){
    for (const p of state.serverProjects){
      cards.push(`<div class="proj-item">
        <span class="p-ic">🎬</span>
        <div class="p-main"><b>${esc(p.name)}</b>
          <span class="p-meta">${esc(langName(p.target_lang))} · ${p.cue_count} ${L('جملة','lines')} · ${p.translated_count} ${L('مترجمة','translated')} · ${p.minutes} ${L('دقيقة','min')} · ${esc((p.updated_at||'').replace('T',' '))}</span></div>
        <button class="btn btn-dark btn-sm" data-open-server="${p.id}">${L('فتح','Open')}</button>
        <button class="btn btn-dark btn-sm danger" data-del-server="${p.id}">🗑</button></div>`);
    }
    if (!cards.length) cards.push(`<p class="hint">${L('لا توجد مشاريع بعد — ابدأ أول ترجمة من زر «ترجمة جديدة».','No projects yet — start your first translation.')}</p>`);
  } else if (state.project){
    const st = projectStats(state.project);
    cards.push(`<div class="proj-item">
      <span class="p-ic">🎬</span>
      <div class="p-main"><b>${esc(state.project.name)}</b>
        <span class="p-meta">${esc(langName(state.project.target))} · ${st.cues} ${L('جملة','lines')} · ${st.translated} ${L('مترجمة','translated')} · ${L('تجريبي (محلي)','Demo (local)')}</span></div>
      <button class="btn btn-dark btn-sm" data-open-demo="1">${L('فتح في المحرر','Open in editor')}</button></div>`);
  } else {
    cards.push(`<p class="hint">${L('لا توجد مشاريع بعد — جرّب العرض التجريبي أو ابدأ ترجمة جديدة.','No projects yet — try the free demo or start a new translation.')}</p>`);
  }
  $('projList').innerHTML = cards.join('');
}
$('projList').addEventListener('click', async e => {
  const openBtn = e.target.closest('[data-open-server]');
  const delBtn = e.target.closest('[data-del-server]');
  const demoBtn = e.target.closest('[data-open-demo]');
  if (demoBtn){ showView('app'); switchPage('editor'); }
  if (openBtn){
    try {
      const r = await apiGet('/api/projects/' + openBtn.dataset.openServer);
      const p = normalizeProject(r.project.data, r.project);
      p.serverId = r.project.id; p.id = r.project.id;
      setCurrentProject(p);
      showView('app'); switchPage('editor');
    } catch(err){ toast(err.message); }
  }
  if (delBtn){
    if (!confirm(L('حذف هذا المشروع نهائيًا؟','Delete this project permanently?'))) return;
    try {
      const res = await fetch('/api/projects/' + delBtn.dataset.delServer, {method:'DELETE'});
      if (!res.ok) throw new Error('delete failed');
      toast(L('تم حذف المشروع','Project deleted')); loadProjectsList();
    } catch(err){ toast(err.message); }
  }
});
$('btnNewTrans').addEventListener('click', () => switchPage('translator'));

/* ================= translator page ================= */
const SUB_EXTS = ['srt','vtt','ass','ssa','txt'];
function renderEpList(){
  const list = $('epList');
  const eps = state.pendingEpisodes.length ? state.pendingEpisodes : (state.project?.episodes || []);
  list.innerHTML = eps.map((e,i) => `
    <div class="ep-item"><span>🎞</span>
      <div class="ep-main"><b>${esc(e.name)}</b><small>${e.cues.length} ${L('جملة','lines')} · ${msToSrtTime(e.cues[0]?.start||0)} ← ${msToSrtTime(e.cues[e.cues.length-1]?.end||0)}</small></div>
      ${state.pendingEpisodes.length ? `<button class="btn btn-dark btn-sm danger" data-del-ep="${i}">✕</button>` : ''}
    </div>`).join('');
}
$('epList').addEventListener('click', e => {
  const b = e.target.closest('[data-del-ep]');
  if (b){ state.pendingEpisodes.splice(+b.dataset.delEp, 1); renderEpList(); }
});
async function fileToEpisode(file){
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!SUB_EXTS.includes(ext)){
    toast(L(`الصيغة .${ext} غير مدعومة كمصدر في هذه النسخة — جرّب SRT/VTT/ASS/TXT`,`Format .${ext} is not supported as source in this build — try SRT/VTT/ASS/TXT`));
    return null;
  }
  const cues = parseSubtitles(await file.text(), file.name);
  if (!cues.length){ toast(L('الملف فارغ أو بصيغة غير مفهومة','Empty or unrecognized file')); return null; }
  return newEpisode(file.name, cues);
}
async function handleSubtitleFiles(files){
  const eps = [];
  for (const f of files){
    const ep = await fileToEpisode(f);
    if (ep) eps.push(ep);
  }
  if (eps.length){
    state.pendingEpisodes.push(...eps);
    renderEpList();
    toast(L(`تم تحميل ${eps.length} ملف (${eps.reduce((a,e)=>a+e.cues.length,0)} جملة) ✅`,`Loaded ${eps.length} file(s)`));
  }
}
$('filesInput').addEventListener('change', e => { handleSubtitleFiles([...e.target.files]); e.target.value=''; });
['dragover','dragleave','drop'].forEach(ev => $('dropZone2').addEventListener(ev, e => {
  e.preventDefault(); $('dropZone2').classList.toggle('drag', ev === 'dragover');
  if (ev === 'drop') handleSubtitleFiles([...e.dataTransfer.files]);
}));
async function loadSampleEpisode(){
  const r = await fetch('/sample_en.srt');
  const cues = parseSrtLike(await r.text());
  return newEpisode('Documentary_Sample.en.srt', cues);
}
$('btnSampleSrt2').addEventListener('click', async () => {
  try {
    const ep = await loadSampleEpisode();
    state.pendingEpisodes = [ep]; renderEpList();
    toast(L('اتحمّل الملف التجريبي — اختار اللغات ثم «إنشاء المشروع» 🎬','Sample loaded — choose languages and create the project'));
  } catch(e){ toast(errMsg(e)); }
});
function errMsg(e){ return e?.message || String(e); }

$('btnAddGloss').addEventListener('click', () => {
  const s = $('glSrc').value.trim(), t = $('glTgt').value.trim();
  if (!s || !t){ toast(L('اكتب المصطلح وترجمته','Enter both term and translation')); return; }
  state.draftGlossary.push({s, t});
  if (state.project) state.project.glossary = state.draftGlossary;
  $('glSrc').value = ''; $('glTgt').value = ''; renderGloss(); scheduleSave();
});
$('glossList').addEventListener('click', e => {
  const b = e.target.closest('[data-del-gloss]');
  if (!b) return;
  state.draftGlossary.splice(+b.dataset.delGloss, 1);
  if (state.project) state.project.glossary = state.draftGlossary;
  renderGloss(); scheduleSave();
});

function setCurrentProject(p){
  state.project = p;
  state.draftGlossary = p.glossary || [];
  state.selIdx = 0;
  undoStack = []; redoStack = [];
  $('edProjectName').value = p.name;
  $('pName').value = p.name;
  $('pSource').value = p.source; $('pTarget').value = p.target;
  if ($('pPreset')) $('pPreset').value = p.preset;
  if ($('pArabicVariant')) $('pArabicVariant').value = p.arabicVariant || 'msa';
  state.pendingEpisodes = [];
  renderGloss(); renderEpList(); afterCuesChanged(true);
}
$('btnCreateProject').addEventListener('click', async () => {
  const eps = state.pendingEpisodes.length ? state.pendingEpisodes :
    (state.project && state.pendingEpisodes.length === 0 && $('pName').value === state.project.name ? state.project.episodes : []);
  if (!eps.length){ toast(L('ارفع ملف ترجمة واحدًا على الأقل أو حمّل الملف التجريبي','Upload at least one subtitle file or load the sample')); return; }
  const project = normalizeProject({
    name: $('pName').value.trim() || (isAr()?'مشروع جديد':'New project'),
    source: $('pSource').value, target: $('pTarget').value,
    preset: $('pPreset').value, arabicVariant: $('pArabicVariant').value,
    glossary: [...state.draftGlossary], episodes: eps, epIndex: 0,
  });
  setCurrentProject(project);
  if (state.user) await saveProject(false);
  else localStorage.setItem('ct_demo_project', JSON.stringify(project));
  toast(L('تم إنشاء المشروع ✅','Project created ✅'));
  if ($('chkAutoTranslate').checked){
    await translateProjectEpisodes({resume:false});
    switchPage('editor');
  } else {
    switchPage('editor');
  }
});
$('btnCancelJob').addEventListener('click', () => { state.job.cancel = true; });
$('btnResumeJob').addEventListener('click', () => translateProjectEpisodes({resume:true}));

/* ================= demo project ================= */
async function ensureDemoProject(){
  if (state.project) return state.project;
  try {
    const saved = JSON.parse(localStorage.getItem('ct_demo_project') || 'null');
    if (saved && saved.episodes?.length){ setCurrentProject(normalizeProject(saved)); return state.project; }
  } catch(e){}
  try {
    const ep = await loadSampleEpisode();
    const p = normalizeProject({name: isAr()?'الفيلم الوثائقي (تجريبي)':'Documentary (Sample)',
      source:'en', target:'ar', preset:'cinematic', glossary:[], episodes:[ep], epIndex:0});
    setCurrentProject(p);
    localStorage.setItem('ct_demo_project', JSON.stringify(p));
  } catch(e){ toast(errMsg(e)); }
  return state.project;
}

/* ================= landing interactions ================= */
$('btnStart').addEventListener('click', () => { showView('app'); switchPage('translator'); });
$('btnDemo').addEventListener('click', async () => {
  await ensureDemoProject();
  showView('app'); switchPage('editor');
  setSampleFilm(false);
  toast(L('وضع تجريبي: الفيلم والترجمة الإنجليزية محمّلين — ترجم من تبويب «ترجمة جديدة» أو من مساعد المحرر','Demo loaded: sample film + English subtitles — translate from New Translation or the editor assistant'));
});
document.querySelectorAll('.faq-q').forEach(q => q.addEventListener('click', () => q.parentElement.classList.toggle('open')));
$('heroDrop').addEventListener('click', () => $('heroFileInput').click());
async function handleHeroFile(file){
  const ep = await fileToEpisode(file);
  if (!ep) return;
  state.pendingEpisodes = [ep]; renderEpList();
  showView('app'); switchPage('translator');
  toast(L('اتحمّل الملف — اختار اللغات وابدأ 🎬','File loaded — pick languages and start'));
}
$('heroFileInput').addEventListener('change', e => { if (e.target.files[0]) handleHeroFile(e.target.files[0]); e.target.value=''; });
['dragover','dragleave','drop'].forEach(ev => $('heroDrop').addEventListener(ev, e => {
  e.preventDefault(); $('heroDrop').classList.toggle('drag', ev === 'dragover');
  if (ev === 'drop' && e.dataTransfer.files[0]) handleHeroFile(e.dataTransfer.files[0]);
}));
$('btnDemoTranslate').addEventListener('click', async () => {
  const btn = $('btnDemoTranslate'); btn.disabled = true;
  $('demoOutput').textContent = L('جاري الترجمة…','Translating…');
  try {
    const src = document.querySelector('.demo-orig').textContent.trim();
    const r = await translateAPI(src, 'en', $('demoTgt').value);
    $('demoOutput').textContent = r.translated;
    $('demoOutput').dir = (r.detected === 'ar' || $('demoTgt').value === 'ar') ? 'rtl' : 'ltr';
  } catch(e){ $('demoOutput').textContent = '⚠️ ' + e.message; }
  btn.disabled = false;
});
document.querySelectorAll('.plan-btn').forEach(b => b.addEventListener('click', () => {
  const plan = b.dataset.plan;
  if (plan === 'business'){ document.querySelector('#contact').scrollIntoView({behavior:'smooth'}); return; }
  if (plan === 'free'){ if (state.user){ showView('app'); switchPage('translator'); } else openAuth('register'); return; }
  openInfo(isAr() ? 'الدفع غير مهيأ بعد' : 'Payments not configured yet',
    isAr() ? `خطة ${plan}: الدفع عبر Stripe يُفعّل بعد إضافة STRIPE_SECRET_KEY في ملف إعدادات السيرفر (.env) ثم إعادة تشغيله.\n\nفي الوقت الحالي كل أدوات الترجمة في المنصة تعمل في وضع التطوير المحلي بدون دفع.`
           : `Plan ${plan}: Stripe checkout activates after adding STRIPE_SECRET_KEY to the server settings file (.env) and restarting the server.\n\nMeanwhile every translation tool in the platform works in local dev mode without payment.`);
}));
$('contactForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await apiPost('/api/contact', {name:$('ctName').value.trim(), email:$('ctEmail').value.trim(), subject:$('ctSubject').value.trim(), message:$('ctMsg').value.trim()});
    e.target.reset(); toast(L('تم إرسال رسالتك ✅ هنرد عليك قريبًا','Message sent ✅ We will reply soon'));
  } catch(err){ toast(err.message); }
});

/* info modal */
const INFO = {
  privacy:{ar:'الخصوصية\n\n• ملفات الوسائط التي ترفعها للمعاينة تبقى في متصفحك ولا تُرفع للسيرفر في هذه النسخة.\n• نصوص الترجمة تُرسل عبر السيرفر إلى مزود الترجمة المهيأ (MyMemory افتراضيًا) لتنفيذ الترجمة فقط.\n• مشاريع الحسابات محفوظة في قاعدة بيانات السيرفر بحسابك الخاص، ويمكنك حذفها في أي وقت من لوحة التحكم.\n• كلمات المرور مخزّنة مشفرة (hash) ولا تظهر أبدًا في الواجهة.\n• وضع الضيف: البيانات محفوظة محليًا في متصفحك فقط.\n\nفي الإنتاج الكامل تُستبدل قاعدة البيانات المحلية بـ Supabase مع سياسات Row-Level Security وروابط تنزيل موقعة منتهية الصلاحية.',
       en:'Privacy\n\n• Media files you upload for preview stay in your browser and are not uploaded to the server in this build.\n• Subtitle text is sent through the server to the configured translation provider (MyMemory by default) only to perform the translation.\n• Account projects are stored in the server database under your own account and can be deleted anytime from the dashboard.\n• Passwords are stored hashed and never appear in the frontend.\n• Guest mode: data lives only in your browser.\n\nIn full production the local database is replaced by Supabase with Row-Level Security and expiring signed download URLs.'},
  terms:{ar:'الشروط والأحكام\n\n• استخدم المنصة فقط للمحتوى الذي تملكه أو لديك تصريح باستخدامه.\n• هذه نسخة تطوير محلية — لا تعتمد عليها في مواعيد نهائية للإنتاج قبل مراجعة الإعدادات الأمنية.\n• جودة الترجمة الآلية تختلف حسب المزود واللغة؛ راجع دائمًا نتائج الترجمة قبل النشر.\n• لا تُقدّم المنصة أي ضمان لدقة الترجمة بنسبة 100%.',
       en:'Terms of Service\n\n• Use the platform only for content you own or are authorized to use.\n• This is a local development build — do not rely on it for production deadlines before reviewing security settings.\n• Automatic translation quality varies by provider and language; always review results before publishing.\n• The platform provides no 100% translation accuracy guarantee.'},
  help:{ar:'المساعدة\n\n1) من «ترجمة جديدة»: ارفع ملف SRT/VTT/ASS أو حمّل الملف التجريبي.\n2) اختر لغتي المصدر والهدف وأسلوب العربية وقاموس المصطلحات.\n3) ابدأ الترجمة ثم افتح المحرر لمراجعة الجمل وتعديلها ومزامنتها.\n4) صدّر النتيجة بأي صيغة (SRT/VTT/ASS/TTML/JSON/CSV/DOCX/ZIP).\n5) للتفريغ الصوتي: جرّب زر Whisper على الفيلم التجريبي.\n\nللدعم الفني استخدم نموذج التواصل أسفل الصفحة الرئيسية.',
       en:'Help\n\n1) In "New translation": upload an SRT/VTT/ASS file or load the sample.\n2) Choose source/target languages, Arabic style and glossary.\n3) Start translation, then open the editor to review, edit and sync lines.\n4) Export in any format (SRT/VTT/ASS/TTML/JSON/CSV/DOCX/ZIP).\n5) For speech-to-text, try the Whisper button on the sample film.\n\nFor support use the contact form on the home page.'},
  api:{ar:'وثائق API (نسخة التطوير المحلية)\n\nPOST /api/translate  {text, source, target, provider?, context?, style?, glossary?}\nPOST /api/assistant  {action, text, source, target, context?}\nPOST /api/auth/register | /login | /logout | /forgot | /reset\nGET  /api/me\nGET/POST /api/projects  ·  GET/PUT/DELETE /api/projects/:id\nPOST /api/export-zip  {files:[{name,content}]}\nPOST /api/export-docx {title, cues}\nPOST /api/transcribe-sample  (Whisper)\nGET  /api/health  ·  GET /api/config\n\nالمفاتيح السرية تُقرأ من بيئة السيرفر فقط (.env) ولا تصل للواجهة أبدًا.',
       en:'API documentation (local dev build)\n\nPOST /api/translate  {text, source, target, provider?, context?, style?, glossary?}\nPOST /api/assistant  {action, text, source, target, context?}\nPOST /api/auth/register | /login | /logout | /forgot | /reset\nGET  /api/me\nGET/POST /api/projects  ·  GET/PUT/DELETE /api/projects/:id\nPOST /api/export-zip  {files:[{name,content}]}\nPOST /api/export-docx {title, cues}\nPOST /api/transcribe-sample  (Whisper)\nGET  /api/health  ·  GET /api/config\n\nSecret keys are read from the server environment only (.env) and never reach the frontend.'}
};
function openInfo(title, body, isHtml = false){
  $('infoTitle').textContent = title;
  $('infoBody').innerHTML = isHtml ? body : esc(body);
  $('infoModal').classList.remove('hidden');
}
document.querySelectorAll('[data-info]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const k = a.dataset.info; const v = INFO[k]?.[isAr() ? 'ar' : 'en'] || '';
  const [title, ...rest] = v.split('\n\n'); openInfo(title, rest.join('\n\n'));
}));
$('btnCloseInfo').addEventListener('click', () => $('infoModal').classList.add('hidden'));
$('infoModal').addEventListener('click', e => { if (e.target === $('infoModal')) $('infoModal').classList.add('hidden'); });

/* ================= editor ================= */
let player = $('player');
const videoSub = $('videoSub'), playerAudio = $('playerAudio');
const AUD_EXT = /\.(mp3|wav|m4a|ogg|flac|aac|opus)(\?|#|$)/i;
function onEnterEditor(){
  applySubtitleStyle();
  applyEpisodeMedia();
  if (!state.project){ ensureDemoProject().then(() => {}); return; }
  $('edProjectName').value = state.project.name;
  renderCueListEd(); renderTimeline(); fillEditorForm(true); renderQC(); updateContextBox(); updateSub();
}
function previewMode(){ return document.querySelector('input[name="previewMode"]:checked')?.value || 'translated'; }
function overlayTextFor(cue){
  const mode = previewMode();
  if (mode === 'original') return cue.text || '';
  if (mode === 'bilingual'){
    if (cue.translated && cue.text && cue.translated !== cue.text) return cue.text + '\n' + cue.translated;
    return cue.translated || cue.text || '';
  }
  return cue.translated || cue.text || '';
}
function updateSub(){
  const cues = currentCues();
  if (!cues.length || !player.src){ videoSub.textContent = ''; return; }
  const t = player.currentTime * 1000;
  const cue = cues.find(c => t >= c.start && t < c.end);
  videoSub.textContent = cue ? overlayTextFor(cue) : '';
}
document.querySelectorAll('input[name="previewMode"]').forEach(r => r.addEventListener('change', () => { applySubtitleStyle(); updateSub(); }));
player.addEventListener('timeupdate', () => { updateSub(); updatePlayhead(); });
$('player').addEventListener('loadedmetadata', () => {
  const v = $('player');
  if (player === v && v.videoWidth === 0 && v.duration > 0 && v.getAttribute('src')){
    playerAudio.src = v.getAttribute('src'); playerAudio.load();
    v.pause(); v.removeAttribute('src'); v.load(); v.classList.add('hidden');
    playerAudio.classList.remove('hidden'); videoSub.classList.add('hidden');
    player = playerAudio;
  }
  renderTimeline(); updateSub();
});
playerAudio.addEventListener('timeupdate', () => { updateSub(); updatePlayhead(); });
playerAudio.addEventListener('loadedmetadata', () => { renderTimeline(); updateSub(); });
playerAudio.addEventListener('play', () => $('btnPlayPause').textContent = '⏸');
playerAudio.addEventListener('pause', () => $('btnPlayPause').textContent = '▶');
player.addEventListener('play', () => $('btnPlayPause').textContent = '⏸');
player.addEventListener('pause', () => $('btnPlayPause').textContent = '▶');
$('btnPlayPause').addEventListener('click', () => { if (!player.src){ toast(L('حمّل فيديو أولاً أو جرّب الفيلم التجريبي','Load a video first or try the sample film')); return; } player.paused ? player.play() : player.pause(); });
$('btnFrameBack').addEventListener('click', () => { player.currentTime = Math.max(0, player.currentTime - 10); updateSub(); });
$('btnFrameFwd').addEventListener('click', () => { const d = player.duration || 0; player.currentTime = d ? Math.min(Math.max(0, d - 0.2), player.currentTime + 10) : player.currentTime + 10; updateSub(); });
document.addEventListener('keydown', e => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
  if (e.code === 'Space'){
    if (tag === 'BUTTON') return;
    e.preventDefault();
    if (player.src) (player.paused ? player.play() : player.pause());
  } else if (e.code === 'ArrowRight'){
    player.currentTime = Math.min(player.duration || 1e9, player.currentTime + 10); updateSub();
  } else if (e.code === 'ArrowLeft'){
    player.currentTime = Math.max(0, player.currentTime - 10); updateSub();
  }
});
$('speedSelect').addEventListener('change', e => player.playbackRate = parseFloat(e.target.value));
$('btnFullscreen').addEventListener('click', () => {
  const frame = player.closest('.video-frame');
  if (document.fullscreenElement) document.exitFullscreen();
  else frame.requestFullscreen?.();
});
function applyEpisodeMedia(){
  const ep = currentEpisode();
  if (!ep) return;
  const url = ep.mediaUrl || '';
  const vidEl = $('player');
  const target = AUD_EXT.test(url) ? playerAudio : vidEl;
  const other = target === playerAudio ? vidEl : playerAudio;
  if (other.getAttribute('src')){ other.pause(); other.removeAttribute('src'); if (other.dataset.objUrl){ URL.revokeObjectURL(other.dataset.objUrl); delete other.dataset.objUrl; } other.load(); }
  other.classList.add('hidden');
  target.classList.remove('hidden');
  videoSub.classList.toggle('hidden', target === playerAudio);
  player = target;
  if (!url){
    if (player.getAttribute('src')){ player.removeAttribute('src'); player.load(); }
    return;
  }
  if (player.dataset.objUrl){ URL.revokeObjectURL(player.dataset.objUrl); delete player.dataset.objUrl; }
  else if (player.getAttribute('src') === url) return;
  player.src = url; player.load();
  $('waveNote').textContent = L('الموجة الصوتية متاحة عند رفع ملف وسائط محلي من جهازك.','Waveform is available when you upload a local media file.');
}
const SAMPLE_MEDIA_URL = '/sample-film.mp4';
var _epSelSig = '';
function renderEpSelect(){
  const sel = $('epSelect'); if (!sel || !state.project) return;
  const eps = state.project.episodes || [];
  const sig = eps.map(e => e.name + ':' + e.cues.length).join('|') + '@' + (state.project.epIndex || 0);
  if (sig === _epSelSig) return; _epSelSig = sig;
  sel.innerHTML = eps.map((e, i) => `<option value="${i}"${i === (state.project.epIndex || 0) ? ' selected' : ''}>🎞 ${esc(e.name.length > 14 ? e.name.slice(0, 12) + '…' : e.name)} (${e.cues.length})</option>`).join('');
  sel.classList.toggle('hidden', eps.length < 2);
}
function switchEpisode(i){
  if (!state.project || !state.project.episodes?.length) return;
  state.project.epIndex = Math.max(0, Math.min(i, state.project.episodes.length - 1));
  state.selIdx = 0;
  applyEpisodeMedia();
  renderCueListEd(); renderTimeline(); fillEditorForm(true); renderQC(); updateContextBox(); updateSub(); renderEpSelect();
  scheduleSave();
}
$('epSelect')?.addEventListener('change', e => {
  switchEpisode(+e.target.value);
  const ep = currentEpisode();
  if (ep) toast(L(`الحلقة: ${ep.name}`, `Episode: ${ep.name}`));
});
async function openSampleFilm(){
  try {
    if (!state.project){
      await ensureDemoProject();
      if (!state.project) return;
    }
    let idx = state.project.episodes.findIndex(e => e.mediaUrl === SAMPLE_MEDIA_URL || e.name === 'Documentary_Sample.en.srt');
    let ep;
    if (idx >= 0){
      ep = state.project.episodes[idx];
      ep.mediaUrl = SAMPLE_MEDIA_URL; ep.mediaName = 'sample-film.mp4';
    } else {
      ep = await loadSampleEpisode();
      ep.mediaUrl = SAMPLE_MEDIA_URL; ep.mediaName = 'sample-film.mp4';
      state.project.episodes.push(ep);
      idx = state.project.episodes.length - 1;
    }
    switchEpisode(idx);
    saveProject(false);
    const todo = ep.cues.map((c, i) => i).filter(i => !(ep.cues[i].translated || '').trim());
    if (todo.length && state.project.target && state.project.target !== state.project.source){
      toast(L('🎬 الفيلم التجريبي في حلقة مستقلة — جاري تجهيز ترجمته…','🎬 Sample film opened as its own episode — preparing its translation…'));
      const rr = await translateCuesPool(ep, todo, (n) => {
        if (n % 8 === 0 || n === todo.length) toast(L(`🌐 الترجمة التجريبية: ${n}/${todo.length}`, `🌐 Sample translation: ${n}/${todo.length}`));
      });
      if (currentEpisode() === ep){ renderCueListEd(); renderQC(); updateSub(); }
      saveProject(false);
      toast(rr.failN ? L(`✅ الفيلم التجريبي جاهز بترجمته (${rr.failN} جملة ناقصة)`, `✅ Sample film ready (${rr.failN} lines missing)`) : L('✅ الفيلم التجريبي جاهز بترجمته الخاصة 🎉', '✅ Sample film ready with its own subtitles 🎉'));
    } else {
      toast(L('🎬 الفيلم التجريبي — حلقة مستقلة بترجمته الخاصة', '🎬 Sample film — its own episode with its own subtitles'));
    }
  } catch(e){ toast(errMsg(e)); }
}
$('btnSampleFilmEd').addEventListener('click', () => openSampleFilm());
/* btnUploadVideoEd is a <label for="videoFileInputEd"> — native activation, no JS needed */
$('videoFileInputEd').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (player.dataset.objUrl) URL.revokeObjectURL(player.dataset.objUrl);
  const url = URL.createObjectURL(f); player.dataset.objUrl = url;
  player.src = url; player.load();
  const onErr = () => toast(L('صيغة الفيديو دي مش مدعومة للمعاينة في المتصفح — جرّب MP4، أو فرّغ الصوت من صفحة التفريغ الصوتي','This video format cannot play in the browser preview — try MP4, or transcribe it from the Transcription page'));
  player.addEventListener('error', onErr, {once: true});
  setTimeout(() => player.removeEventListener('error', onErr), 5000);
  loadWaveform(f);
  toast(L('🎬 اتحمّل الفيديو — جاري رفعه للتفريغ الصوتي والترجمة…','🎬 Video loaded — uploading for transcription & translation…'));
  try {
    let lastPct = -1;
    const up = await uploadSmart(f, p => {
      if (p - lastPct >= 4 || p === 100){ lastPct = p; toast(L(`⬆ رفع الفيديو… ${p}%`, `⬆ Uploading video… ${p}%`)); }
    });
    toast(L('🎙 جاري التفريغ الصوتي (Whisper)… للفيديوهات الطويلة قد يأخذ بضع دقائق — لا تغلق الصفحة','🎙 Transcribing with Whisper… long videos may take a few minutes — please keep this page open'));
    const tr = await apiPost('/api/transcribe', {upload_id: up.id, language: 'auto'});
    let lastJobPct = -1;
    const res = await pollJob(tr.job_id, j => {
      const p = j.progress || 0;
      if (j.status === 'running' && p - lastJobPct >= 5){ lastJobPct = p; toast(L(`🎙 جاري التفريغ… ${p}%`, `🎙 Transcribing… ${p}%`)); }
    });
    const cues = (res.cues || []).map(c => ({start: c.start, end: c.end, text: c.text, translated: ''}));
    if (!cues.length) throw new Error(L('لم يتم العثور على كلام واضح في الصوت','No clear speech found in the audio'));
    const baseName = (up.name || f.name).replace(/\.[^.]+$/, '');
    const ep = newEpisode(baseName + '.srt', cues);
    ep.mediaUrl = up.url; ep.mediaName = up.name;
    const target = state.project?.target || (isAr() ? 'ar' : 'en');
    const source = res.language || 'auto';
    if (!state.project){
      setCurrentProject(normalizeProject({name: baseName, source, target, preset: 'cinematic', glossary: [], episodes: [ep], epIndex: 0}));
    } else {
      state.project.episodes.push(ep);
      state.project.epIndex = state.project.episodes.length - 1;
      if (!state.project.source || state.project.source === 'auto') state.project.source = source;
    }
    state.selIdx = 0;
    applyEpisodeMedia();
    renderCueListEd(); renderTimeline(); fillEditorForm(true); renderQC(); updateContextBox(); updateSub();
    toast(L(`✅ ${cues.length} جملة مفرّغة — جاري الترجمة إلى ${langName(target)}…`, `✅ ${cues.length} lines transcribed — translating to ${langName(target)}…`));
    let lastShown = -1;
    const trRes = await translateCuesPool(ep, cues.map((_, i) => i), (n) => {
      if (n - lastShown >= 10 || n === cues.length){ lastShown = n; toast(L(`🌐 الترجمة: ${n}/${cues.length}`, `🌐 Translating: ${n}/${cues.length}`)); }
    });
    let okN = trRes.okN, failN = trRes.failN;
    afterCuesChanged(true);
    saveProject(false);
    toast(failN ? L(`✅ تم التفريغ والترجمة (${failN} جملة فشلت — كملها بزر الترجمة)`, `✅ Transcribed & translated (${failN} lines failed — finish from the Translate tab)`)
                : L('✅ جاهز! الفيديو اتفرّغ واتترجم 🎉', '✅ Done! Video transcribed & translated 🎉'));
  } catch(err){
    toast(L('⚠️ تعذّر إكمال التفريغ/الترجمة: ', '⚠️ Transcription/translation failed: ') + err.message);
  }
});
async function loadWaveform(file){
  const note = $('waveNote'), canvas = $('waveCanvas');
  note.textContent = L('جاري تحليل الموجة الصوتية…','Analyzing waveform…');
  try {
    const buf = await file.arrayBuffer();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const audio = await ctx.decodeAudioData(buf);
    const data = audio.getChannelData(0);
    const W = canvas.clientWidth || 800, H = 64;
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    const step = Math.max(1, Math.floor(data.length / W));
    const grad = g.createLinearGradient(0,0,W,0);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8B5CF6';
    const accent2 = getComputedStyle(document.documentElement).getPropertyValue('--accent2').trim() || '#06B6D4';
    grad.addColorStop(0, accent); grad.addColorStop(1, accent2);
    g.fillStyle = grad;
    for (let x=0;x<W;x++){
      let min = 1, max = -1;
      for (let i=0;i<step;i+=Math.max(1,Math.floor(step/50))){
        const v = data[x*step+i] || 0;
        if (v < min) min = v; if (v > max) max = v;
      }
      const y1 = (1 - (max+1)/2) * H, y2 = (1 - (min+1)/2) * H;
      g.fillRect(x, y1, 1, Math.max(1, y2-y1));
    }
    canvas.classList.remove('hidden');
    note.textContent = L('دوس على الموجة للانتقال لأي لحظة في الصوت.','Click the waveform to seek.');
    canvas._duration = audio.duration;
  } catch(err){
    canvas.classList.add('hidden');
    note.textContent = L('تعذّر فكّ صوت هذا الملف في المتصفح (صيغة غير مدعومة للمعاينة) — تشغيل الفيديو نفسه يعمل حسب المتصفح.','Could not decode this file audio in the browser (unsupported preview format) — video playback depends on the browser.');
  }
}
$('waveCanvas').addEventListener('click', e => {
  const c = $('waveCanvas'); if (!c._duration) return;
  const r = c.getBoundingClientRect();
  player.currentTime = ((e.clientX - r.left) / r.width) * c._duration;
});

/* timeline */
function totalMs(){
  const cues = currentCues();
  let t = cues.length ? cues[cues.length-1].end : 0;
  if (player.duration) t = Math.max(t, player.duration*1000);
  return Math.max(t, 1000);
}
function renderTimeline(){
  const cues = currentCues(); const total = totalMs();
  const zoom = +$('tlZoom').value || 100;
  $('timelineInner').style.width = zoom + '%';
  $('timelineBlocks').innerHTML = cues.map((c,i) => {
    const w = analyzeCue(c, i, cues);
    return `<button class="tl-block ${i===state.selIdx?'active':''} ${w.length?'warn':''}" data-tl="${i}"
      style="left:${(c.start/total*100).toFixed(3)}%;width:${Math.max(0.4,(c.end-c.start)/total*100).toFixed(3)}%"
      title="#${i+1} ${esc(msToInputTime(c.start))}">${i+1}</button>`;
  }).join('');
  updatePlayhead();
}
function updatePlayhead(){
  if (!player.src) return;
  const total = totalMs();
  $('playheadLine').style.left = (player.currentTime*1000/total*100) + '%';
}
$('tlZoom').addEventListener('input', () => { $('timelineInner').style.width = $('tlZoom').value + '%'; });
$('timelineBlocks').addEventListener('click', e => {
  const b = e.target.closest('[data-tl]'); if (!b) return;
  selectCue(+b.dataset.tl, true);
});

/* cue list + selection */
function renderCueListEd(){
  const cues = currentCues();
  const q = ($('cueSearch').value || '').trim().toLowerCase();
  const list = $('cueListEd');
  const rows = [];
  cues.forEach((c,i) => {
    if (q && !(c.text.toLowerCase().includes(q) || (c.translated||'').toLowerCase().includes(q))) return;
    const w = analyzeCue(c, i, cues);
    rows.push(`<button class="cue-row-ed ${i===state.selIdx?'selected':''}" data-cue="${i}">
      <span class="r-top"><span class="r-num">${i+1}</span><span dir="ltr">${msToInputTime(c.start).slice(3)}</span>
      ${w.length ? '<span class="warn-dot" title="'+esc(w.map(x=>qcMsg(x)).join('، '))+'">⚠</span>' : ''}</span>
      <span class="r-txt">${esc(c.translated || c.text || '—')}</span></button>`);
  });
  list.innerHTML = rows.length ? rows.join('') : `<p class="hint">${L('لا توجد جمل مطابقة.','No matching lines.')}</p>`;
  $('cueCountInfo').textContent = `${cues.length} ${L('جملة','lines')}`;
}
$('cueListEd').addEventListener('click', e => {
  const b = e.target.closest('[data-cue]');
  if (b) selectCue(+b.dataset.cue, true);
});
$('cueSearch').addEventListener('input', renderCueListEd);
function refreshCueRow(i){
  const el = document.querySelector(`[data-cue="${i}"] .r-txt`);
  if (el) el.textContent = currentCues()[i]?.translated || currentCues()[i]?.text || '—';
}
function selectCue(idx, seek = false){
  const cues = currentCues();
  if (!cues.length) return;
  state.selIdx = Math.max(0, Math.min(idx, cues.length-1));
  document.querySelectorAll('.cue-row-ed').forEach(r => r.classList.toggle('selected', +r.dataset.cue === state.selIdx));
  document.querySelectorAll('.tl-block').forEach((b,i) => b.classList.toggle('active', i === state.selIdx));
  const row = document.querySelector(`[data-cue="${state.selIdx}"]`);
  if (row) row.scrollIntoView({block:'nearest'});
  fillEditorForm(true);
  renderQC(); updateContextBox(); hideAssist();
  if (seek && player.src){
    try { player.currentTime = cues[state.selIdx].start/1000; } catch(e){}
  }
}
function fillEditorForm(force = false){
  const cues = currentCues(); const c = cues[state.selIdx];
  if (!c){
    $('cueNumBadge').textContent = ''; $('cueStart').value=''; $('cueEnd').value=''; $('cueDur').value='';
    $('origText').value=''; $('transText').value=''; $('cpsInfo').textContent=''; $('cueWarnings').innerHTML='';
    return;
  }
  $('cueNumBadge').textContent = '#' + (state.selIdx+1);
  if (force || document.activeElement !== $('cueStart')) $('cueStart').value = msToInputTime(c.start);
  if (force || document.activeElement !== $('cueEnd')) $('cueEnd').value = msToInputTime(c.end);
  $('cueDur').value = (((c.end-c.start)/1000).toFixed(2)) + 's';
  if (force || document.activeElement !== $('origText')) $('origText').value = c.text || '';
  if (force || document.activeElement !== $('transText')) $('transText').value = c.translated || '';
  const cps = cueCps(c);
  $('cpsInfo').textContent = cps ? `${cps} ${L('حرف/ث','char/s')}${cps > state.settings.qc.cps ? ' ⚠️' : ''}` : '';
  const w = analyzeCue(c, state.selIdx, cues);
  $('cueWarnings').innerHTML = w.map(x => `<span class="warn-chip">⚠️ ${esc(qcMsg(x))}</span>`).join('');
}
function afterCuesChanged(forceForm = false){
  renderEpSelect();
  renderCueListEd(); renderTimeline();
  if (forceForm) fillEditorForm(true);
  renderQC(); updateContextBox(); updateSub(); scheduleSave(); renderDashboard(false);
}
/* text editing (with undo capture on focus) */
for (const id of ['origText','transText','cueStart','cueEnd']){
  $(id).addEventListener('focus', () => { preEditSnap = snap(); });
  $(id).addEventListener('change', () => {
    if (preEditSnap !== null && preEditSnap !== snap()) pushHistoryValue(preEditSnap);
    preEditSnap = null;
  });
}
$('origText').addEventListener('input', e => {
  const c = currentCues()[state.selIdx]; if (!c) return;
  c.text = e.target.value; refreshCueRow(state.selIdx); scheduleSave();
});
$('transText').addEventListener('input', e => {
  const c = currentCues()[state.selIdx]; if (!c) return;
  c.translated = e.target.value; refreshCueRow(state.selIdx); updateSub(); scheduleSave();
});
function applyTime(which){
  const c = currentCues()[state.selIdx]; if (!c) return;
  const v = parseTimeInput($(which === 'start' ? 'cueStart' : 'cueEnd').value);
  if (v === null){ toast(L('صيغة وقت غير صحيحة — مثال: 00:01:23.456','Invalid time format — e.g. 00:01:23.456')); fillEditorForm(true); return; }
  if (which === 'start') c.start = Math.max(0, v); else c.end = Math.max(0, v);
  if (c.end <= c.start) c.end = c.start + 500;
  fillEditorForm(true); renderTimeline(); renderQC(); updateSub(); scheduleSave();
}
$('cueStart').addEventListener('change', () => applyTime('start'));
$('cueEnd').addEventListener('change', () => applyTime('end'));
$('btnStartPlayhead').addEventListener('click', () => {
  const c = currentCues()[state.selIdx]; if (!c || !player.src) return;
  pushHistory(); c.start = Math.round(player.currentTime*1000);
  if (c.end <= c.start) c.end = c.start + 1000;
  afterCuesChanged(true);
});
$('btnEndPlayhead').addEventListener('click', () => {
  const c = currentCues()[state.selIdx]; if (!c || !player.src) return;
  pushHistory(); c.end = Math.round(player.currentTime*1000);
  if (c.end <= c.start) c.end = c.start + 500;
  afterCuesChanged(true);
});
function shiftCue(delta){
  const c = currentCues()[state.selIdx]; if (!c) return;
  pushHistory();
  c.start = Math.max(0, c.start + delta); c.end = Math.max(c.start + 100, c.end + delta);
  afterCuesChanged(true);
}
$('btnShiftMinus').addEventListener('click', () => shiftCue(-100));
$('btnShiftPlus').addEventListener('click', () => shiftCue(100));

/* structural ops */
$('btnInsAfter').addEventListener('click', () => {
  const cues = currentCues(); const c = cues[state.selIdx]; if (!c) return;
  pushHistory();
  cues.splice(state.selIdx+1, 0, {start: c.end, end: c.end + 2000, text:'', translated:''});
  state.selIdx++; afterCuesChanged(true);
});
$('btnDupCue').addEventListener('click', () => {
  const cues = currentCues(); const c = cues[state.selIdx]; if (!c) return;
  pushHistory();
  cues.splice(state.selIdx+1, 0, {...c});
  state.selIdx++; afterCuesChanged(true);
});
$('btnDelCue').addEventListener('click', () => {
  const cues = currentCues(); if (!cues.length) return;
  pushHistory();
  cues.splice(state.selIdx, 1);
  state.selIdx = Math.max(0, Math.min(state.selIdx, cues.length-1));
  afterCuesChanged(true); toast(L('تم حذف الجملة','Line deleted'));
});
$('btnMergePrev').addEventListener('click', () => {
  const cues = currentCues(); const i = state.selIdx;
  if (i <= 0) { toast(L('لا توجد جملة سابقة للدمج','No previous line to merge')); return; }
  pushHistory();
  cues[i-1].end = cues[i].end;
  cues[i-1].text = [cues[i-1].text, cues[i].text].filter(Boolean).join(' ');
  cues[i-1].translated = [cues[i-1].translated, cues[i].translated].filter(Boolean).join(' ');
  cues.splice(i,1); state.selIdx = i-1;
  afterCuesChanged(true);
});
$('btnSplitCue').addEventListener('click', () => {
  const cues = currentCues(); const c = cues[state.selIdx];
  if (!c || !player.src){ toast(L('شغّل الفيديو وحرّك المؤشر داخل الجملة أولاً','Play the video and move the playhead inside the line first')); return; }
  const now = Math.round(player.currentTime*1000);
  if (now <= c.start || now >= c.end){ toast(L('المؤشر خارج حدود هذه الجملة','Playhead is outside this line')); return; }
  pushHistory();
  const ratio = (now - c.start) / Math.max(1, (c.end - c.start));
  const splitWords = (txt) => {
    const ws = String(txt||'').trim().split(/\s+/).filter(Boolean);
    if (ws.length < 2) return [txt||'', ''];
    let k = Math.round(ws.length * ratio); k = Math.max(1, Math.min(ws.length-1, k));
    return [ws.slice(0,k).join(' '), ws.slice(k).join(' ')];
  };
  const [t1, t2] = splitWords(c.text);
  const [tr1, tr2] = splitWords(c.translated);
  const second = {start: now, end: c.end, text: t2, translated: tr2};
  c.end = now; c.text = t1; c.translated = tr1;
  cues.splice(state.selIdx+1, 0, second);
  afterCuesChanged(true);
});
/* sync tools */
function shiftAll(delta){
  const cues = currentCues(); if (!cues.length) return;
  pushHistory();
  cues.forEach(c => { c.start = Math.max(0, c.start+delta); c.end = Math.max(c.start+100, c.end+delta); });
  afterCuesChanged(true);
  toast(L(`تمت إزاحة كل الجمل ${delta>0?'+':''}${delta/1000}ث`,'Shifted all lines by ' + (delta/1000) + 's'));
}
$('btnShiftAllMinus').addEventListener('click', () => shiftAll(-500));
$('btnShiftAllPlus').addEventListener('click', () => shiftAll(500));
$('btnFixOverlaps').addEventListener('click', () => {
  const cues = currentCues(); if (!cues.length) return;
  pushHistory();
  const n = fixOverlaps(cues);
  afterCuesChanged(true);
  toast(n ? L(`تم إصلاح ${n} تداخل ✅`,`Fixed ${n} overlap(s) ✅`) : L('لا توجد تداخلات','No overlaps found'));
});
$('btnConvertFps').addEventListener('click', () => {
  const from = parseFloat($('fpsSelect').value);
  if (!from || from === 24){ toast(L('المصدر 24fps بالفعل','Source is already 24fps')); return; }
  const cues = currentCues(); if (!cues.length) return;
  pushHistory();
  const f = from/24;
  cues.forEach(c => { c.start = Math.round(c.start*f); c.end = Math.round(c.end*f); });
  afterCuesChanged(true);
  toast(L(`تم تحويل التوقيتات من ${from}fps إلى 24fps`,'Timings converted from ' + from + 'fps to 24fps'));
});
/* find & replace */
$('btnFindReplace').addEventListener('click', () => {
  const find = $('findText').value, repl = $('replaceText').value;
  if (!find){ toast(L('اكتب النص المراد البحث عنه','Enter text to find')); return; }
  const cues = currentCues();
  let count = 0;
  const hasTrans = cues.some(c => (c.translated||'').includes(find));
  pushHistory();
  cues.forEach(c => {
    const field = hasTrans ? 'translated' : 'text';
    if (c[field] && c[field].includes(find)){ c[field] = c[field].split(find).join(repl); count++; }
  });
  afterCuesChanged(true);
  toast(count ? L(`تم الاستبدال في ${count} جملة ✅`,`Replaced in ${count} line(s) ✅`) : L('لا توجد نتائج','No matches'));
});
/* undo/redo buttons + keyboard */
$('btnUndo').addEventListener('click', doUndo);
$('btnRedo').addEventListener('click', doRedo);
document.addEventListener('keydown', e => {
  const tag = document.activeElement?.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y'){ e.preventDefault(); doRedo(); }
  if (!typing && e.code === 'Space' && !$('viewApp').classList.contains('hidden') && player.src){
    e.preventDefault(); player.paused ? player.play() : player.pause();
  }
  if (!typing && e.key === 'ArrowRight' && player.src){ player.pause(); player.currentTime += 1/24; }
  if (!typing && e.key === 'ArrowLeft' && player.src){ player.pause(); player.currentTime = Math.max(0, player.currentTime - 1/24); }
});

/* QC auto-fix */
$('btnAutoFix').addEventListener('click', () => {
  const cues = currentCues(); if (!cues.length) return;
  pushHistory();
  const qc = state.settings.qc;
  cues.forEach((c,i) => {
    if (c.translated) c.translated = wrapText(ruleFixLocal(c.translated), qc.maxChars).join('\n');
    const minMs = qc.minDur*1000;
    if (c.end - c.start < minMs){
      const limit = cues[i+1] ? cues[i+1].start - 40 : c.start + minMs;
      c.end = Math.min(c.start + minMs, Math.max(c.end, limit));
    }
  });
  const n = fixOverlaps(cues);
  afterCuesChanged(true);
  toast(L('تم تطبيق الإصلاحات الآمنة ✅','Safe fixes applied ✅') + (n ? ` (${n} ${L('تداخل','overlaps')})` : ''));
});

/* ================= AI assistant ================= */
function updateContextBox(){
  const cues = currentCues(); const i = state.selIdx; const box = $('contextBox');
  if (!cues.length || !cues[i]){ box.innerHTML = `<span>${L('اختر جملة من القائمة لعرض سياقها هنا.','Select a line to see its context here.')}</span>`; return; }
  const fmt = c => c ? `<div>${esc(c.text)}${c.translated ? ' ← ' + esc(c.translated) : ''}</div>` : '';
  box.innerHTML =
    fmt(cues[i-1]) +
    `<div class="ctx-cur">#${i+1}: ${esc(cues[i].text)}${cues[i].translated ? ' ← ' + esc(cues[i].translated) : ''}</div>` +
    fmt(cues[i+1]);
}
function hideAssist(){ $('assistResult').classList.add('hidden'); state.assistText=''; }
document.querySelectorAll('[data-action]').forEach(b => b.addEventListener('click', async () => {
  const action = b.dataset.action;
  const ep = currentEpisode(); const cue = currentCues()[state.selIdx];
  if (!cue){ toast(L('اختر جملة أولاً','Select a line first')); return; }
  if (!state.project) return;
  const box = $('assistResult'), txt = $('assistText');
  box.classList.remove('hidden'); txt.textContent = L('جاري التنفيذ…','Working…');
  try {
    let result = '';
    if (action === 'fix'){
      result = ruleFixLocal(cue.translated || cue.text);
    } else if (action === 'retranslate'){
      const r = await translateAPI((cue.text||'').replace(/\n/g,' '), state.project.source, state.project.target,
        {context: buildContext(ep, state.selIdx), style: state.project.preset, glossary: state.project.glossary});
      result = r.translated;
    } else {
      const r = await apiPost('/api/assistant', {
        action, text: cue.text || cue.translated || '', source: state.project.source, target: state.project.target,
        context: buildContext(ep, state.selIdx), style: state.project.preset, glossary: state.project.glossary});
      result = r.result;
    }
    state.assistText = result; state.assistAction = action;
    txt.textContent = result;
    $('btnApplyAssist').classList.toggle('hidden', action === 'explain');
  } catch(e){
    txt.textContent = '⚠️ ' + e.message;
    $('btnApplyAssist').classList.add('hidden');
  }
}));
$('btnApplyAssist').addEventListener('click', () => {
  const cue = currentCues()[state.selIdx];
  if (!cue || !state.assistText) return;
  pushHistory();
  cue.translated = state.assistText;
  applyGlossary(cue);
  afterCuesChanged(true);
  toast(L('تم تطبيق الاقتراح ✅','Suggestion applied ✅'));
});
$('btnDismissAssist').addEventListener('click', hideAssist);

/* ================= export ================= */
$('btnExport').addEventListener('click', async () => {
  const ep = currentEpisode();
  if (!ep || !ep.cues.length){ toast(L('لا توجد جمل للتصدير','No lines to export')); return; }
  const format = $('expFormat').value, mode = $('expMode').value;
  const base = `${state.project.name}_${ep.name}`.replace(/[^\w\-ا-ي]+/g,'_').slice(0,80);
  try {
    if (format === 'docx'){
      const res = await fetch('/api/export-docx', {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({title: state.project.name, cues: ep.cues.map(c => ({text: cueTextForMode(c, mode)}))})});
      if (!res.ok) throw new Error(L('فشل إنشاء DOCX','DOCX generation failed'));
      downloadBlob(base + '.docx', await res.blob());
    } else {
      const ext = format === 'bilingual' ? 'srt' : format;
      downloadText(`${base}.${state.project.target}.${ext}`, buildExport(ep.cues, format, mode));
    }
    toast(L('تم التصدير ✅','Exported ✅'));
  } catch(e){ toast(errMsg(e)); }
});
$('btnExportZip').addEventListener('click', async () => {
  if (!state.project?.episodes?.length){ toast(L('لا توجد حلقات للتصدير','No episodes to export')); return; }
  const format = $('expFormat').value;
  if (format === 'docx'){ toast(L('التصدير المضغوط بصيغة SRT/VTT/ASS — اختر صيغة أخرى للضغط','ZIP export uses text formats — pick another format')); return; }
  const mode = $('expMode').value;
  const files = state.project.episodes.map(ep => ({
    name: `${state.project.name}_${ep.name}.${state.project.target}.${format}`.replace(/[^\w\-ا-ي.]+/g,'_'),
    content: buildExport(ep.cues, format, mode)
  }));
  try {
    const res = await fetch('/api/export-zip', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({files})});
    if (!res.ok) throw new Error('zip failed');
    downloadBlob('subtitles.zip', await res.blob());
    toast(L('تم تنزيل الملف المضغوط ✅','ZIP downloaded ✅'));
  } catch(e){ toast(errMsg(e)); }
});
$('btnRenderVideo').addEventListener('click', async () => {
  const ep = currentEpisode();
  if (!ep || !ep.cues.length){ toast(L('لا توجد جمل للترجمة','No lines to export')); return; }
  if (!ep.mediaUrl || ep.mediaUrl.startsWith('blob:')){ toast(L('ارفع الفيديو على السيرفر أولاً — من صفحة التفريغ الصوتي أو زرار «فيديو» هنا','Upload the video to the server first — from the Transcription page or the Video button here')); return; }
  const btn = $('btnRenderVideo'); const oldHtml = btn.innerHTML; btn.disabled = true;
  try {
    const mode = ($('expMode') && $('expMode').value) || 'translated';
    btn.textContent = '🎬 0%';
    const r = await apiPost('/api/render-video', {media_url: ep.mediaUrl, cues: ep.cues, mode, style: state.settings.style || {}, title: state.project.name});
    const job = await pollJob(r.job_id, j => { if (j.status === 'running') btn.textContent = '🎬 ' + (j.progress || 0) + '%'; });
    const res = await fetch(job.url);
    if (!res.ok) throw new Error(L('فشل تنزيل الفيديو الجاهز','Failed to download the rendered video'));
    downloadBlob(job.name || 'video-subtitled.mp4', await res.blob());
    toast(L('نزل الفيديو بالترجمة المحروقة ✅ يشتغل على أي مشغل','Downloaded the subtitled video ✅ plays anywhere'));
  } catch(e){ toast(errMsg(e)); }
  btn.disabled = false; btn.innerHTML = oldHtml;
});
$('btnDownloadVideo').addEventListener('click', () => {
  const ep = currentEpisode();
  const url = ep && ep.mediaUrl;
  if (!url){ toast(L('📹 ارفع فيديو الأول من قسم الفيديو فوق — عشان تنزّله على جهازك','📹 Upload a video first (Video section above) so you can download it to your device')); return; }
  const m = url.split('?')[0].match(/\.([a-z0-9]{2,5})$/i);
  let ext = m ? m[1].toLowerCase() : 'mp4';
  if (!/^(mp4|webm|mov|mkv|avi|m4v|3gp|mp3|m4a|opus|ogg|wav|aac)$/.test(ext)) ext = 'mp4';
  const base = (((ep.name || ep.title || (state.project && state.project.name)) || 'video') + '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60) || 'video';
  const a = document.createElement('a');
  a.href = url; a.download = base + '.' + ext; a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 15000);
  toast(L('⬇ الفيديو الأصلي بيتنزّل على جهازك دلوقتي 📱 — هتلاقيه في ملفات الجهاز / التنزيلات','⬇ The original video is downloading to your device now 📱 — check your device files / downloads'));
});
$('btnSaveProject').addEventListener('click', () => saveProject(true));
$('btnSaveVersion').addEventListener('click', async () => {
  if (!state.project) return;
  state.project.versions = state.project.versions || [];
  state.project.versions.push({at: new Date().toISOString(),
    data: JSON.parse(JSON.stringify({episodes: state.project.episodes, glossary: state.project.glossary}))});
  if (state.project.versions.length > 10) state.project.versions.shift();
  await saveProject(false);
  toast(L('تم حفظ نسخة من المشروع ✅ (الاسترجاع من بطاقة المشروع)','Version saved ✅ (restore from the project card)'));
});
$('edProjectName').addEventListener('change', e => {
  if (!state.project) return;
  state.project.name = e.target.value.trim() || state.project.name;
  $('pName').value = state.project.name;
  scheduleSave();
});
$('btnBackDash').addEventListener('click', () => switchPage('dashboard'));

/* ================= subtitle style ================= */
const FONT_STACKS = {
  'Cairo': "'Cairo','Noto Sans Arabic',Tahoma,sans-serif",
  'Tajawal': "'Tajawal','Noto Sans Arabic',Tahoma,sans-serif",
  'Noto Sans Arabic': "'Noto Sans Arabic',Tahoma,Arial,sans-serif",
  'Almarai': "'Almarai','Noto Kufi Arabic',Tahoma,sans-serif",
  'IBM Plex Sans Arabic': "'IBM Plex Sans Arabic','Noto Sans Arabic',Tahoma,sans-serif",
  'Arial': "Arial,Tahoma,sans-serif"
};
function hexToRgba(hex, alphaPct){
  const h = (hex || '#ffffff').replace('#','').padEnd(6,'0');
  const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
  return `rgba(${r},${g},${b},${(alphaPct/100).toFixed(2)})`;
}
function applySubtitleStyle(){
  const st = state.settings.style;
  videoSub.style.fontFamily = FONT_STACKS[st.font] || FONT_STACKS['Noto Sans Arabic'];
  videoSub.style.fontSize = 'clamp(11px, ' + (st.size * 0.14).toFixed(2) + 'cqw, ' + st.size + 'px)';
  const bilingual = previewMode() === 'bilingual';
  videoSub.style.webkitLineClamp = bilingual ? '4' : '2';
  if (bilingual) videoSub.style.fontSize = 'calc(' + videoSub.style.fontSize + ' * 0.88)';
  videoSub.style.color = st.color;
  videoSub.style.fontWeight = st.bold ? '800' : '400';
  videoSub.style.lineHeight = st.lineHeight;
  videoSub.style.background = 'transparent';
  videoSub.style.textShadow = '0 1px 2px rgba(0,0,0,.95), 0 0 6px rgba(0,0,0,.85), 0 2px 4px rgba(0,0,0,.9)';
  videoSub.classList.toggle('top', st.position === 'top');
  videoSub.style.bottom = st.position === 'top' ? 'auto' : '4.5%';
}
function syncStyleInputs(){
  const st = state.settings.style;
  $('styleFont').value = st.font; $('styleSize').value = st.size; $('styleSizeVal').textContent = st.size;
  $('styleColor').value = st.color; $('styleBgOpacity').value = st.bgOpacity; $('styleBgVal').textContent = st.bgOpacity + '%';
  $('stylePosition').value = st.position; $('styleBold').checked = st.bold;
  $('styleLineHeight').value = st.lineHeight; $('styleLhVal').textContent = st.lineHeight;
}
for (const id of ['styleFont','styleSize','styleColor','styleBgOpacity','stylePosition','styleBold','styleLineHeight']){
  $(id).addEventListener('input', () => {
    const st = state.settings.style;
    st.font = $('styleFont').value; st.size = +$('styleSize').value; st.color = $('styleColor').value;
    st.bgOpacity = +$('styleBgOpacity').value; st.position = $('stylePosition').value;
    st.bold = $('styleBold').checked; st.lineHeight = parseFloat($('styleLineHeight').value);
    $('styleSizeVal').textContent = st.size; $('styleBgVal').textContent = st.bgOpacity + '%';
    $('styleLhVal').textContent = st.lineHeight;
    applySubtitleStyle(); persistSettings();
  });
}
const STYLE_PRESETS = {
  cinematic:{font:'Noto Sans Arabic', size:38, color:'#ffffff', bgOpacity:0, position:'bottom', bold:true, lineHeight:1.7},
  minimal:{font:'Arial', size:24, color:'#ffffff', bgOpacity:0, position:'bottom', bold:false, lineHeight:1.5},
  bold:{font:'Cairo', size:46, color:'#ffffff', bgOpacity:0, position:'bottom', bold:true, lineHeight:1.8},
  soft:{font:'Tajawal', size:24, color:'#ffe9bd', bgOpacity:0, position:'bottom', bold:false, lineHeight:1.6}
};
document.querySelectorAll('[data-stylepreset]').forEach(b => b.addEventListener('click', () => {
  Object.assign(state.settings.style, STYLE_PRESETS[b.dataset.stylepreset]);
  syncStyleInputs(); applySubtitleStyle(); persistSettings();
  toast(L('تم تطبيق الأسلوب البصري 🎨','Visual style applied 🎨'));
}));
$('btnSaveSettings').addEventListener('click', () => {
  state.settings.qc = {
    maxLines: Math.max(1, +$('qcMaxLines').value || 2),
    maxChars: Math.max(10, +$('qcMaxChars').value || 42),
    cps: Math.max(5, +$('qcCPS').value || 17),
    minDur: Math.max(0, parseFloat($('qcMinDur').value) || 0),
    maxDur: Math.max(1, parseFloat($('qcMaxDur').value) || 7),
  };
  persistSettings(); renderQC(); fillEditorForm(true);
  toast(L('تم حفظ الإعدادات ✅','Settings saved ✅'));
});
$('setLang').addEventListener('change', e => { state.lang = e.target.value; applyLang(); persistSettings(); });
$('setTheme').addEventListener('change', e => { state.theme = e.target.value; applyTheme(); persistSettings(); });

/* ================= transcription ================= */
$('btnTranscribeSample').addEventListener('click', async () => {
  const btn = $('btnTranscribeSample'); btn.disabled = true;
  $('transStatus').textContent = L('🎙 جاري تفريغ صوت الفيلم التجريبي بـ Whisper… قد يستغرق حتى دقيقة.','🎙 Transcribing the sample film with Whisper… may take up to a minute.');
  try {
    const r = await apiPost('/api/transcribe-sample', {});
    const cues = (r.cues || []).map(c => ({start:c.start, end:c.end, text:c.text, translated:''}));
    if (!cues.length) throw new Error(L('لم يتم العثور على كلام في الصوت','No speech found in the audio'));
    const ep = newEpisode('Whisper_SampleFilm.' + (r.language || 'auto') + '.srt', cues);
    if (!state.project){
      setCurrentProject(normalizeProject({name: L('تفريغ Whisper (تجريبي)','Whisper transcription (sample)'),
        source: r.language || 'en', target:'ar', preset:'cinematic', glossary:[], episodes:[ep], epIndex:0}));
    } else {
      state.project.episodes.push(ep); state.project.epIndex = state.project.episodes.length - 1;
    }
    state.selIdx = 0;
    $('transStatus').textContent = `✅ ${cues.length} ${L('جملة مفرّغة','lines transcribed')} · ${L('اللغة المكتشفة','detected language')}: ${esc(langName(r.language || ''))}`;
    $('btnTranscribeToEditor').classList.remove('hidden');
    saveProject(false);
    toast(L('اكتمل التفريغ الصوتي 🎙','Transcription complete 🎙'));
  } catch(e){
    $('transStatus').textContent = '⚠️ ' + e.message;
    toast(errMsg(e));
  }
  btn.disabled = false;
});
$('btnTranscribeToEditor').addEventListener('click', () => { showView('app'); switchPage('editor'); });

/* ================= upload your own video: transcribe + translate ================= */
const VID_OK = /\.(mp4|mov|mkv|webm|avi|m4v|mp3|wav|m4a|ogg|flac|aac|opus)$/i;
let pendingVideo = null;
function fmtSize(n){
  if (!n) return '0 B';
  const u = ['B','KB','MB','GB']; let i = 0;
  while (n >= 1024 && i < 3){ n /= 1024; i++; }
  return n.toFixed(i ? 1 : 0) + ' ' + u[i];
}
function setVidStatus(t){ $('vidStatus').textContent = t || ''; }
(function fillWhTarget(){
  const sel = $('whTarget'); if (!sel) return;
  sel.innerHTML = LANGS.map(([c, ar, native]) => `<option value="${c}">${esc(ar)} · ${esc(native)}</option>`).join('');
  const def = isAr() ? 'ar' : 'en';
  sel.value = LANGS.some(l => l[0] === def) ? def : 'ar';
})();
function showWhPreview(src, isAudio){
  const v = $('whPreview'), a = $('whPreviewAudio');
  if (isAudio){
    v.classList.add('hidden'); if (v.getAttribute('src')){ v.pause(); v.removeAttribute('src'); v.load(); }
    a.src = src; a.load(); a.classList.remove('hidden');
  } else {
    a.classList.add('hidden'); if (a.getAttribute('src')){ a.pause(); a.removeAttribute('src'); a.load(); }
    v.src = src; v.load(); v.classList.remove('hidden');
  }
}
function pickVideoFile(file){
  if (!file) return;
  if (!VID_OK.test(file.name)){ toast(L('صيغة غير مدعومة — ارفع فيديو أو ملف صوتي','Unsupported format — upload a video or audio file')); return; }
  if (file.size > 4 * 1024 * 1024 * 1024){ setVidStatus(L('⚠️ الملف أكبر من الحد الأقصى (4GB) — قلّص حجمه أو قصّ منه جزءاً وجرّب مرة أخرى','⚠️ File exceeds the 4GB limit — trim or compress it and try again')); toast(L('الملف أكبر من 4GB','File exceeds 4GB')); return; }
  if (pendingVideo?.objUrl) URL.revokeObjectURL(pendingVideo.objUrl);
  pendingVideo = {file, objUrl: URL.createObjectURL(file)};
  $('vidFileName').textContent = `🎬 ${file.name} · ${fmtSize(file.size)}`;
  showWhPreview(pendingVideo.objUrl, /^audio\//.test(file.type || '') || AUD_EXT.test(file.name));
  $('btnUploadTranscribe').disabled = false;
  $('btnVidToEditor').classList.add('hidden');
  setVidStatus(L('الفيديو جاهز — دوس «ابدأ» وهيتفرغ ويتترجم تلقائياً 🎙','Video ready — press Start and it will transcribe & translate 🎙'));
}
const vidDrop = $('vidDrop');
['dragenter','dragover'].forEach(ev => vidDrop.addEventListener(ev, e => { e.preventDefault(); vidDrop.classList.add('drag'); }));
['dragleave','drop'].forEach(ev => vidDrop.addEventListener(ev, e => { e.preventDefault(); vidDrop.classList.remove('drag'); }));
vidDrop.addEventListener('drop', e => pickVideoFile(e.dataTransfer.files?.[0]));
$('vidFileInput').addEventListener('change', e => { pickVideoFile(e.target.files?.[0]); e.target.value = ''; });
function xhrUpload(file, onProgress){
  return new Promise((resolve, reject) => {
    const fd = new FormData(); fd.append('file', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload-media');
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(Math.round(e.loaded / e.total * 100)); };
    xhr.onload = () => {
      try { const r = JSON.parse(xhr.responseText); xhr.status === 200 ? resolve(r) : reject(new Error((xhr.status === 405 || xhr.status === 404) ? L('المعاينة الحالية بدون سيرفر خلفي — بدّل للمعاينة الحية (Live Preview) ثم أعد المحاولة','This preview has no backend server — switch to the Live Preview and try again') : (r.error || ('HTTP ' + xhr.status)))); }
      catch { reject(new Error('HTTP ' + xhr.status)); }
    };
    xhr.onerror = () => reject(new Error(L('فشل الاتصال أثناء الرفع','Upload connection failed')));
    xhr.send(fd);
  });
}
const UPLOAD_CHUNK = 4 * 1024 * 1024;
function newUploadId(){
  const b = new Uint8Array(8); crypto.getRandomValues(b);
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function uploadChunked(file, onProgress){
  const id = newUploadId();
  const total = Math.max(1, Math.ceil(file.size / UPLOAD_CHUNK));
  let sent = 0;
  async function sendChunk(i){
    const fd = new FormData();
    fd.append('file', file.slice(i * UPLOAD_CHUNK, (i + 1) * UPLOAD_CHUNK));
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++){
      try {
        const res = await fetch('/api/upload-chunk?upload_id=' + id + '&index=' + i, {method: 'POST', body: fd});
        const r = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((res.status === 405 || res.status === 404) ? L('المعاينة الحالية بدون سيرفر خلفي — بدّل للمعاينة الحية (Live Preview) ثم أعد المحاولة','This preview has no backend server — switch to the Live Preview and try again') : (r.error || ('HTTP ' + res.status)));
        return;
      } catch(e){ lastErr = e; await sleep(800 * (attempt + 1)); }
    }
    throw new Error(L(`فشل رفع الجزء ${i + 1} من ${total} — تأكد من الاتصال وحاول مرة أخرى: `, `Failed to upload part ${i + 1} of ${total} — check your connection and retry: `) + (lastErr?.message || ''));
  }
  const CONC = 3;
  let next = 0, firstErr = null;
  async function worker(){
    while (next < total && !firstErr){
      const i = next++;
      try { await sendChunk(i); }
      catch(e){ firstErr = e; return; }
      sent++;
      onProgress(Math.round(sent / total * 100));
    }
  }
  await Promise.all(Array.from({length: Math.min(CONC, total)}, worker));
  if (firstErr) throw firstErr;
  return apiPost('/api/upload-complete', {upload_id: id, name: file.name, total_chunks: total});
}
async function uploadSmart(file, onProgress){
  if (file.size <= 16 * 1024 * 1024){
    try { return await xhrUpload(file, onProgress); }
    catch (e) { /* fall back to chunked upload below */ }
  }
  return uploadChunked(file, onProgress);
}
async function pollJob(jobId, onTick){
  for (;;){
    const j = await apiGet('/api/jobs/' + jobId);
    if (onTick) onTick(j);
    if (j.status === 'done') return j.result;
    if (j.status === 'failed') throw new Error(j.error || L('فشل التفريغ الصوتي','Transcription failed'));
    await sleep(1000);
  }
}
async function transcribeUploadedMedia(up){
  const jobWrap = $('vidJobWrap'), jobBar = $('vidJobBar');
  jobWrap.classList.remove('hidden'); jobBar.style.width = '2%';
  setVidStatus(L('✅ تم الرفع — جاري التفريغ الصوتي بـ Whisper…','✅ Uploaded — transcribing with Whisper…'));
  const tr = await apiPost('/api/transcribe', {upload_id: up.id, language: $('whLang').value});
  const res = await pollJob(tr.job_id, j => {
    if (j.status === 'running'){
      jobBar.style.width = Math.max(2, j.progress || 0) + '%';
      setVidStatus((j.progress || 0) > 0 ? L(`🎙 جاري التفريغ… ${j.progress || 0}%`, `🎙 Transcribing… ${j.progress || 0}%`) : L('🎙 جاري تجهيز محرك Whisper وتحليل الصوت… أول مرة قد تأخذ لحظات إضافية','🎙 Initializing Whisper and analyzing audio… the first run may take a bit longer'));
    }
  });
  const cues = (res.cues || []).map(c => ({start:c.start, end:c.end, text:c.text, translated:''}));
  if (!cues.length) throw new Error(L('لم يتم العثور على كلام واضح في الصوت — جرّب تحديد لغة الصوت يدوياً أو ملفاً أوضح','No clear speech found in the audio — try selecting the audio language manually or a clearer file'));
  jobBar.style.width = '100%';
  const baseName = (up.name || 'video').replace(/\.[^.]+$/, '');
  let ep = newEpisode(baseName + '.srt', cues);
  ep.mediaUrl = up.url; ep.mediaName = up.name;
  const target = $('whTarget').value || (isAr() ? 'ar' : 'en');
  const source = res.language || 'auto';
  if (!state.project){
    setCurrentProject(normalizeProject({name: baseName, source, target, preset:'cinematic', glossary:[], episodes:[ep], epIndex:0}));
  } else {
    state.project.episodes.push(ep);
    state.project.epIndex = state.project.episodes.length - 1;
    state.project.target = target;
    if (!state.project.source || state.project.source === 'auto') state.project.source = source;
  }
  ep = state.project.episodes[state.project.epIndex] || ep;
  state.selIdx = 0;
  showWhPreview(up.url, AUD_EXT.test(up.url));
  let msg = `✅ ${cues.length} ${L('جملة مفرّغة','lines transcribed')} · ${L('لغة الصوت','audio language')}: ${esc(langName(source))}`;
  if ($('whAutoTranslate').checked){
    setVidStatus(msg + ` · ${L('جاري الترجمة إلى','translating to')} ${esc(langName(target))}…`);
    const trRes2 = await translateCuesPool(ep, cues.map((_, i) => i), (n) => {
      setVidStatus(msg + ` · ${L('الترجمة','translation')}: ${n}/${cues.length}`);
    });
    let okN = trRes2.okN, failN = trRes2.failN;
    msg += failN ? ` · ⚠️ ${failN} ${L('جملة فشلت (تقدر تترجمها من المحرر)','lines failed (re-translate in the editor)')}` : ` · ✅ ${L('تمت الترجمة كلها','fully translated')}`;
  }
  setVidStatus(msg);
  $('btnVidToEditor').classList.remove('hidden');
  saveProject(false);
  toast(L('جاهز! الفيديو اتفرغ واتترجم 🎉','Done! Transcribed & translated 🎉'));
}
$('btnUploadTranscribe').addEventListener('click', async () => {
  if (!pendingVideo) return;
  const btn = $('btnUploadTranscribe'); btn.disabled = true;
  const upWrap = $('vidUpWrap'), upBar = $('vidUpBar');
  try {
    upWrap.classList.remove('hidden'); upBar.style.width = '0%';
    setVidStatus(L('⬆ جاري رفع الفيديو إلى السيرفر…','⬆ Uploading your video…'));
    const up = await uploadSmart(pendingVideo.file, p => {
      upBar.style.width = p + '%';
      setVidStatus(L(`⬆ رفع الفيديو… ${p}%`, `⬆ Uploading… ${p}%`));
    });
    await transcribeUploadedMedia(up);
  } catch(e){
    setVidStatus('⚠️ ' + e.message);
    toast(errMsg(e));
  }
  btn.disabled = false;
});
function extractUrl(raw){
  const s = (raw || '').trim();
  let m = s.match(/https?:\/\/[^\s<>"']+/i);
  if (m) return m[0].replace(/[)\]}.,;]+$/, '');
  m = s.match(/(?:www\.)?[\w-]+(?:\.[\w-]+)+(?:\/[^\s<>"']*)?/i);
  if (m && m[0].includes('.')) return ('https://' + m[0]).replace(/[)\]}.,;]+$/, '');
  return '';
}
$('btnToggleCookies').addEventListener('click', () => $('cookiesBox').classList.toggle('hidden'));
$('btnFetchUrl').addEventListener('click', async () => {
  const btn = $('btnFetchUrl');
  const url = extractUrl($('vidUrlInput').value || '');
  if (!url){ toast(L('📋 الصق رابط الفيديو هنا — يوتيوب أو أي موقع أو Google Drive','📋 Paste the video link here — YouTube, any website, or Google Drive')); return; }
  btn.disabled = true;
  const upWrap = $('vidUpWrap'), upBar = $('vidUpBar');
  try {
    upWrap.classList.remove('hidden'); upBar.style.width = '2%';
    setVidStatus(L('🔗 جاري جلب الفيديو من الرابط…','🔗 Fetching the media from your link…'));
    const _ck = ($('vidCookiesInput') && $('vidCookiesInput').value || '').trim();
    const fj = await apiPost('/api/fetch-url', _ck ? {url, cookies: _ck} : {url});
    const up = await pollJob(fj.job_id, j => {
      if (j.status === 'running'){
        const p = j.progress || 0;
        upBar.style.width = Math.max(2, p) + '%';
        setVidStatus(p > 0 ? L(`🔗 جاري تنزيل الفيديو من الرابط… ${p}%`, `🔗 Downloading from your link… ${p}%`) : L('🔗 جاري الاتصال بالرابط…','🔗 Connecting to your link…'));
      }
    });
    upWrap.classList.add('hidden');
    showWhPreview(up.url, AUD_EXT.test(up.url));
    const _ci = $('vidCookiesInput'); if (_ci) _ci.value = '';
    $('vidFileName').textContent = `🔗 ${up.name} · ${(up.size / 1048576).toFixed(1)} MB`;
    await transcribeUploadedMedia(up);
  } catch(e){
    setVidStatus('⚠️ ' + e.message);
    toast(errMsg(e));
  }
  btn.disabled = false;
});
$('btnVidToEditor').addEventListener('click', () => { showView('app'); switchPage('editor'); });


/* ================= admin ================= */
async function loadAdmin(){
  const box = $('adminStats'), prov = $('adminProviders');
  if (!state.user || state.user.role !== 'admin'){
    box.innerHTML = `<div class="stat-card" style="grid-column:1/-1"><div class="stat-num" style="font-size:18px;background:none;color:var(--muted);-webkit-text-fill-color:var(--muted)">🔒 ${L('لوحة الإدارة متاحة لحساب المدير (أول حساب يُنشأ على السيرفر).','Admin panel is available to the admin account (the first account created on the server).')}</div></div>`;
    prov.innerHTML = '';
    return;
  }
  try {
    const s = await apiGet('/api/admin/stats');
    const cfg = await apiGet('/api/config');
    const card = (n, v) => `<div class="stat-card"><div class="stat-num">${v}</div><label>${n}</label></div>`;
    box.innerHTML = card(L('المستخدمون','Users'), s.users) + card(L('المشاريع','Projects'), s.projects) +
      card(L('رسائل التواصل','Contact messages'), s.messages) + card(L('قاعدة البيانات','Database') + ' KB', s.db_size_kb);
    const row = (name, ok) => `<div class="gloss-item"><span>${esc(name)}</span><b style="color:${ok ? 'var(--success)' : 'var(--error)'}">${ok ? '✓ ' + L('مهيأ','Configured') : '✕ ' + L('غير مهيأ','Not configured')}</b></div>`;
    prov.innerHTML =
      row('MyMemory (default)', cfg.providers.mymemory) +
      row('OpenAI (GPT)', cfg.providers.openai) +
      row('Google Gemini', cfg.providers.gemini) +
      row('DeepL', cfg.providers.deepl) +
      row('Stripe Payments', cfg.stripe_configured) +
      row('Whisper (faster-whisper)', cfg.whisper_available) +
      row('Whisper Cloud (paid)', cfg.providers.cloud_transcription) +
      `<p class="hint" style="margin-top:12px">${L('أضف المفاتيح في ملف .env بجانب السيرفر ثم أعد تشغيله — المفاتيح تُقرأ من السيرفر فقط ولا تظهر في الواجهة أبدًا.','Add keys to the .env file next to the server and restart it — keys are read server-side only and never shown in the frontend.')}</p>`;
  } catch(e){
    box.innerHTML = `<div class="stat-card" style="grid-column:1/-1"><div class="stat-num" style="font-size:16px;background:none;color:var(--error);-webkit-text-fill-color:var(--error)">⚠️ ${esc(e.message)}</div></div>`;
  }
}
$('btnRefreshAdmin').addEventListener('click', loadAdmin);

/* ================= init ================= */
function init(){
  fillSelect($('pSource'), 'en', true);
  fillSelect($('pTarget'), 'ar', false);
  fillSelect($('demoTgt'), 'ar', false);
  $('langChips').innerHTML = LANGS.map(([c,ar,native]) =>
    `<span class="chip"><b>${esc(ar)}</b> · ${esc(native)}</span>`).join('');
  // restore settings into inputs
  const qc = state.settings.qc;
  $('qcMaxLines').value = qc.maxLines; $('qcMaxChars').value = qc.maxChars; $('qcCPS').value = qc.cps;
  $('qcMinDur').value = qc.minDur; $('qcMaxDur').value = qc.maxDur;
  syncStyleInputs();
  applyTheme(); applyLang(); updateAuthUI();
  renderGloss(); renderEpList(); renderDashboard(false);
  // try restore previous translation project (guest) or session (user)
  fetch('/api/me').then(r => r.ok ? r.json() : null).then(async me => {
    if (me?.user){
      state.user = me.user; updateAuthUI(); await loadProjectsList();
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem('ct_demo_project') || 'null');
        if (saved && saved.episodes?.length) setCurrentProject(normalizeProject(saved));
      } catch(e){}
    }
  }).catch(() => {});
  // versions restore (delegated, modal content is dynamic)
  $('infoBody').addEventListener('click', async e => {
    const b = e.target.closest('[data-restore-ver]');
    if (!b || !state.project) return;
    const v = state.project.versions?.[+b.dataset.restoreVer];
    if (!v?.data) return;
    pushHistory();
    state.project.episodes = v.data.episodes;
    state.project.glossary = v.data.glossary || [];
    state.draftGlossary = state.project.glossary;
    state.selIdx = 0;
    $('infoModal').classList.add('hidden');
    afterCuesChanged(true); saveProject(false);
    toast(L('تم استرجاع النسخة ✅','Version restored ✅'));
  });
}
init();

/* ===== backend reachability banner (static preview guidance) ===== */
(async () => {
  try {
    const r = await fetch('/api/health', {cache: 'no-store'});
    const d = await r.json();
    if (r.ok && d && d.ok) return;
    throw new Error('no backend');
  } catch (e) {
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;top:0;inset-inline:0;z-index:200;background:#7c2d12;color:#fff;padding:10px 14px;font-size:13.5px;line-height:1.7;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.4);font-family:inherit';
    bar.innerHTML = '⚠️ هذه المعاينة ثابتة بدون سيرفر — الرفع والتفريغ مش هيشتغلوا هنا. من قائمة العرض (Preview) فوق اختر المعاينة الحية (Live Preview / اسم السيرفر) بدل معاينة الملف.';
    document.body.prepend(bar);
    document.body.style.paddingTop = '52px';
  }
})();
