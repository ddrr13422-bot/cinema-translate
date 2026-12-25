"""Cinema Translate — Phase 1 backend (Python stdlib only, no pip deps required).

Features: local auth (SQLite, hashed passwords, sessions), projects CRUD,
subtitle translation (MyMemory default; OpenAI/Gemini/DeepL via env keys),
assistant endpoint, ZIP/DOCX export, optional Whisper sample transcription,
static site serving with Range support for the sample film.

Run:  python3 server.py   (PORT env, default 8000; binds 0.0.0.0)
Config: see .env.example — real secrets are read from environment only.
"""
import os, json, re, mimetypes, sqlite3, hashlib, hmac, secrets, time, zipfile, threading, mmap, shutil, gc
import io
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, urlencode, quote, parse_qs
import urllib.request, urllib.error
import xml.etree.ElementTree as ET

SITE_DIR = os.path.dirname(os.path.abspath(__file__))
def _resolve_sample_film():
    for cand in (os.environ.get('SAMPLE_FILM_PATH', ''),
                 os.path.join(SITE_DIR, 'sample-film.mp4'),
                 '/home/user/THE_VETERINARIAN_Guardian_of_Animal_and_Human_Health_120s.mp4'):
        if cand and os.path.isfile(cand):
            return cand
    return None
SAMPLE_FILM = _resolve_sample_film()
PORT = int(os.environ.get('PORT', '8000'))
DB_PATH = os.environ.get('CT_DB_PATH', os.path.join(SITE_DIR, 'data', 'app.db'))
UPLOAD_DIR = os.environ.get('CT_UPLOAD_DIR', os.path.join(SITE_DIR, 'data', 'uploads'))
MAX_UPLOAD_BYTES = int(os.environ.get('MAX_UPLOAD_MB', '4096')) * 1024 * 1024
MEDIA_EXTS = {'.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v', '.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', '.opus'}

ALLOWED = {
    'ar','en','fr','es','de','it','pt','nl','sv','da','no','fi','pl','cs','ro','hu',
    'el','ru','uk','bg','hr','sr','tr','hi','ur','fa','bn','ta','te','ml','th','vi',
    'id','ms','zh','ja','ko','he','am','sw','az','kk','uz','ha','yo','so','ka',
}
MM_MAP = {'zh': 'zh-CN'}

# ---------------------------------------------------------------- database
def db_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    return conn

def init_db():
    with db_conn() as c:
        c.executescript('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            name TEXT NOT NULL DEFAULT 'بدون عنوان',
            source_lang TEXT DEFAULT 'auto', target_lang TEXT DEFAULT 'ar',
            preset TEXT DEFAULT 'cinematic',
            data_json TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id, updated_at DESC);
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT, email TEXT, subject TEXT, message TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS reset_codes (
            email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL);
        ''')

def hash_pw(pw):
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac('sha256', pw.encode(), salt, 200000)
    return salt.hex() + ':' + dk.hex()

def verify_pw(pw, stored):
    try:
        salt_hex, dk_hex = stored.split(':')
        dk = hashlib.pbkdf2_hmac('sha256', pw.encode(), bytes.fromhex(salt_hex), 200000)
        return hmac.compare_digest(dk.hex(), dk_hex)
    except Exception:
        return False

# ---------------------------------------------------------------- language detect
STOPWORDS = {
    'en': {'the','is','are','and','of','to','in','that','it','was','for','on','with','they','this','have','from','you','we','your','can','say','her','would','make','one'},
    'fr': {'le','la','les','de','des','du','un','une','et','est','au','aux','en','dans','que','qui','il','elle','nous','vous','je','tu','pour','pas','plus','par','avec','sur','son','ses','leur','être','avoir','fait','peut'},
    'es': {'el','la','los','las','de','un','una','y','es','en','que','del','se','por','para','con','no','su','al','lo','como','más','pero','le','ya','este','porque','cuando','muy','sin','sobre','también','hasta','hay','donde','quien','desde','todo','todos','uno'},
    'de': {'der','die','und','in','den','von','zu','mit','sich','des','auf','für','ist','im','dem','nicht','ein','eine','als','auch','es','an','werden','aus','er','hat','dass','sie','nach','wird','bei','einer','um','am','sind','noch','wie','einem','über','einen','nicht'},
    'it': {'il','lo','la','i','gli','le','di','un','una','uno','e','è','in','che','non','si','per','con','del','della','dei','delle','nel','nella','sul','sulla','tra','fra','come','più','anche','questo','questa','sono','essere','avere','noi','voi','lui','lei'},
    'pt': {'o','a','os','as','de','um','uma','uns','umas','e','é','em','que','do','da','dos','das','no','na','por','pelo','pela','para','com','não','se','como','mais','mas','ao','à','seu','sua','ele','ela','nós','você','este','esta','isso','são','ser','ter'},
    'nl': {'de','het','een','van','en','in','op','te','dat','die','zijn','was','ik','hij','zij','wij','u','mijn','haar','hun','dit','deze','aan','bij','ook','maar','als','om','nog','door','worden','heeft','kunnen'},
    'sv': {'och','det','att','i','en','jag','hon','som','han','på','den','med','var','sig','för','så','till','är','men','ett','om','hade','de','av','mig','dig','inte','har','du','vi','ni','man','när','över','från','skulle'},
    'da': {'og','det','at','i','en','jeg','hun','som','han','på','den','med','var','sig','for','så','til','er','men','et','om','havde','de','af','mig','dig','ikke','har','du','vi','man','når','over','fra'},
    'fi': {'ja','on','se','että','ei','kun','niin','kuin','mutta','ovat','ole','jos','tai','vain','myös','jo','minä','sinä','hän','me','te','he','tämä','nämä','tulla','olla','tehdä','voida','mennä'},
    'pl': {'i','w','nie','to','się','na','z','o','do','że','jest','są','jak','ale','za','co','tak','a','przy','także','przez','od','dla','nad','pod','kiedy','gdzie','kto','ten','ta','ci','te','być','mieć','móc'},
    'cs': {'a','v','se','na','je','to','z','o','do','že','jsou','jak','ale','za','co','tak','při','také','přes','od','pro','nad','pod','když','kde','kdo','ten','ta','ti','ty','být','mít','moci'},
    'ro': {'și','cel','care','este','în','de','la','un','o','nu','pentru','cu','pe','că','se','să','din','mai','fost','fie','aceasta','acest','noi','voi','el','ea','ei','ele','eu','tu','putea','face'},
    'tr': {'ve','bir','bu','da','de','için','ile','ne','çok','daha','en','gibi','sonra','önce','kadar','olarak','ben','sen','o','biz','siz','onlar','şu','ol','oldu','olmak','yapmak','etmek','gitmek','gelmek'},
    'id': {'dan','yang','di','itu','ini','untuk','adalah','dengan','tidak','pada','juga','akan','dari','oleh','sebagai','tentang','ketika','mana','siapa','dia','mereka','kami','kita','saya','kamu','ia','sudah','sedang','telah','belum','bisa','dapat'},
    'vi': {'và','là','của','trong','được','một','người','này','đó','không','có','cho','với','những','khi','đã','sẽ','cũng','như','về','từ','đến','trên','dưới','giữa','tôi','bạn','anh','chị','em','họ','chúng','các','đây','kia'},
}

def script_ratio(text, lo, hi):
    chars = [c for c in text if not c.isspace()]
    if not chars: return 0.0
    return sum(1 for c in chars if lo <= ord(c) <= hi) / len(chars)

def detect_language(text):
    if script_ratio(text, 0x0600, 0x06FF) > 0.25 or script_ratio(text, 0x0750, 0x077F) > 0.25 or script_ratio(text, 0xFB50, 0xFDFF) > 0.25:
        if any(c in text for c in 'گچپژ'): return 'fa'
        if any(c in text for c in 'ےڑں') and any(c in text for c in 'ٹڈڑے'): return 'ur'
        return 'ar'
    if script_ratio(text, 0x0590, 0x05FF) > 0.25: return 'he'
    if script_ratio(text, 0x0370, 0x03FF) > 0.25: return 'el'
    if script_ratio(text, 0x0400, 0x04FF) > 0.25:
        if any(c in text for c in 'іїєґІЇЄҐ'): return 'uk'
        if any(c in text for c in 'ћђџЋЂЏ'): return 'sr'
        return 'ru'
    if script_ratio(text, 0x0900, 0x097F) > 0.25: return 'hi'
    if script_ratio(text, 0x0980, 0x09FF) > 0.25: return 'bn'
    if script_ratio(text, 0x0B80, 0x0BFF) > 0.25: return 'ta'
    if script_ratio(text, 0x0C00, 0x0C7F) > 0.25: return 'te'
    if script_ratio(text, 0x0D00, 0x0D7F) > 0.25: return 'ml'
    if script_ratio(text, 0x0E00, 0x0E7F) > 0.25: return 'th'
    if script_ratio(text, 0xAC00, 0xD7AF) > 0.25 or script_ratio(text, 0x1100, 0x11FF) > 0.2: return 'ko'
    if script_ratio(text, 0x3040, 0x30FF) > 0.15: return 'ja'
    if script_ratio(text, 0x4E00, 0x9FFF) > 0.25: return 'zh'
    if script_ratio(text, 0x10A0, 0x10FF) > 0.25: return 'ka'
    if script_ratio(text, 0x1200, 0x137F) > 0.25: return 'am'
    if any(0x1EA0 <= ord(c) <= 0x1EF9 for c in text): return 'vi'
    if 'ß' in text: return 'de'
    if 'ñ' in text: return 'es'
    if any(c in text for c in 'ãõÃÕ'): return 'pt'
    if any(c in text for c in 'ğşİıĞŞ'): return 'tr'
    tokens = re.findall(r"[a-zà-ÿ']+", text.lower())
    if not tokens: return 'en'
    best, best_score = 'en', -1
    for lang, words in STOPWORDS.items():
        score = sum(1 for t in tokens if t in words)
        if score > best_score:
            best, best_score = lang, score
    return best

# ---------------------------------------------------------------- translation providers
def chunk_text(text, max_chars=450):
    words = re.findall(r'\S+\s*', text)
    chunks, cur = [], ''
    for w in words:
        if len(w) > max_chars:
            if cur: chunks.append(cur); cur = ''
            for i in range(0, len(w), max_chars):
                chunks.append(w[i:i+max_chars])
            continue
        if len(cur) + len(w) > max_chars and cur:
            chunks.append(cur); cur = w
        else:
            cur += w
    if cur: chunks.append(cur)
    return chunks or [text]

def _req_json(url, payload=None, headers=None, timeout=30):
    data = json.dumps(payload).encode('utf-8') if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode('utf-8'))

_MM_DEAD_UNTIL = 0.0
_PAID_DEAD_UNTIL = {}

def _paid_ready(name):
    if time.time() < _PAID_DEAD_UNTIL.get(name, 0):
        return False
    if name == 'openai':
        return bool(os.environ.get('OPENAI_API_KEY'))
    if name == 'gemini':
        return bool(os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY'))
    if name == 'deepl':
        return bool(os.environ.get('DEEPL_API_KEY'))
    return False

def _paid_mark_dead(name, exc):
    if isinstance(exc, urllib.error.HTTPError) and getattr(exc, 'code', None) in (401, 403, 429, 456):
        _PAID_DEAD_UNTIL[name] = time.time() + 1800

def translate_mymemory(text, src, tgt, context=None, style=None, glossary=None):
    global _MM_DEAD_UNTIL
    if time.time() < _MM_DEAD_UNTIL:
        raise RuntimeError('MyMemory quota exhausted - local fallback in use')
    out = []
    for ch in chunk_text(text):
        params = urlencode({'q': ch, 'langpair': f'{MM_MAP.get(src,src)}|{MM_MAP.get(tgt,tgt)}'})
        last = None
        quota_dead = False
        for attempt in range(3):
            try:
                req = urllib.request.Request('https://api.mymemory.translated.net/get?' + params,
                                             headers={'User-Agent': 'CinemaTranslate/1.0'})
                with urllib.request.urlopen(req, timeout=20) as r:
                    data = json.loads(r.read().decode('utf-8'))
                txt = data.get('responseData', {}).get('translatedText', '')
                if str(data.get('responseStatus', '')) != '200' or data.get('quotaFinished') or 'MYMEMORY WARNING' in txt or 'USED ALL AVAILABLE' in txt:
                    raise RuntimeError(f"MyMemory unavailable (status={data.get('responseStatus')})")
                out.append(txt)
                last = None
                break
            except urllib.error.HTTPError as e:
                last = e
                if e.code == 429:
                    _MM_DEAD_UNTIL = time.time() + 1800
                    quota_dead = True
                    break
                if attempt < 2:
                    time.sleep(1.5 * (2 ** attempt))
            except Exception as e:
                last = e
                if attempt < 2:
                    time.sleep(1.5 * (2 ** attempt))
        if quota_dead:
            raise RuntimeError('MyMemory daily quota exhausted')
        if last is not None:
            raise last
    return ''.join(out)

_ARGOS_MODELS = {
    ('en', 'ar'): ('translate-en_ar-1_0', 'https://argos-net.com/v1/translate-en_ar-1_0.argosmodel'),
    ('ar', 'en'): ('translate-ar_en-1_0', 'https://argos-net.com/v1/translate-ar_en-1_0.argosmodel'),
}
_ARGOS_CACHE = {}
_ARGOS_LOCK = threading.Lock()
_ARGOS_DIR = os.environ.get('ARGOS_MODEL_DIR', '/tmp/argos_models')

def _argos_load(src, tgt):
    key = (src, tgt)
    if key in _ARGOS_CACHE:
        return _ARGOS_CACHE[key]
    with _ARGOS_LOCK:
        if key in _ARGOS_CACHE:
            return _ARGOS_CACHE[key]
        info = _ARGOS_MODELS.get(key)
        if not info:
            raise RuntimeError(f'Argos local: no model for {src}->{tgt}')
        if _whisper_models:
            _whisper_models.clear()
            gc.collect()
        import sentencepiece as spm, ctranslate2
        fname, url = info
        pkg_dir = os.path.join(_ARGOS_DIR, fname)
        inner = os.path.join(pkg_dir, f'{src}_{tgt}')
        if not os.path.isdir(os.path.join(inner, 'model')):
            os.makedirs(_ARGOS_DIR, exist_ok=True)
            arch = os.path.join(_ARGOS_DIR, fname + '.argosmodel')
            if not os.path.exists(arch):
                req = urllib.request.Request(url, headers={'User-Agent': 'CinemaTranslate/1.0'})
                with urllib.request.urlopen(req, timeout=300) as r, open(arch, 'wb') as f:
                    shutil.copyfileobj(r, f, 1024 * 256)
            with zipfile.ZipFile(arch) as z:
                z.extractall(pkg_dir)
        sp = spm.SentencePieceProcessor(model_file=os.path.join(inner, 'sentencepiece.model'))
        tr = ctranslate2.Translator(os.path.join(inner, 'model'), device='cpu', compute_type='int8')
        entry = (sp, tr, threading.Lock())
        _ARGOS_CACHE[key] = entry
        return entry

def translate_argos(text, src, tgt, context=None, style=None, glossary=None):
    sp, tr, lock = _argos_load(src, tgt)
    parts = []
    with _HEAVY_LOCK:
        for ch in chunk_text(text, 450):
            if not ch.strip():
                parts.append(ch)
                continue
            pieces = sp.encode_as_pieces(ch)
            with lock:
                res = tr.translate_batch([pieces])[0]
            toks = res.hypotheses[0] if getattr(res, 'hypotheses', None) else res.output()
            parts.append(sp.decode_pieces(toks))
    return ''.join(parts).strip()

def translate_libre(text, src, tgt, context=None, style=None, glossary=None):
    data = _req_json('https://libretranslate.com/translate',
                     {'q': text, 'source': src, 'target': tgt, 'format': 'text'},
                     {'Content-Type': 'application/json', 'User-Agent': 'CinemaTranslate/1.0'})
    if 'translatedText' not in data: raise RuntimeError('LibreTranslate: no translatedText')
    return data['translatedText']

def _llm_prompt(text, src, tgt, context, style, glossary, instruction=None):
    ctx = ''
    if context:
        lines = []
        for c in context[-6:]:
            lines.append(f"[{c.get('role','')}] {c.get('text','')} -> {c.get('translated','')}".strip())
        ctx = '\nDialogue context (for consistency only, translate ONLY the target line):\n' + '\n'.join(lines)
    glo = ''
    if glossary:
        glo = '\nTerminology glossary (use exactly):\n' + '\n'.join(f"{g.get('s','')} = {g.get('t','')}" for g in glossary if g.get('s'))
    sys = ('You are a professional cinematic subtitle translator. Translate naturally and '
           'idiomatically, preserving emotion, character voice and cultural references. '
           'Keep it concise enough for subtitles (max ~42 characters per line, 2 lines). '
           f'Source language: {src}. Target language: {tgt}. Style: {style or "professional cinematic"}.'
           + ('\nInstruction: ' + instruction if instruction else '') + ctx + glo)
    return sys

def translate_openai(text, src, tgt, context=None, style=None, glossary=None):
    key = os.environ.get('OPENAI_API_KEY', '')
    if not key: raise RuntimeError('OPENAI_API_KEY غير مهيأ في السيرفر (.env)')
    model = os.environ.get('OPENAI_MODEL', 'gpt-4o-mini')
    data = _req_json('https://api.openai.com/v1/chat/completions', {
        'model': model, 'temperature': 0.25,
        'messages': [
            {'role': 'system', 'content': _llm_prompt(text, src, tgt, context, style, glossary)},
            {'role': 'user', 'content': text}],
    }, {'Content-Type': 'application/json', 'Authorization': f'Bearer {key}'})
    return data['choices'][0]['message']['content'].strip()

def translate_gemini(text, src, tgt, context=None, style=None, glossary=None):
    key = os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY', '')
    if not key: raise RuntimeError('GEMINI_API_KEY غير مهيأ في السيرفر (.env)')
    model = os.environ.get('GEMINI_MODEL', 'gemini-2.0-flash')
    prompt = _llm_prompt(text, src, tgt, context, style, glossary) + '\n\nText to translate:\n' + text
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={quote(key)}"
    data = _req_json(url, {'contents': [{'parts': [{'text': prompt}]}],
                           'generationConfig': {'temperature': 0.25}},
                     {'Content-Type': 'application/json'})
    return data['candidates'][0]['content']['parts'][0]['text'].strip()

def translate_deepl(text, src, tgt, context=None, style=None, glossary=None):
    key = os.environ.get('DEEPL_API_KEY', '')
    if not key: raise RuntimeError('DEEPL_API_KEY غير مهيأ في السيرفر (.env)')
    host = 'https://api-free.deepl.com' if key.endswith(':fx') else 'https://api.deepl.com'
    form = {'text': text, 'target_lang': ('EN-US' if tgt == 'en' else 'ZH' if tgt == 'zh' else tgt.upper())}
    if src != 'auto':
        form['source_lang'] = 'EN' if src == 'en' else 'ZH' if src == 'zh' else src.upper()
    req = urllib.request.Request(host + '/v2/translate', data=urlencode(form).encode('utf-8'),
                                 headers={'Authorization': f'DeepL-Auth-Key {key}',
                                          'Content-Type': 'application/x-www-form-urlencoded'})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.loads(r.read().decode('utf-8'))
    return data['translations'][0]['text'].strip()

PROVIDERS = {
    'mymemory': translate_mymemory, 'argos': translate_argos, 'libre': translate_libre,
    'openai': translate_openai, 'gemini': translate_gemini, 'deepl': translate_deepl,
}

def translate_batch(texts, src, tgt):
    out = [''] * len(texts)
    failed = []
    groups = []
    cur = []
    cur_len = 0
    for i, t in enumerate(texts):
        add = len(t) + (1 if cur else 0)
        if cur and cur_len + add > 420:
            groups.append(cur)
            cur = []
            cur_len = 0
            add = len(t)
        cur.append(i)
        cur_len += add
    if cur:
        groups.append(cur)
    for g in groups:
        joined = '\n'.join(texts[i] for i in g)
        done = False
        if joined.strip():
            try:
                res, _det = translate_text(joined, src, tgt)
                lines = res.split('\n')
                if len(lines) == len(g):
                    for j, idx in enumerate(g):
                        out[idx] = lines[j]
                    done = True
            except Exception:
                done = False
        if not done:
            for idx in g:
                if not texts[idx].strip():
                    out[idx] = ''
                    continue
                try:
                    out[idx], _det = translate_text(texts[idx], src, tgt)
                except Exception:
                    failed.append(idx)
                    out[idx] = ''
    return out, failed

_T_CACHE = {}
def translate_text(text, src, tgt, provider=None, context=None, style=None, glossary=None):
    detected = None
    if src == 'auto':
        src = detect_language(text); detected = src
    if src not in ALLOWED or tgt not in ALLOWED:
        raise ValueError('لغة غير مدعومة')
    if src == tgt:
        return text, detected
    _ck = (text, src, tgt, provider or '')
    if provider in (None, 'mymemory', 'argos', 'libre') and _ck in _T_CACHE:
        return _T_CACHE[_ck], detected
    if provider and provider not in PROVIDERS:
        raise ValueError('مزود ترجمة غير معروف')
    _PAID = ('openai', 'gemini', 'deepl')
    order = []
    if provider: order.append(provider)
    configured = os.environ.get('TRANSLATION_PROVIDER', '').strip().lower()
    if configured in PROVIDERS and configured not in order: order.append(configured)
    for p in _PAID:
        if p not in order and _paid_ready(p): order.append(p)
    for p in ('mymemory', 'argos', 'libre'):
        if p not in order: order.append(p)
    errors = []
    for name in order:
        if name in _PAID and provider != name and not _paid_ready(name):
            continue
        try:
            _res = PROVIDERS[name](text, src, tgt, context, style, glossary)
            _PAID_DEAD_UNTIL.pop(name, None)
            if len(_T_CACHE) > 10000: _T_CACHE.clear()
            _T_CACHE[_ck] = _res
            return _res, detected
        except Exception as e:
            if name in _PAID: _paid_mark_dead(name, e)
            errors.append(f'{name}: {e}')
    raise RuntimeError('تعذّرت الترجمة حاليًا. حاول مرة أخرى بعد قليل. (' + '; '.join(errors[:2]) + ')')

def rule_fix(text):
    t = re.sub(r'\s+', ' ', text).strip()
    t = re.sub(r'\s+([،,.!؟?;:])', r'\1', t)
    t = re.sub(r'([،,.!؟?;:])([^\s])', r'\1 \2', t)
    t = re.sub(r'\b(\w+)( \1\b)+', r'\1', t, flags=re.I)
    if t and t[0].islower(): t = t[0].upper() + t[1:]
    return t

ASSISTANT_ACTIONS = {
    'natural': 'Rewrite the translation to sound completely natural and idiomatic, preserving emotion.',
    'shorter': 'Shorten the translation for subtitle readability (max 42 characters per line, 2 lines max), keeping the meaning.',
    'formal': 'Translate/rewrite in formal Modern Standard Arabic style.',
    'egyptian': 'Translate/rewrite in natural Egyptian Arabic dialect.',
    'emotional': 'Make the translation more emotional while keeping it natural for subtitles.',
    'grammar': 'Correct grammar and punctuation only; keep wording as close as possible.',
    'explain': 'Explain the meaning and any cultural reference in the target line, briefly, in the target language.',
}

def assistant(text, action, src, tgt, context=None, style=None, glossary=None):
    if action == 'fix':
        return {'result': rule_fix(text)}
    instruction = ASSISTANT_ACTIONS.get(action)
    if not instruction:
        raise ValueError('إجراء غير معروف')
    for name in ('openai', 'gemini'):
        try:
            res = PROVIDERS[name](text, src, tgt, context, style, glossary)
            return {'result': res}
        except RuntimeError as e:
            if 'غير مهيأ' in str(e):
                continue
            raise
        except Exception:
            continue
    raise RuntimeError('مساعد الذكاء الاصطناعي يحتاج مفتاح OpenAI أو Gemini مهيأ في السيرفر (.env) — actions التحرير الأساسية تعمل بدون مفتاح.')

# ---------------------------------------------------------------- whisper (optional)
_whisper_models = {}
_whisper_lock = threading.Lock()
_whisper_job_lock = threading.Lock()

def _get_whisper(name=None):
    import importlib.util
    if importlib.util.find_spec('faster_whisper') is None:
        raise RuntimeError('Whisper غير مثبّت على السيرفر — ثبّت faster-whisper لتفعيل التفريغ الصوتي (pip install faster-whisper)')
    name = name or os.environ.get('WHISPER_MODEL', 'base')
    with _whisper_lock:
        if name not in _whisper_models:
            _ARGOS_CACHE.clear()
            _trim()
            from faster_whisper import WhisperModel
            _whisper_models.clear()
            _trim()
            _whisper_models[name] = WhisperModel(name, device='cpu', compute_type='int8', cpu_threads=max(1, min(4, os.cpu_count() or 2)))
        return _whisper_models[name]

def _decode_audio(path):
    import subprocess
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    raw = subprocess.check_output([ff, '-v', 'error', '-i', path,
                                   '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
                                   '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'])
    import numpy as np
    return np.frombuffer(raw, dtype=np.float32).copy()

_CLOUD_WH_DEAD_UNTIL = 0.0
_HEAVY_LOCK = threading.Lock()

def _mark_cloud_wh_dead(exc):
    global _CLOUD_WH_DEAD_UNTIL
    if isinstance(exc, urllib.error.HTTPError) and getattr(exc, 'code', None) in (401, 403, 429):
        _CLOUD_WH_DEAD_UNTIL = time.time() + 1800

def _fix_ar_lang(cues, lang):
    if lang in ('fa', 'ur') and cues:
        text_all = ''.join(c['text'] for c in cues)
        letters = [ch for ch in text_all if ch.isalpha()]
        arabic = sum(1 for ch in letters if '\u0600' <= ch <= '\u06ff' or '\u0750' <= ch <= '\u077f' or '\ufb50' <= ch <= '\ufdff' or '\ufe70' <= ch <= '\ufeff')
        if letters and arabic / len(letters) > 0.5 and not any(ch in text_all for ch in 'گچپژ'):
            return 'ar'
    return lang

def _media_duration(path):
    try:
        import subprocess, imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        r = subprocess.run([ff, '-i', path], capture_output=True, text=True, timeout=60)
        m = re.search(r'Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)', r.stderr or '')
        if m:
            return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    except Exception:
        pass
    return 0.0

def _whisper_cloud_request(seg_path, key, model, language):
    boundary = '----ct' + secrets.token_hex(10)
    fields = [('model', model), ('response_format', 'verbose_json'), ('timestamp_granularities[]', 'segment')]
    if language:
        fields.append(('language', language))
    body = b''
    for k, v in fields:
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (boundary, k, v)).encode('utf-8')
    body += ('--%s\r\nContent-Disposition: form-data; name="file"; filename="%s"\r\nContent-Type: audio/wav\r\n\r\n' % (boundary, os.path.basename(seg_path))).encode('utf-8')
    with open(seg_path, 'rb') as fh:
        body += fh.read()
    body += ('\r\n--%s--\r\n' % boundary).encode('utf-8')
    req = urllib.request.Request('https://api.openai.com/v1/audio/transcriptions', data=body, headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'multipart/form-data; boundary=' + boundary})
    with urllib.request.urlopen(req, timeout=900) as r:
        return json.loads(r.read().decode('utf-8'))

def _transcribe_openai_cloud(path, language, on_progress=None):
    key = os.environ.get('WHISPER_API_KEY') or os.environ.get('OPENAI_API_KEY') or ''
    if not key:
        raise RuntimeError('cloud whisper key missing')
    model = os.environ.get('TRANSCRIBE_CLOUD_MODEL', 'whisper-1')
    dur = _media_duration(path)
    SEG = 480.0
    starts = [i * SEG for i in range(int(dur // SEG) + 1)] if dur > 0 else [0.0]
    import subprocess, tempfile, imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    tmpd = tempfile.mkdtemp(prefix='ctwh-')
    cues = []
    det_lang = language if (language and language != 'auto') else None
    try:
        for st in starts:
            seg_path = os.path.join(tmpd, 'seg.wav')
            subprocess.run([ff, '-y', '-v', 'error', '-ss', str(st), '-i', path, '-t', str(SEG), '-ac', '1', '-ar', '16000', seg_path], check=True, timeout=600)
            data = _whisper_cloud_request(seg_path, key, model, det_lang)
            if not det_lang and data.get('language'):
                det_lang = data['language']
            for seg in data.get('segments') or []:
                txt = (seg.get('text') or '').strip()
                if not txt:
                    continue
                cues.append({'start': int(round((st + float(seg.get('start', 0))) * 1000)), 'end': int(round((st + float(seg.get('end', 0))) * 1000)), 'text': txt})
            if on_progress and dur > 0:
                try: on_progress(min(99, 3 + int(((st + SEG) / dur) * 95)))
                except Exception: pass
    finally:
        shutil.rmtree(tmpd, ignore_errors=True)
    return {'cues': cues, 'language': _fix_ar_lang(cues, det_lang or 'en'), 'duration': round(dur, 2)}

def _trim():
    gc.collect()
    try:
        import ctypes
        ctypes.CDLL('libc.so.6').malloc_trim(0)
    except Exception:
        pass

def transcribe_media(path, language=None, on_progress=None):
    if language == 'auto':
        language = None
    _whp = os.environ.get('WHISPER_PROVIDER', 'auto').strip().lower()
    _whk = os.environ.get('WHISPER_API_KEY') or os.environ.get('OPENAI_API_KEY') or ''
    if _whp != 'local' and _whk and time.time() >= _CLOUD_WH_DEAD_UNTIL:
        try:
            if on_progress:
                try: on_progress(3)
                except Exception: pass
            return _transcribe_openai_cloud(path, language, on_progress)
        except Exception as _e:
            _mark_cloud_wh_dead(_e)
            print('cloud whisper failed (' + str(_e) + ') - falling back to local whisper', flush=True)
    model = _get_whisper()
    if on_progress:
        try: on_progress(3)
        except Exception: pass
    audio = _decode_audio(path)
    _trim()
    sr = 16000
    total = len(audio) / sr
    if on_progress and total > 0:
        try: on_progress(8)
        except Exception: pass
    CHUNK = 120.0
    _AR_PROMPT = 'أنا عايز أشرح لكم النهاردة طريقة الشغل، ودلوقتي هنشوف الحصة والجدول والمدرسة والطلاب والأنشطة، وبكرة والأسبوع اللي جاي هنعمل كده علشان الأولاد.'
    prompt = _AR_PROMPT if language == 'ar' else None
    lang = language or None
    detected = lang
    cues = []
    pos = 0.0
    while pos < total:
        end = min(total, pos + CHUNK)
        seg_audio = audio[int(pos * sr):int(end * sr)]
        def _run_chunk(vad):
            segments, info = model.transcribe(seg_audio, language=lang, vad_filter=vad, beam_size=3, initial_prompt=prompt)
            out = []
            for seg in segments:
                if not seg.text.strip():
                    continue
                out.append({'start': round((pos + seg.start) * 1000), 'end': round((pos + seg.end) * 1000), 'text': seg.text.strip()})
            return out, info
        chunk_cues, info = _run_chunk(True)
        if not chunk_cues:
            chunk_cues, info = _run_chunk(False)
        if not detected and info.language:
            detected = info.language
            lang = detected
            if lang == 'ar' and not prompt:
                prompt = _AR_PROMPT
        cues.extend(chunk_cues)
        del seg_audio
        _trim()
        if on_progress and total > 0:
            try: on_progress(min(99, 4 + int((end / total) * 95)))
            except Exception: pass
        pos = end
    lang = detected or language or 'en'
    lang = _fix_ar_lang(cues, lang)
    return {'cues': cues, 'language': lang, 'duration': round(total, 2)}

# ---------------------------------------------------------------- video render (burn subtitles into mp4)
RENDER_DIR = os.path.join(os.path.dirname(UPLOAD_DIR), 'renders')

def _ass_time(ms):
    ms = max(0, int(ms or 0))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    sec, rem = divmod(ms, 1000)
    return '%d:%02d:%02d.%02d' % (h, m, sec, rem // 10)

def _ass_color(hexcolor, opacity):
    # opacity: 0-100 (percent opaque). ASS colour is &HAABBGGRR (AA: 00 opaque, FF transparent)
    c = str(hexcolor or '#ffffff').lstrip('#')
    if len(c) != 6:
        c = 'ffffff'
    alpha = int(round(255 * (1 - max(0, min(100, opacity or 0)) / 100.0)))
    return '&H%02X%s%s%s' % (alpha, c[4:6].upper(), c[2:4].upper(), c[0:2].upper())

def _ass_escape(text):
    bs = chr(92)
    t = text or ''
    t = t.replace(bs, bs + bs)
    t = t.replace(chr(13) + chr(10), bs + 'N').replace(chr(10), bs + 'N').replace(chr(13), bs + 'N')
    return t

def _probe_video_res(path):
    try:
        import subprocess, imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        r = subprocess.run([ff, '-i', path], capture_output=True, text=True, timeout=60)
        for ln in (r.stderr or '').splitlines():
            if ' Video:' in ln:
                m = re.search(r'(\d{3,5})x(\d{3,5})', ln)
                if m:
                    return int(m.group(1)), int(m.group(2))
    except Exception:
        pass
    return 1280, 720

def _build_ass(cues, mode, style, width, height):
    bs = chr(92)
    style = style or {}
    font = str(style.get('font') or 'Noto Sans Arabic')
    try:
        size = float(style.get('size') or 34)
    except Exception:
        size = 34.0
    fontsize = max(20, int(round(width * size * 0.0021)))
    color = str(style.get('color') or '#ffffff')
    try:
        bg_op = float(style.get('bgOpacity') if style.get('bgOpacity') is not None else 0)
    except Exception:
        bg_op = 0.0
    box = bg_op >= 85
    border = 3 if box else 1
    outline_w = 0 if box else max(2, fontsize // 16)
    shadow = 0 if box else 2
    primary = _ass_color(color, 100)
    back = _ass_color('#000000', bg_op)
    outline_c = '&H00000000'
    align = 8 if str(style.get('position') or 'bottom') == 'top' else 2
    bold = 0 if style.get('bold') is False else -1
    margin_lr = int(width * 0.06)
    margin_v = int(height * 0.055)
    head = (
        '[Script Info]\n'
        'ScriptType: v4.00+\n'
        'PlayResX: %d\nPlayResY: %d\n'
        'ScaledBorderAndShadow: yes\n\n'
        '[V4+ Styles]\n'
        'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'
        'Style: Default,%s,%d,%s,%s,%s,%s,%d,0,0,0,100,100,0,0,%d,%d,%d,%d,%d,%d,%d,1\n\n'
        '[Events]\n'
        'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
    ) % (width, height, font, fontsize, primary, primary, outline_c, back, bold, border, outline_w, shadow, align, margin_lr, margin_lr, margin_v)
    lines = [head]
    for c in cues or []:
        try:
            start = int(c.get('start') or 0)
            end = int(c.get('end') or 0)
        except Exception:
            continue
        if end <= start:
            end = start + 500
        orig = (c.get('text') or '').strip()
        tran = (c.get('translated') or '').strip()
        if mode == 'original':
            txt = orig
        elif mode == 'bilingual':
            txt = (orig + bs + 'N' + tran) if (orig and tran and orig != tran) else (tran or orig)
        else:
            txt = tran or orig
        if not txt:
            continue
        lines.append('Dialogue: 0,%s,%s,Default,,0,0,0,,%s\n' % (_ass_time(start), _ass_time(end), _ass_escape(txt)))
    return ''.join(lines)

def _resolve_media_path(media_url):
    u = (media_url or '').strip()
    if u == '/sample-film.mp4' and SAMPLE_FILM:
        return SAMPLE_FILM
    m = re.fullmatch(r'/uploads/([0-9a-f]{16})/media\.([a-z0-9]+)', u)
    if m:
        pth = os.path.join(UPLOAD_DIR, m.group(1), 'media.' + m.group(2))
        if os.path.isfile(pth):
            return pth
    return ''

def run_render_job(jid, media_path, cues, mode, style, title):
    JOBS[jid]['status'] = 'running'
    _HEAVY_LOCK.acquire()
    try:
        import subprocess, imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        os.makedirs(RENDER_DIR, exist_ok=True)
        w, h = _probe_video_res(media_path)
        ow, oh = w, h
        if 0 < h < 720:
            oh = 720
            ow = max(2, int(round(w * 720 / h / 2.0)) * 2)
        ass = _build_ass(cues, mode, style, ow, oh)
        ass_path = os.path.join(RENDER_DIR, jid + '.ass')
        out_name = jid + '.mp4'
        out_path = os.path.join(RENDER_DIR, out_name)
        with open(ass_path, 'w', encoding='utf-8') as f:
            f.write(ass)
        dur = _media_duration(media_path)
        preset = os.environ.get('RENDER_PRESET', 'fast')
        crf = os.environ.get('RENDER_CRF', '18')
        _vf = ('scale=%d:%d:flags=lanczos,' % (ow, oh) if (ow, oh) != (w, h) else '') + 'subtitles=' + jid + '.ass'
        cmd = [ff, '-y', '-v', 'info', '-i', media_path, '-vf', _vf,
               '-c:v', 'libx264', '-preset', preset, '-crf', crf, '-c:a', 'copy', out_path]
        proc = subprocess.Popen(cmd, cwd=RENDER_DIR, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
        t0 = time.time()
        last = -1
        for ln in proc.stdout:
            if time.time() - t0 > 3600:
                proc.kill()
                raise RuntimeError('render timeout')
            m = re.search(r'time=(\d+):(\d+):(\d+(?:\.\d+)?)', ln)
            if m and dur > 0:
                cur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
                pp = min(99, int(cur / dur * 100))
                if pp != last:
                    last = pp
                    JOBS[jid]['progress'] = pp
        rc = proc.wait(timeout=120)
        try:
            os.remove(ass_path)
        except OSError:
            pass
        if rc != 0 or not os.path.isfile(out_path):
            raise RuntimeError('فشل حرق الترجمة في الفيديو')
        safe = re.sub(r'[^\w\-ا-ي]+', '_', str(title or 'video')).strip('_')[:60] or 'video'
        JOBS[jid]['status'] = 'done'
        JOBS[jid]['progress'] = 100
        JOBS[jid]['result'] = {'url': '/api/render-file/' + out_name, 'name': safe + '-subtitled.mp4', 'size': os.path.getsize(out_path)}
    except Exception as e:
        JOBS[jid]['status'] = 'failed'
        JOBS[jid]['error'] = str(e)
    finally:
        try: _HEAVY_LOCK.release()
        except Exception: pass

def transcribe_sample():
    if not SAMPLE_FILM:
        raise RuntimeError('Sample film is not installed on this server (sample-film.mp4 missing)')
    return transcribe_media(SAMPLE_FILM)

# ---------------------------------------------------------------- background jobs
JOBS = {}

def _new_job(kind):
    jid = secrets.token_hex(12)
    JOBS[jid] = {'id': jid, 'kind': kind, 'status': 'queued', 'progress': 0,
                 'error': None, 'result': None, 'created': int(time.time())}
    return jid

def run_transcribe_job(jid, media_path, language, udir):
    with _whisper_job_lock:
        JOBS[jid]['status'] = 'running'
        _HEAVY_LOCK.acquire()
        try:
            res = transcribe_media(media_path, language,
                                   on_progress=lambda p: JOBS[jid].update(progress=p))
            JOBS[jid]['status'] = 'done'
            JOBS[jid]['progress'] = 100
            JOBS[jid]['result'] = res
            try:
                with open(os.path.join(udir, 'transcript.json'), 'w', encoding='utf-8') as f:
                    json.dump(res, f, ensure_ascii=False)
            except OSError:
                pass
        except Exception as e:
            JOBS[jid]['status'] = 'failed'
            JOBS[jid]['error'] = str(e)
        finally:
            try: _HEAVY_LOCK.release()
            except Exception: pass

_FETCH_CT_EXT = {
    'video/mp4': '.mp4', 'video/x-m4v': '.m4v', 'video/quicktime': '.mov',
    'video/x-matroska': '.mkv', 'video/webm': '.webm', 'video/x-msvideo': '.avi',
    'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a',
    'audio/m4a': '.m4a', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/wave': '.wav',
    'audio/ogg': '.ogg', 'audio/opus': '.opus', 'audio/aac': '.aac', 'audio/flac': '.flac',
    'application/ogg': '.ogg',
}

def _assert_public_url(url):
    import socket, ipaddress
    parsed = urlparse(url)
    if parsed.scheme not in ('http', 'https') or not parsed.hostname:
        raise ValueError('الرابط غير صالح — لازم يبدأ بـ http:// أو https://')
    try:
        infos = socket.getaddrinfo(parsed.hostname, None)
    except Exception:
        raise ValueError('تعذر الوصول إلى الرابط — تأكد من صحة الرابط والاتصال')
    for info in infos:
        try:
            addr = ipaddress.ip_address(info[4][0])
        except ValueError:
            continue
        if addr.is_private or addr.is_loopback or addr.is_link_local or addr.is_reserved or addr.is_multicast or addr.is_unspecified:
            raise ValueError('الرابط يشير إلى شبكة داخلية — غير مسموح لأسباب أمنية')
    return parsed

class _SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        _assert_public_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def _cookies_to_netscape(text, url):
    t = (text or '').replace('\x00', '').strip()
    if not t:
        return ''
    lines = [ln for ln in t.splitlines() if ln.strip() and not ln.strip().startswith('# Netscape')]
    if any('\t' in ln for ln in lines):
        return '# Netscape HTTP Cookie File\n' + '\n'.join(lines) + '\n'
    host = (urlparse(url).hostname or '').lower()
    dom = ('.' + host) if host else ''
    out = ['# Netscape HTTP Cookie File']
    for part in t.replace('\n', ';').split(';'):
        part = part.strip()
        if '=' not in part:
            continue
        k, v = part.split('=', 1)
        k = k.strip()
        if k:
            out.append('%s\tTRUE\t/\tFALSE\t0\t%s\t%s' % (dom, k, v.strip()))
    return '\n'.join(out) + '\n' if len(out) > 1 else ''

def _fetch_with_ytdlp_once(url, udir, on_progress=None, cookies_path='', referer='', yt_args=''):
    import importlib.util, subprocess, threading, re as _re
    if importlib.util.find_spec('yt_dlp') is None and not shutil.which('yt-dlp'):
        return '', '', '', ''
    out_tmpl = os.path.join(udir, 'media.%(ext)s')
    fmt = ('bv*[vcodec^=avc1][height<=720]+ba[ext=m4a]/'
           'bv*[vcodec^=avc1][height<=720]+ba/'
           'bv*[height<=720][ext=mp4]+ba[ext=m4a]/'
           'bv*[height<=720]+ba/b[ext=mp4]/b')
    cmd = ['yt-dlp', '--no-playlist', '-f', fmt, '--merge-output-format', 'mp4',
           '--retries', '8', '--fragment-retries', '8', '--concurrent-fragments', '4',
           '--newline', '--max-filesize', str(MAX_UPLOAD_BYTES), '-o', out_tmpl]
    _proxy = os.environ.get('YTDLP_PROXY', '').strip()
    if _proxy:
        cmd += ['--proxy', _proxy]
    if cookies_path:
        cmd += ['--cookies', cookies_path]
    if referer:
        cmd += ['--referer', referer]
    _deno = shutil.which('deno') or ('/home/user/bin/deno' if os.path.exists('/home/user/bin/deno') else '')
    if _deno:
        cmd += ['--js-runtimes', 'deno:' + _deno]
    if yt_args:
        cmd += ['--extractor-args', yt_args]
    cmd.append(url)
    try:
        import imageio_ffmpeg
        cmd += ['--ffmpeg-location', imageio_ffmpeg.get_ffmpeg_exe()]
    except Exception:
        pass
    title_holder = ['']
    def _probe_title():
        try:
            _pcmd = ['yt-dlp', '--no-playlist', '--skip-download', '--print', '%(title)s', '--no-warnings']
            if cookies_path:
                _pcmd += ['--cookies', cookies_path]
            _deno2 = shutil.which('deno') or ('/home/user/bin/deno' if os.path.exists('/home/user/bin/deno') else '')
            if _deno2:
                _pcmd += ['--js-runtimes', 'deno:' + _deno2]
            if yt_args:
                _pcmd += ['--extractor-args', yt_args]
            _pcmd.append(url)
            tr = subprocess.run(_pcmd, capture_output=True, text=True, timeout=120)
            for ln in (tr.stdout or '').splitlines():
                ln = ln.strip().replace('/', ' ').replace('\\', ' ')
                if ln and not ln.startswith('['):
                    title_holder[0] = ln[:80]; break
        except Exception:
            pass
    th = threading.Thread(target=_probe_title, daemon=True)
    th.start()
    state = {'last': -1, 'nfiles': 1, 'seen': 0}
    err_tail = []
    def _report(pct):
        if not on_progress:
            return
        idx = min(max(state['seen'] - 1, 0), state['nfiles'] - 1)
        pp = int(idx * 100 / state['nfiles'] + pct / state['nfiles'])
        pp = max(0, min(97, pp))
        if pp != state['last']:
            state['last'] = pp
            try:
                on_progress(pp)
            except Exception:
                pass
    try:
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    except Exception:
        return '', '', '', ''
    rc = 1
    try:
        t_start = time.time()
        for ln in proc.stdout:
            err_tail.append(ln.rstrip())
            if len(err_tail) > 60:
                del err_tail[:30]
            if time.time() - t_start > 1200:
                proc.kill()
                return '', '', '', '\n'.join(err_tail[-15:])
            if 'Downloading 1 format(s):' in ln:
                state['nfiles'] = 2 if '+' in ln.split(':')[-1] else 1
            elif 'Destination:' in ln:
                state['seen'] += 1
            else:
                m = _re.search(r'(\d+(?:\.\d+)?)%\s+of', ln)
                if m:
                    _report(float(m.group(1)))
        rc = proc.wait(timeout=60)
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass
        return '', '', '', '\n'.join(err_tail[-15:])
    if rc != 0:
        return '', '', '', '\n'.join(err_tail[-15:])
    th.join(timeout=3)
    title = title_holder[0]
    for fn in sorted(os.listdir(udir)):
        fpath = os.path.join(udir, fn)
        ext = os.path.splitext(fn)[1].lower()
        if fn.startswith('media.') and ext in MEDIA_EXTS and os.path.isfile(fpath) and os.path.getsize(fpath) > 0:
            nm = (title + ext) if title and not title.lower().endswith(ext) else 'remote-media' + ext
            return ext, nm, fpath, ''
    return '', '', '', '\n'.join(err_tail[-15:])


def _ensure_pot_server():
    try:
        with urllib.request.urlopen('http://127.0.0.1:4416/ping', timeout=1) as _r:
            if _r.status == 200:
                return
    except Exception:
        pass
    _deno = shutil.which('deno') or ('/home/user/bin/deno' if os.path.exists('/home/user/bin/deno') else '')
    if not _deno:
        return
    for _home in (os.environ.get('BGUTIL_SERVER_HOME', ''), '/opt/bgutil/server',
                  '/home/user/bgutil-server', '/tmp/bgutil/server'):
        if _home and os.path.exists(os.path.join(_home, 'src', 'main.ts')):
            try:
                import subprocess as _sp
                _sp.Popen([_deno, 'run', '--allow-env', '--allow-net',
                           '--allow-ffi=.', '--allow-read=.', './src/main.ts'],
                          cwd=_home, stdout=_sp.DEVNULL, stderr=_sp.DEVNULL,
                          start_new_session=True)
            except Exception:
                pass
            return


def _fetch_with_ytdlp(url, udir, on_progress=None, cookies_path='', referer=''):
    _is_yt = bool(re.search(r'(youtube\.com|youtu\.be|youtube-nocookie\.com)', url or '', re.I))
    if _is_yt and cookies_path:
        _attempts = ['', 'youtube:player_client=ios_producer']
    elif _is_yt:
        _attempts = ['', 'youtube:player_client=ios_producer',
                     'youtube:player_client=ios_producer;fetch_pot=always',
                     'youtube:player_client=mweb;fetch_pot=always']
    else:
        _attempts = ['']
    _last_err = ''
    for _ea in _attempts:
        if 'fetch_pot' in _ea:
            _ensure_pot_server()
        try:
            for _fn in os.listdir(udir):
                if _fn.startswith('media.'):
                    try:
                        os.remove(os.path.join(udir, _fn))
                    except Exception:
                        pass
        except Exception:
            pass
        _ext, _name, _dest, _err = _fetch_with_ytdlp_once(
            url, udir, on_progress, cookies_path, referer, yt_args=_ea)
        if _dest:
            return _ext, _name, _dest, ''
        if _err:
            _last_err = _err
    return '', '', '', _last_err


class _SkipDirect(Exception):
    pass

def _normalize_url(raw):
    s = (raw or '').strip()
    m = re.search(r'https?://[^\s<>"\']+', s, re.I)
    if m:
        return m.group(0).rstrip(')]}.,;')
    m = re.search(r'(?:www\.)?[\w-]+(?:\.[\w-]+)+(?:/[^\s<>"\']*)?', s, re.I)
    if m and '.' in m.group(0):
        return ('https://' + m.group(0)).rstrip(')]}.,;')
    return s

def _drive_file_id(url):
    for pat in (r'/file/d/([A-Za-z0-9_-]{10,})', r'[?&]id=([A-Za-z0-9_-]{10,})', r'/d/([A-Za-z0-9_-]{10,})'):
        m = re.search(pat, url or '')
        if m:
            return m.group(1)
    return ''

_DRIVE_ERR = 'تعذر جلب الملف من Google Drive — تأكد أن مشاركة الملف «أي شخص لديه الرابط» وأن الملف فيديو أو صوت مباشر'

def _fetch_drive_media(fid, udir, on_progress=None):
    import http.cookiejar
    from urllib.parse import unquote
    jar = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(_SafeRedirect(), urllib.request.HTTPCookieProcessor(jar))
    ua = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'}
    base = 'https://drive.google.com/uc?export=download&id=' + fid
    r = opener.open(urllib.request.Request(base, headers=ua), timeout=60)
    ctype = (r.headers.get_content_type() or '').lower()
    ext = _FETCH_CT_EXT.get(ctype, '')
    if not ext and ctype.startswith('text/html'):
        body = r.read(512 * 1024).decode('utf-8', 'ignore')
        r.close()
        m = re.search(r'href="(/uc\?[^"]*confirm=[^"]*)"', body) or re.search(r'confirm=([0-9A-Za-z_-]+)', body)
        if m:
            tok = m.group(1)
            nxt = tok if tok.startswith('http') else ('https://drive.google.com' + tok if tok.startswith('/') else base + '&confirm=' + tok)
            r = opener.open(urllib.request.Request(nxt, headers=ua), timeout=60)
            ctype = (r.headers.get_content_type() or '').lower()
            ext = _FETCH_CT_EXT.get(ctype, '')
    cd = r.headers.get('Content-Disposition') or ''
    if not ext:
        mm = re.search(r'filename\*?=(?:UTF-8\'\')?"?([^";]+)"?', cd, re.I)
        cext = ('.' + mm.group(1).rsplit('.', 1)[-1].lower()) if mm and '.' in mm.group(1) else ''
        if cext in MEDIA_EXTS:
            ext = cext
    if not ext:
        try: r.close()
        except Exception: pass
        raise RuntimeError(_DRIVE_ERR)
    dest = os.path.join(udir, 'media' + ext)
    total = int(r.headers.get('Content-Length') or 0)
    written = 0
    with open(dest, 'wb') as f:
        while True:
            chunk = r.read(1024 * 256)
            if not chunk:
                break
            written += len(chunk)
            if written > MAX_UPLOAD_BYTES:
                raise RuntimeError('الملف من الرابط أكبر من الحد الأقصى المسموح (' + str(MAX_UPLOAD_BYTES // (1024 * 1024)) + 'MB)')
            f.write(chunk)
            if on_progress and total > 0:
                on_progress(min(99, round(written * 100 / total)))
    r.close()
    if written == 0:
        raise RuntimeError(_DRIVE_ERR)
    name = 'drive-video' + ext
    mm = re.search(r'filename\*=(?:UTF-8\'\')?([^;]+)', cd, re.I) or re.search(r'filename="([^"]+)"', cd, re.I)
    if mm:
        fn = unquote(mm.group(1).strip().strip('"'))
        if fn:
            name = fn if fn.lower().endswith(ext) else fn + ext
    return ext, name, dest

def _ytdlp_arabic_error(tail):
    t = (tail or '').lower()
    if 'cloudflare' in t or 'anti-bot' in t or 'just a moment' in t:
        return 'الموقع حاجب السيرفر مؤقتًا بحماية Cloudflare — جرّب تاني بعد دقيقة، أو جرّب نسخة (دومين) تانية من نفس الموقع'
    if 'unsupported url' in t or ('no video' in t and 'found' in t):
        return 'تعذر جلب الفيديو — الرابط ده مش صفحة فيديو مدعومة. الصق رابط يوتيوب أو دايليموشن أو فيميو، أو رابط MP4 مباشر'
    if 'sign in to confirm' in t or 'not a bot' in t or '429' in t or 'too many requests' in t or 'sabr' in t:
        return 'يوتيوب حاجب السيرفر مؤقتًا بفحص بوت (المشكلة مش إن الفيديو خاص) — جرّب تاني بعد شوية، ولو فضلت المشكلة الصق كوكيز يوتيوب من صندوق «كوكيز الدخول»'
    if 'private' in t or 'sign in' in t or 'login' in t or 'cookies' in t or 'authentication' in t:
        return 'الفيديو خاص أو محتاج تسجيل دخول — نقدر نجيب الفيديوهات العامة (Public) بس'
    if 'unavailable' in t or 'removed' in t or 'deleted' in t or 'not found' in t or 'no longer available' in t:
        return 'الفيديو مش متاح — يمكن اتمسح أو الرابط غلط، جرّب رابط تاني'
    if 'age' in t and 'confirm' in t:
        return 'الفيديو مقيّد بالعمر ومش بيفتح من غير حساب'
    if 'geo' in t or 'country' in t:
        return 'الفيديو مش متاح في منطقتنا الجغرافية'
    if 'timed out' in t or 'timeout' in t:
        return 'الاتصال بالرابط أخد وقت طويل وانقطع — جرّب تاني'
    return 'تعذر جلب الملف من الرابط — تأكد أن الرابط ملف MP4/MP3 مباشر، أو رابط فيديو عام سليم (YouTube وغيره)'

def _unpack_packer(text):
    def _sub(m):
        try:
            payload, base_s, dict_s = m.group(1), int(m.group(2)), m.group(4)
            words = dict_s.split('|')
            digits = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
            def _tok(mm):
                w = mm.group(0); n = 0
                try:
                    for ch in w:
                        n = n * base_s + digits.index(ch)
                except Exception:
                    return w
                return words[n] if 0 <= n < len(words) else w
            return re.sub(r'\b\w+\b', _tok, payload)
        except Exception:
            return m.group(0)
    pat = re.compile(r"eval\(function\(p,a,c,k,e,\w+\)\{.*?\}\('((?:[^'\\]|\\.)*)',(\d+),(\d+),'((?:[^'\\]|\\.)*)'\.split\(['\"]\|['\"]\)", re.S)
    return pat.sub(_sub, text or '')

def _a4sl_http():
    try:
        from curl_cffi import requests as _cr
        _proxy = os.environ.get('YTDLP_PROXY', '').strip()
        if _proxy:
            try:
                return _cr.Session(impersonate='chrome', proxies={'http': _proxy, 'https': _proxy})
            except Exception:
                pass
        return _cr.Session(impersonate='chrome')
    except Exception:
        return None

def _http_get_text(session, url, headers=None, timeout=45):
    if session is not None:
        r = session.get(url, headers=headers or {}, timeout=timeout)
        return r.status_code, r.text or ''
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read().decode('utf-8', 'ignore')

def _http_post_text(session, url, data, headers=None, timeout=45):
    if session is not None:
        r = session.post(url, data=data, headers=headers or {}, timeout=timeout)
        return r.status_code, r.text or ''
    from urllib.parse import urlencode as _urlencode
    body = _urlencode(data).encode()
    req = urllib.request.Request(url, data=body, headers=headers or {}, method='POST')
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read().decode('utf-8', 'ignore')

def _megamax_mirror_urls(session, iframe_url, referer):
    out = []
    try:
        _, h = _http_get_text(session, iframe_url, {'Referer': referer}, timeout=45)
    except Exception:
        return out
    m = re.search(r'<script[^>]*data-page="app"[^>]*>(.*?)</script>', h or '', re.S)
    if not m:
        return out
    import html as _hl
    try:
        page = json.loads(_hl.unescape(m.group(1)))
    except Exception:
        return out
    streams = (page.get('props') or {}).get('streams')
    if not streams:
        try:
            _, body = _http_get_text(session, iframe_url, {
                'Referer': iframe_url, 'X-Inertia': 'true', 'X-Requested-With': 'XMLHttpRequest',
                'X-Inertia-Partial-Component': page.get('component', ''),
                'X-Inertia-Partial-Data': 'streams', 'X-Inertia-Version': page.get('version', '')}, timeout=45)
            streams = (json.loads(body).get('props') or {}).get('streams')
        except Exception:
            streams = None
    if not streams:
        return out
    _pref = ('mp4upload', 'voe', 'mixdrop', 'lulustream', 'byse', 'vidara', 'fileserve', 'streamhide', 'filemoon')
    cands = []
    for d in (streams.get('data') or []):
        for mir in (d.get('mirrors') or []):
            link = (mir.get('link') or '').strip()
            drv = (mir.get('driver') or '').lower()
            if not link:
                continue
            if link.startswith('//'):
                link = 'https:' + link
            rank = next((i for i, p in enumerate(_pref) if p in drv or p in link), len(_pref))
            cands.append((rank, link))
    cands.sort(key=lambda x: x[0])
    for _, link in cands:
        if link not in out:
            out.append(link)
    return out

def _uqload_media_urls(session, embed_url, episode_url):
    out = []
    try:
        host = urlparse(embed_url).hostname or ''
        code = embed_url.rstrip('/').split('/')[-1].split('-')[-1].split('?')[0]
        if not host or not code:
            return out
        _, body = _http_post_text(session, 'https://%s/dl' % host,
                                  {'op': 'embed', 'file_code': code, 'auto': '1', 'referer': episode_url},
                                  {'Referer': embed_url, 'Origin': 'https://%s' % host}, timeout=45)
        up = _unpack_packer(body)
        for u in re.findall(r'https?://[^\s"\'<>\\]+?\.m3u8(?:\?[^\s"\'<>\\]*)?', up):
            if u not in out:
                out.append(u)
    except Exception:
        pass
    return out

_A4SL_PLAYER_HINTS = ('dood', 'uqload', 'megamax', 'voe', 'mixdrop', 'mp4upload', 'streamhide',
                      'filemoon', 'lulustream', 'byse', 'vidara', 'fileserve', 'mega.nz',
                      'mediafire', 'gofile', 'embed', '/e/', 'iframe', 'player', 'watch')

def _boats_candidates(page_url, session):
    result = []
    try:
        parsed = urlparse(page_url)
        qs = parse_qs(parsed.query or '')
        anime_id = (qs.get('anime', [''])[0] or '').strip()
        ep_raw = (qs.get('ep', [''])[0] or '').strip()
        if not anime_id:
            m = re.search(r'anime/([^/]+)(?:/ep-(\d+))?', parsed.fragment or '')
            if m:
                anime_id = m.group(1).strip()
                ep_raw = ep_raw or (m.group(2) or '')
        if not anime_id or not re.fullmatch(r'[A-Za-z0-9_-]{4,64}', anime_id):
            return result
        try:
            ep_num = int(ep_raw) if ep_raw else None
        except Exception:
            ep_num = None
        origin = '%s://%s' % (parsed.scheme, parsed.netloc)
        _, body = _http_get_text(session, origin + '/data/details/' + anime_id + '.json', {'Accept': 'application/json'}, timeout=45)
        data = json.loads(body)
        if not isinstance(data, dict):
            return result
    except Exception:
        return result
    servers = []
    eps = data.get('episodes') or []
    ep_obj = None
    if ep_num is not None:
        for e in eps:
            if isinstance(e, dict) and e.get('number') == ep_num:
                ep_obj = e
                break
        if ep_obj is None and isinstance(eps, list) and 1 <= ep_num <= len(eps) and isinstance(eps[ep_num - 1], dict):
            ep_obj = eps[ep_num - 1]
    if ep_obj is not None:
        servers += ep_obj.get('watch_servers') or []
        servers += ep_obj.get('download_servers') or []
    else:
        servers += data.get('watch_servers') or []
        servers += data.get('download_servers') or []
    _pref = ('mp4upload.com', 'videa.hu', 'vidmoly.org', 'sendvid.com', 'uqload', 'voe.sx', 'mega.nz')
    cands = []
    for s in servers:
        if not isinstance(s, dict):
            continue
        u = (s.get('embed_url') or s.get('url') or '').strip()
        if not u:
            continue
        if u.startswith('//'):
            u = 'https:' + u
        rank = next((i for i, p in enumerate(_pref) if p in u), len(_pref))
        cands.append((rank, u))
    cands.sort(key=lambda x: x[0])
    seen = set()
    for _, u in cands:
        if u in seen:
            continue
        seen.add(u)
        if 'uqload' in u:
            for mu in _uqload_media_urls(session, u, page_url):
                result.append((mu, u))
        result.append((u, page_url))
    return result

def _a4sl_resolve_candidates(page_url, on_progress=None):
    result = []
    try:
        parsed = urlparse(page_url)
        origin = '%s://%s' % (parsed.scheme, parsed.netloc)
    except Exception:
        return result
    session = _a4sl_http()
    try:
        _boats = _boats_candidates(page_url, session)
    except Exception:
        _boats = []
    if _boats:
        _clean = []
        _seen = set()
        for _u, _ref in _boats:
            if _u in _seen:
                continue
            _seen.add(_u)
            try:
                _assert_public_url(_u)
            except Exception:
                continue
            _clean.append((_u, _ref))
            if len(_clean) >= 8:
                break
        if _clean:
            return _clean
    html = ''
    page_final = page_url
    _ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
    for _try_urllib in (True, False, True):
        try:
            if _try_urllib:
                _req = urllib.request.Request(page_url, headers={'User-Agent': _ua, 'Accept-Language': 'ar,en;q=0.9'})
                with urllib.request.urlopen(_req, timeout=45) as _r:
                    html = _r.read().decode('utf-8', 'ignore')
                    page_final = _r.geturl() or page_url
            elif session is not None:
                _gr = session.get(page_url, headers={'Accept-Language': 'ar,en;q=0.9'}, timeout=45)
                html = _gr.text or ''
                page_final = str(_gr.url) or page_url
            else:
                _, html = _http_get_text(session, page_url, {'Accept-Language': 'ar,en;q=0.9'}, timeout=45)
        except Exception:
            html = html or ''
        if html and ('data-watch' in html or 'a4sl_media' in html or 'data-a4sl-download' in html):
            break
    if not html:
        return result
    watch_ids = re.findall(r'data-watch="([^"]+)"', html)
    dl_ids = re.findall(r'data-a4sl-download="([0-9a-f]{64})"', html)
    if not watch_ids and not dl_ids and 'a4sl_media' not in html:
        import html as _hl2
        for src in re.findall(r'<iframe[^>]+src="([^"]+)"', html, re.I)[:5]:
            src = _hl2.unescape(src)
            low = src.lower()
            if any(h in low for h in _A4SL_PLAYER_HINTS):
                result.append((src, page_url))
        return result
    m = re.search(r'episodeId\s*=\s*(\d+)', html) or re.search(r'postid-(\d+)', html)
    if not m:
        return result
    epid = m.group(1)
    _fp = urlparse(page_final)
    _forigin = '%s://%s' % (_fp.scheme, _fp.netloc)
    sep = '&' if '?' in page_final else '?'
    endpoint = page_final + sep + 'a4sl_media=1'
    hdr = {'Accept': 'application/json', 'Origin': _forigin, 'Referer': page_final,
           'X-Requested-With': 'XMLHttpRequest', 'Sec-Fetch-Dest': 'empty',
           'Sec-Fetch-Mode': 'cors', 'Sec-Fetch-Site': 'same-origin'}
    def _resolve(kind, tid):
        try:
            st, body = _http_post_text(session, endpoint, {'ep': epid, 'kind': kind, 'id': tid}, hdr, timeout=45)
        except Exception:
            return None, ''
        if st != 200:
            return None, body or ''
        try:
            j = json.loads(body)
            if isinstance(j, dict) and j.get('play'):
                return j['play'], body
        except Exception:
            pass
        return None, body or ''
    plays = []
    for tid in watch_ids[:6]:
        if tid.startswith('http'):
            plays.append(tid)
            continue
        play, _ = _resolve('watch', tid)
        if play:
            plays.append(play)
        if on_progress:
            try: on_progress(8)
            except Exception: pass
    for play in plays:
        phost = (urlparse(play).hostname or '').lower()
        if 'megamax' in phost and '/iframe/' in play:
            for mir in _megamax_mirror_urls(session, play, page_final):
                result.append((mir, play))
        elif 'uqload' in phost:
            for u in _uqload_media_urls(session, play, page_final):
                result.append((u, play))
            result.append((play, page_final))
        else:
            result.append((play, page_final))
    if not result:
        for tid in dl_ids[:10]:
            _, body = _resolve('download', tid)
            if not body:
                continue
            if 'megamax.me' in body:
                mm = re.search(r'"file"\s*:\s*\{\s*"hashId"\s*:\s*"([^"]+)"', body)
                if mm:
                    iframe = 'https://megamax.me/iframe/' + mm.group(1)
                    for mir in _megamax_mirror_urls(session, iframe, page_final):
                        result.append((mir, iframe))
            for u in re.findall(r'https?://[^\s"\'<>\\]+', body):
                low = u.lower()
                if any(k in low for k in ('mediafire.com/file/', 'gofile.io/d/', 'mp4upload.com/embed', 'mega.nz/file/')):
                    result.append((u, page_final))
    clean = []
    seen = set()
    for u, ref in result:
        if u in seen:
            continue
        seen.add(u)
        try:
            _assert_public_url(u)
        except Exception:
            continue
        clean.append((u, ref))
        if len(clean) >= 8:
            break
    return clean

def _fetch_url_media(url, on_progress=None, cookies_text=''):
    _assert_public_url(url)
    uid = secrets.token_hex(8)
    udir = os.path.join(UPLOAD_DIR, uid)
    os.makedirs(udir, exist_ok=True)
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'})
    opener = urllib.request.build_opener(_SafeRedirect())
    ext, name, dest = '', '', ''
    direct_ok = False
    host = (urlparse(url).hostname or '').lower()
    _PAGE_HOSTS = ('youtube.com', 'youtu.be', 'vimeo.com', 'dailymotion.com', 'tiktok.com', 'facebook.com', 'fb.watch', 'instagram.com', 'x.com', 'twitter.com', 'twitch.tv', 'soundcloud.com', 'ok.ru', 'vk.com')
    is_page = any(host == h or host.endswith('.' + h) for h in _PAGE_HOSTS)
    drive_id = _drive_file_id(url) if host.endswith('drive.google.com') else ''
    if drive_id:
        try:
            ext, name, dest = _fetch_drive_media(drive_id, udir, on_progress)
        except RuntimeError:
            shutil.rmtree(udir, ignore_errors=True)
            raise
        except Exception:
            shutil.rmtree(udir, ignore_errors=True)
            raise RuntimeError(_DRIVE_ERR)
        meta = {'id': uid, 'name': name, 'ext': ext, 'size': os.path.getsize(dest),
                'created': int(time.time()), 'url': '/uploads/' + uid + '/media' + ext, 'source_url': url}
        with open(os.path.join(udir, 'meta.json'), 'w', encoding='utf-8') as f:
            json.dump(meta, f, ensure_ascii=False)
        if on_progress:
            on_progress(100)
        return meta
    try:
        if is_page:
            raise _SkipDirect()
        with opener.open(req, timeout=30) as r:
            ctype = (r.headers.get_content_type() or '').lower()
            ext = _FETCH_CT_EXT.get(ctype, '')
            if not ext:
                pext = os.path.splitext(urlparse(r.geturl()).path)[1].lower()
                if pext in MEDIA_EXTS and not ctype.startswith('text/'):
                    ext = pext
            if ext:
                name = os.path.basename(urlparse(r.geturl()).path) or ('remote-media' + ext)
                if not name.lower().endswith(ext):
                    name += ext
                dest = os.path.join(udir, 'media' + ext)
                total = int(r.headers.get('Content-Length') or 0)
                written = 0
                with open(dest, 'wb') as f:
                    while True:
                        chunk = r.read(1024 * 256)
                        if not chunk:
                            break
                        written += len(chunk)
                        if written > MAX_UPLOAD_BYTES:
                            raise RuntimeError('الملف من الرابط أكبر من الحد الأقصى المسموح (' + str(MAX_UPLOAD_BYTES // (1024 * 1024)) + 'MB)')
                        f.write(chunk)
                        if on_progress and total > 0:
                            on_progress(min(99, round(written * 100 / total)))
                direct_ok = written > 0
    except _SkipDirect:
        direct_ok = False
    except ValueError:
        raise
    except RuntimeError as e:
        if 'الحد الأقصى' in str(e):
            shutil.rmtree(udir, ignore_errors=True)
            raise
        direct_ok = False
    except Exception:
        direct_ok = False
    if not direct_ok:
        _ck = _cookies_to_netscape(cookies_text, url) if cookies_text else ''
        _ckpath = ''
        if _ck:
            _ckpath = os.path.join(udir, 'cookies.txt')
            with open(_ckpath, 'w', encoding='utf-8') as _cf:
                _cf.write(_ck)
        yterr = ''
        _a4sl_tried = False
        try:
            if not is_page:
                try:
                    _cands = _a4sl_resolve_candidates(url, on_progress)
                except Exception:
                    _cands = []
                if _cands:
                    _a4sl_tried = True
                    for _cu, _cref in _cands:
                        for _fn in os.listdir(udir):
                            if _fn.startswith('media.'):
                                try: os.remove(os.path.join(udir, _fn))
                                except OSError: pass
                        if on_progress:
                            try: on_progress(12)
                            except Exception: pass
                        ext, name, dest, yterr = _fetch_with_ytdlp(_cu, udir, on_progress, _ckpath, referer=_cref)
                        if dest:
                            break
            if not dest:
                ext, name, dest, _yt2 = _fetch_with_ytdlp(url, udir, on_progress, _ckpath)
                if _yt2:
                    yterr = _yt2
        finally:
            if _ckpath:
                try: os.remove(_ckpath)
                except OSError: pass
        if not dest:
            shutil.rmtree(udir, ignore_errors=True)
            if _a4sl_tried:
                raise RuntimeError('تعذر جلب الفيديو من سيرفرات موقع الأنمي — كل سيرفرات المشاهدة الخارجية فشلت (غالبًا محمية بـ CAPTCHA)، جرّب رابط حلقة أخرى')
            raise RuntimeError(_ytdlp_arabic_error(yterr))
    if name == 'remote-media' + ext:
        try:
            from urllib.parse import unquote as _unq
            _slug = _unq(os.path.basename(urlparse(url).path)).strip()
            if len(_slug) > 3 and _slug.lower() not in ('watch', 'video'):
                name = (_slug + ext)[:90]
        except Exception:
            pass
    size = os.path.getsize(dest)
    meta = {'id': uid, 'name': name, 'ext': ext, 'size': size, 'created': int(time.time()),
            'url': '/uploads/' + uid + '/media' + ext, 'source_url': url}
    with open(os.path.join(udir, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False)
    if on_progress:
        on_progress(100)
    return meta

def run_fetch_job(jid, url, cookies_text=''):
    JOBS[jid]['status'] = 'running'
    try:
        meta = _fetch_url_media(url, on_progress=lambda p: JOBS[jid].update(progress=p), cookies_text=cookies_text)
        JOBS[jid]['status'] = 'done'
        JOBS[jid]['progress'] = 100
        JOBS[jid]['result'] = meta
    except Exception as e:
        JOBS[jid]['status'] = 'failed'
        JOBS[jid]['error'] = str(e)

# ---------------------------------------------------------------- uploads (multipart)
def _spool_body(rfile, length, dest):
    remaining = length
    written = 0
    with open(dest, 'wb') as f:
        while remaining > 0:
            chunk = rfile.read(min(262144, remaining))
            if not chunk:
                break
            f.write(chunk)
            written += len(chunk)
            remaining -= len(chunk)
            if written > MAX_UPLOAD_BYTES:
                raise ValueError('حجم الملف يتجاوز حد الرفع المسموح')
    return written

def _extract_part_to(tmp_path, boundary, dest, want_name='file'):
    """Extract the first file part named want_name from a multipart body
    spooled to tmp_path; write it to dest, return the original filename."""
    marker = b'--' + boundary
    with open(tmp_path, 'rb') as f:
        size = os.fstat(f.fileno()).st_size
        if size == 0:
            return None
        mm = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
        try:
            pos = mm.find(marker)
            while pos != -1:
                hdr_end = mm.find(b'\r\n\r\n', pos)
                if hdr_end == -1:
                    return None
                headers = bytes(mm[pos:hdr_end]).decode('utf-8', 'replace')
                mname = re.search(r'(?:^|[;\s])name="([^"]+)"', headers)
                mfile = re.search(r'filename="([^"]*)"', headers)
                pname = mname.group(1) if mname else ''
                fname = mfile.group(1) if mfile else ''
                cstart = hdr_end + 4
                cend = mm.find(b'\r\n' + marker, cstart)
                if cend == -1:
                    cend = size
                if pname == want_name and fname:
                    with open(dest, 'wb') as out:
                        p = cstart
                        while p < cend:
                            step = min(1024 * 1024, cend - p)
                            out.write(mm[p:p + step])
                            p += step
                    return fname
                pos = mm.find(marker, cend + 2)
            return None
        finally:
            mm.close()

# ---------------------------------------------------------------- docx export
def make_docx(title, cues):
    def esc(s): return ET.tostring(ET.fromstring('<x/>'), encoding='unicode') and \
        s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    paras = []
    if title:
        paras.append(f'<w:p><w:r><w:rPr><w:b/><w:sz w:val="36"/></w:rPr><w:t xml:space="preserve">{esc(title)}</w:t></w:r></w:p>')
    for i, c in enumerate(cues, 1):
        txt = (c.get('text') or c.get('translated') or '').replace('\n', ' ')
        line = f"[{i}] {txt}"
        paras.append(f'<w:p><w:r><w:t xml:space="preserve">{esc(line)}</w:t></w:r></w:p>')
    document = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
                f'<w:body>{"".join(paras)}<w:sectPr/></w:body></w:document>')
    content_types = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                     '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                     '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                     '<Default Extension="xml" ContentType="application/xml"/>'
                     '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
                     '</Types>')
    rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
            '</Relationships>')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', content_types)
        z.writestr('_rels/.rels', rels)
        z.writestr('word/document.xml', document)
    return buf.getvalue()

# ---------------------------------------------------------------- HTTP handler
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    # --- helpers
    def send_json(self, obj, status=200, headers=None):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def send_bytes(self, body, ctype, status=200, filename=None):
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        if filename:
            self.send_header('Content-Disposition', f'attachment; filename="{filename}"')
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get('Content-Length', '0'))
        if length <= 0 or length > 2_000_000:
            raise ValueError('حجم الطلب غير صالح')
        return json.loads(self.rfile.read(length).decode('utf-8'))

    def cookies(self):
        from http.cookies import SimpleCookie
        c = SimpleCookie()
        c.load(self.headers.get('Cookie', ''))
        return {k: m.value for k, m in c.items()}

    def current_user(self):
        token = self.cookies().get('ct_session')
        if not token: return None
        with db_conn() as c:
            row = c.execute('''SELECT u.id, u.name, u.email, u.role FROM sessions s
                               JOIN users u ON u.id = s.user_id WHERE s.token = ?''', (token,)).fetchone()
        return dict(row) if row else None

    def session_headers(self, token):
        return {'Set-Cookie': f'ct_session={token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800' + ('; Secure' if os.environ.get('CT_SECURE_COOKIES') == '1' else '')}

    def start_session(self, user_id):
        token = secrets.token_urlsafe(32)
        with db_conn() as c:
            c.execute('INSERT INTO sessions(token, user_id) VALUES(?,?)', (token, user_id))
        return token

    def serve_range(self, path):
        if not os.path.isfile(path):
            self.send_json({'error': 'الملف غير موجود'}, 404); return
        size = os.path.getsize(path)
        ctype = mimetypes.guess_type(path)[0] or 'application/octet-stream'
        m = re.match(r'bytes=(\d*)-(\d*)', self.headers.get('Range', '') or '')
        with open(path, 'rb') as f:
            if m:
                if m.group(1):
                    start = int(m.group(1)); end = int(m.group(2)) if m.group(2) else size - 1
                else:
                    start = max(0, size - int(m.group(2))); end = size - 1
                end = min(end, size - 1); length = end - start + 1
                self.send_response(206)
                self.send_header('Content-Type', ctype)
                self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
                self.send_header('Accept-Ranges', 'bytes')
                self.send_header('Content-Length', str(length))
                self.end_headers()
                f.seek(start); remaining = length
                while remaining > 0:
                    chunk = f.read(min(65536, remaining))
                    if not chunk: break
                    try: self.wfile.write(chunk)
                    except (BrokenPipeError, ConnectionResetError): break
                    remaining -= len(chunk)
            else:
                self.send_response(200)
                self.send_header('Content-Type', ctype)
                self.send_header('Accept-Ranges', 'bytes')
                self.send_header('Content-Length', str(size))
                self.end_headers()
                while True:
                    chunk = f.read(65536)
                    if not chunk: break
                    try: self.wfile.write(chunk)
                    except (BrokenPipeError, ConnectionResetError): break

    # --- GET
    def do_GET(self):
        path = urlparse(self.path).path
        parts = [p for p in path.split('/') if p]
        try:
            if path == '/sample-film.mp4':
                if SAMPLE_FILM:
                    self.serve_range(SAMPLE_FILM)
                else:
                    self.send_json({'error': 'Sample film is not installed on this server'}, 404)
            elif path == '/api/health':
                self.send_json({'ok': True})
            elif path == '/api/config':
                import importlib.util
                self.send_json({
                    'providers': {
                        'mymemory': True,
                        'openai': bool(os.environ.get('OPENAI_API_KEY')),
                        'gemini': bool(os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY')),
                        'deepl': bool(os.environ.get('DEEPL_API_KEY')),
                        'argos': True, 'libre': True,
                        'cloud_transcription': bool(os.environ.get('WHISPER_API_KEY') or os.environ.get('OPENAI_API_KEY')),
                        'whisper_provider': os.environ.get('WHISPER_PROVIDER', 'auto'),
                    },
                    'default_provider': os.environ.get('TRANSLATION_PROVIDER', 'mymemory'),
                    'whisper_available': importlib.util.find_spec('faster_whisper') is not None,
                    'uploads_enabled': True,
                    'max_upload_mb': MAX_UPLOAD_BYTES // (1024 * 1024),
                    'stripe_configured': bool(os.environ.get('STRIPE_SECRET_KEY')),
                    'auth_mode': 'local-sqlite (Supabase-ready schema in schema.sql)',
                })
            elif path == '/api/me':
                u = self.current_user()
                self.send_json({'user': u} if u else {'user': None}, 200 if u else 401)
            elif path == '/api/projects':
                u = self.current_user()
                if not u: return self.send_json({'error': 'سجل الدخول أولاً'}, 401)
                with db_conn() as c:
                    rows = c.execute('SELECT * FROM projects WHERE user_id=? ORDER BY updated_at DESC', (u['id'],)).fetchall()
                out = []
                for r in rows:
                    d = dict(r)
                    try:
                        pj = json.loads(d.pop('data_json') or '{}')
                        cues = [c for ep in pj.get('episodes', []) for c in ep.get('cues', [])]
                        d['cue_count'] = len(cues)
                        d['translated_count'] = sum(1 for c in cues if (c.get('translated') or '').strip())
                        d['minutes'] = round(sum((c.get('end',0)-c.get('start',0)) for c in cues)/60000, 2)
                    except Exception:
                        d['cue_count'] = 0; d['translated_count'] = 0; d['minutes'] = 0
                    out.append(d)
                self.send_json({'projects': out})
            elif len(parts) == 3 and parts[0] == 'api' and parts[1] == 'projects':
                u = self.current_user()
                if not u: return self.send_json({'error': 'سجل الدخول أولاً'}, 401)
                with db_conn() as c:
                    r = c.execute('SELECT * FROM projects WHERE id=? AND user_id=?', (int(parts[2]), u['id'])).fetchone()
                if not r: return self.send_json({'error': 'المشروع غير موجود'}, 404)
                d = dict(r); d['data'] = json.loads(d.pop('data_json') or '{}')
                self.send_json({'project': d})
            elif path == '/api/admin/stats':
                u = self.current_user()
                if not u or u['role'] != 'admin':
                    return self.send_json({'error': 'صلاحية المدير مطلوبة'}, 403)
                with db_conn() as c:
                    users = c.execute('SELECT COUNT(*) FROM users').fetchone()[0]
                    projects = c.execute('SELECT COUNT(*) FROM projects').fetchone()[0]
                    messages = c.execute('SELECT COUNT(*) FROM messages').fetchone()[0]
                self.send_json({
                    'users': users, 'projects': projects, 'messages': messages,
                    'db_path': DB_PATH,
                    'db_size_kb': round(os.path.getsize(DB_PATH)/1024, 1) if os.path.exists(DB_PATH) else 0,
                    'providers': {
                        'openai': bool(os.environ.get('OPENAI_API_KEY')),
                        'gemini': bool(os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY')),
                        'deepl': bool(os.environ.get('DEEPL_API_KEY')),
                        'stripe': bool(os.environ.get('STRIPE_SECRET_KEY')),
                    }})
            elif len(parts) == 3 and parts[0] == 'uploads':
                uid, fname = parts[1], parts[2]
                if re.fullmatch(r'[0-9a-f]{16}', uid or '') and re.fullmatch(r'media\.[a-z0-9]+', fname or ''):
                    self.serve_range(os.path.join(UPLOAD_DIR, uid, fname))
                else:
                    self.send_json({'error': 'غير موجود'}, 404)
            elif len(parts) == 3 and parts[0] == 'api' and parts[1] == 'render-file':
                if re.fullmatch(r'[0-9a-f]{24}\.mp4', parts[2] or ''):
                    self.serve_range(os.path.join(RENDER_DIR, parts[2]))
                else:
                    self.send_json({'error': 'غير موجود'}, 404)
            elif len(parts) == 3 and parts[0] == 'api' and parts[1] == 'jobs':
                job = JOBS.get(parts[2])
                if not job:
                    return self.send_json({'error': 'المهمة غير موجودة'}, 404)
                self.send_json(job)
            else:
                super().do_GET()
        except Exception as e:
            try: self.send_json({'error': str(e)}, 500)
            except Exception: pass

    # --- POST
    def do_POST(self):
        path = urlparse(self.path).path
        try:
            if path == '/api/translate':
                p = self.read_json()
                text = str(p.get('text', '')).strip()
                if not text: raise ValueError('اكتب نصًا أولاً')
                if len(text) > 6000: raise ValueError('النص طويل جدًا (الحد 6000 حرف)')
                translated, detected = translate_text(
                    text, str(p.get('source', 'auto')).lower(), str(p.get('target', 'ar')).lower(),
                    provider=p.get('provider') or None,
                    context=p.get('context') or None,
                    style=p.get('style') or None,
                    glossary=p.get('glossary') or None)
                self.send_json({'translated': translated, 'detected': detected})
            elif path == '/api/translate-batch':
                p = self.read_json()
                texts = p.get('texts') or []
                if not isinstance(texts, list) or not texts or len(texts) > 200:
                    raise ValueError('قائمة نصوص غير صالحة')
                texts = [str(t)[:2000] for t in texts]
                translated, failed = translate_batch(texts, str(p.get('source', 'auto')).lower(), str(p.get('target', 'ar')).lower())
                self.send_json({'translated': translated, 'failed': failed})
            elif path == '/api/assistant':
                p = self.read_json()
                r = assistant(str(p.get('text', '')), str(p.get('action', '')),
                              str(p.get('source', 'auto')).lower(), str(p.get('target', 'ar')).lower(),
                              p.get('context'), p.get('style'), p.get('glossary'))
                self.send_json(r)
            elif path == '/api/auth/register':
                p = self.read_json()
                name = str(p.get('name', '')).strip()
                email = str(p.get('email', '')).strip().lower()
                pw = str(p.get('password', ''))
                if not name or not re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', email):
                    raise ValueError('ادخل اسمًا وبريدًا إلكترونيًا صحيحًا')
                if len(pw) < 6: raise ValueError('كلمة المرور لازم تكون 6 حروف على الأقل')
                with db_conn() as c:
                    if c.execute('SELECT id FROM users WHERE email=?', (email,)).fetchone():
                        return self.send_json({'error': 'البريد ده مسجل بالفعل — سجل الدخول'}, 409)
                    first = c.execute('SELECT COUNT(*) FROM users').fetchone()[0] == 0
                    cur = c.execute('INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)',
                                    (name, email, hash_pw(pw), 'admin' if first else 'user'))
                    uid = cur.lastrowid
                token = self.start_session(uid)
                self.send_json({'user': {'id': uid, 'name': name, 'email': email,
                                          'role': 'admin' if first else 'user'}},
                               headers=self.session_headers(token))
            elif path == '/api/auth/login':
                p = self.read_json()
                email = str(p.get('email', '')).strip().lower(); pw = str(p.get('password', ''))
                with db_conn() as c:
                    r = c.execute('SELECT * FROM users WHERE email=?', (email,)).fetchone()
                if not r or not verify_pw(pw, r['password_hash']):
                    return self.send_json({'error': 'البريد أو كلمة المرور غير صحيحة'}, 401)
                token = self.start_session(r['id'])
                self.send_json({'user': {'id': r['id'], 'name': r['name'], 'email': r['email'], 'role': r['role']}},
                               headers=self.session_headers(token))
            elif path == '/api/auth/logout':
                token = self.cookies().get('ct_session')
                if token:
                    with db_conn() as c:
                        c.execute('DELETE FROM sessions WHERE token=?', (token,))
                self.send_json({'ok': True}, headers={
                    'Set-Cookie': 'ct_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0' + ('; Secure' if os.environ.get('CT_SECURE_COOKIES') == '1' else '')})
            elif path == '/api/auth/forgot':
                p = self.read_json(); email = str(p.get('email', '')).strip().lower()
                with db_conn() as c:
                    exists = c.execute('SELECT id FROM users WHERE email=?', (email,)).fetchone()
                    if exists:
                        code = f"{secrets.randbelow(900000) + 100000}"
                        ch = hashlib.sha256(code.encode()).hexdigest()
                        c.execute('''INSERT INTO reset_codes(email, code_hash, expires_at) VALUES(?,?,?)
                                     ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash,
                                     expires_at=excluded.expires_at''',
                                  (email, ch, int(time.time()) + 1800))
                        if os.environ.get('ALLOW_DEV_RESET_CODE', '1') == '1':
                            return self.send_json({'ok': True, 'dev_code': code})
                self.send_json({'ok': True})
            elif path == '/api/auth/reset':
                p = self.read_json()
                email = str(p.get('email', '')).strip().lower()
                code = str(p.get('code', '')).strip(); pw = str(p.get('new_password', ''))
                if len(pw) < 6: raise ValueError('كلمة المرور لازم تكون 6 حروف على الأقل')
                with db_conn() as c:
                    r = c.execute('SELECT * FROM reset_codes WHERE email=?', (email,)).fetchone()
                    if not r or r['expires_at'] < int(time.time()) or \
                       not hmac.compare_digest(hashlib.sha256(code.encode()).hexdigest(), r['code_hash']):
                        return self.send_json({'error': 'الكود غير صحيح أو انتهى'}, 400)
                    c.execute('UPDATE users SET password_hash=? WHERE email=?', (hash_pw(pw), email))
                    c.execute('DELETE FROM reset_codes WHERE email=?', (email,))
                    c.execute('DELETE FROM sessions WHERE user_id=(SELECT id FROM users WHERE email=?)', (email,))
                self.send_json({'ok': True})
            elif path == '/api/projects':
                u = self.current_user()
                if not u: return self.send_json({'error': 'سجل الدخول أولاً'}, 401)
                p = self.read_json()
                data = p.get('data') or {}
                with db_conn() as c:
                    cur = c.execute('''INSERT INTO projects(user_id,name,source_lang,target_lang,preset,data_json)
                                       VALUES(?,?,?,?,?,?)''',
                                    (u['id'], str(p.get('name', data.get('name', 'بدون عنوان')))[:200],
                                     str(p.get('source', 'auto'))[:10], str(p.get('target', 'ar'))[:10],
                                     str(p.get('preset', 'cinematic'))[:60], json.dumps(data, ensure_ascii=False)))
                    pid = cur.lastrowid
                self.send_json({'id': pid}, 201)
            elif path == '/api/contact':
                p = self.read_json()
                msg = str(p.get('message', '')).strip()
                if not msg: raise ValueError('اكتب رسالتك')
                with db_conn() as c:
                    c.execute('INSERT INTO messages(name,email,subject,message) VALUES(?,?,?,?)',
                              (str(p.get('name',''))[:100], str(p.get('email',''))[:200],
                               str(p.get('subject',''))[:200], msg[:5000]))
                self.send_json({'ok': True})
            elif path == '/api/export-zip':
                p = self.read_json()
                files = p.get('files') or []
                if not files: raise ValueError('لا توجد ملفات للتصدير')
                buf = io.BytesIO()
                with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
                    for f in files[:100]:
                        name = os.path.basename(str(f.get('name', 'file.txt')))[:180] or 'file.txt'
                        z.writestr(name, str(f.get('content', '')).encode('utf-8'))
                self.send_bytes(buf.getvalue(), 'application/zip', filename='subtitles.zip')
            elif path == '/api/export-docx':
                p = self.read_json()
                body = make_docx(str(p.get('title', '')), p.get('cues') or [])
                self.send_bytes(body, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                                filename='subtitles.docx')
            elif path == '/api/transcribe-sample':
                self.send_json(transcribe_sample())
            elif path == '/api/upload-chunk':
                self._handle_upload_chunk()
            elif path == '/api/upload-complete':
                self._handle_upload_complete()
            elif path == '/api/upload-media':
                self._handle_upload()
            elif path == '/api/render-video':
                p = self.read_json()
                media_path = _resolve_media_path(str(p.get('media_url') or ''))
                if not media_path:
                    return self.send_json({'error': 'ارفع الفيديو على السيرفر أولاً — الفيديو المعروض من جهازك فقط لا يمكن حرق الترجمة فيه'}, 400)
                cues = p.get('cues') or []
                if not cues:
                    return self.send_json({'error': 'لا توجد جمل للترجمة'}, 400)
                jid = _new_job('render-video')
                threading.Thread(target=run_render_job, args=(jid, media_path, cues, str(p.get('mode') or 'translated'), p.get('style') or {}, str(p.get('title') or 'video')), daemon=True).start()
                return self.send_json({'job_id': jid})
            elif path == '/api/transcribe':
                p = self.read_json()
                uid = str(p.get('upload_id', '')).strip()
                if not re.fullmatch(r'[0-9a-f]{16}', uid):
                    return self.send_json({'error': 'معرّف الرفع غير صالح'}, 400)
                udir = os.path.join(UPLOAD_DIR, uid)
                media = None
                if os.path.isdir(udir):
                    media = next((os.path.join(udir, fn) for fn in os.listdir(udir)
                                  if fn.startswith('media.')), None)
                if not media:
                    return self.send_json({'error': 'الملف المرفوع غير موجود — ارفع الفيديو مرة أخرى'}, 404)
                lang = str(p.get('language') or '').strip().lower()
                if lang == 'auto' or not re.fullmatch(r'[a-z]{2,3}(-[a-z]{2})?', lang):
                    lang = None
                _get_whisper()  # fail fast with a clear message if Whisper is missing
                jid = _new_job('transcribe')
                threading.Thread(target=run_transcribe_job, args=(jid, media, lang, udir),
                                 daemon=True).start()
                self.send_json({'job_id': jid})
            elif path == '/api/fetch-url':
                p = self.read_json()
                url = _normalize_url(str(p.get('url') or ''))
                _assert_public_url(url)
                _cookies = str(p.get('cookies') or '')
                if len(_cookies) > 200000:
                    raise ValueError('نص الكوكيز طويل جدًا — الصق كوكيز الموقع نفسه بس')
                jid = _new_job('fetch-url')
                threading.Thread(target=run_fetch_job, args=(jid, url, _cookies), daemon=True).start()
                self.send_json({'job_id': jid})
            else:
                self.send_json({'error': 'غير موجود'}, 404)
        except ValueError as e:
            self.send_json({'error': str(e)}, 400)
        except RuntimeError as e:
            self.send_json({'error': str(e)}, 503)
        except Exception as e:
            self.send_json({'error': str(e)}, 502)

    # --- PUT / DELETE projects
    def _project_id(self):
        parts = [p for p in urlparse(self.path).path.split('/') if p]
        if len(parts) == 3 and parts[0] == 'api' and parts[1] == 'projects':
            try: return int(parts[2])
            except ValueError: return None
        return None

    def _handle_upload_chunk(self):
        q = parse_qs(urlparse(self.path).query)
        uid = (q.get('upload_id', [self.headers.get('X-Upload-Id') or ''])[0] or '').strip()
        if not re.fullmatch(r'[0-9a-f]{16}', uid):
            return self.send_json({'error': 'معرّف رفع غير صالح'}, 400)
        try:
            idx = int(q.get('index', [self.headers.get('X-Chunk-Index') or '-1'])[0])
            length = int(self.headers.get('Content-Length') or 0)
        except (TypeError, ValueError):
            return self.send_json({'error': 'بيانات غير صالحة'}, 400)
        if idx < 0 or idx > 100000 or length <= 0 or length > 40 * 1024 * 1024:
            return self.send_json({'error': 'حجم الجزء غير صالح'}, 400)
        udir = os.path.join(UPLOAD_DIR, uid)
        os.makedirs(udir, exist_ok=True)
        part_path = os.path.join(udir, 'part-%06d' % idx)
        try:
            ctype = self.headers.get('Content-Type', '') or ''
            if ctype.startswith('multipart/form-data'):
                bm = re.search(r'boundary=(.+)$', ctype)
                if not bm:
                    return self.send_json({'error': 'multipart غير صالح'}, 400)
                boundary = bm.group(1).strip().strip('"').encode('utf-8', 'replace')
                tmp = part_path + '.body'
                _spool_body(self.rfile, length, tmp)
                try:
                    fname = _extract_part_to(tmp, boundary, part_path)
                finally:
                    try: os.remove(tmp)
                    except OSError: pass
                if not fname:
                    return self.send_json({'error': 'لم يتم العثور على بيانات الجزء'}, 400)
            else:
                _spool_body(self.rfile, length, part_path)
        except ValueError as e:
            return self.send_json({'error': str(e)}, 413)
        self.send_json({'ok': True, 'index': idx})

    def _handle_upload_complete(self):
        p = self.read_json()
        uid = str(p.get('upload_id', '')).strip()
        if not re.fullmatch(r'[0-9a-f]{16}', uid):
            return self.send_json({'error': 'معرّف رفع غير صالح'}, 400)
        name = os.path.basename(str(p.get('name', 'media')).replace('\\', '/'))
        ext = os.path.splitext(name)[1].lower()
        if ext not in MEDIA_EXTS:
            return self.send_json({'error': 'صيغة غير مدعومة — ارفع فيديو أو صوت (MP4, MOV, MKV, WebM, AVI, MP3…)'}, 415)
        try:
            total = int(p.get('total_chunks') or 0)
        except (TypeError, ValueError):
            total = 0
        if total <= 0 or total > 100000:
            return self.send_json({'error': 'عدد الأجزاء غير صالح'}, 400)
        udir = os.path.join(UPLOAD_DIR, uid)
        parts = [os.path.join(udir, 'part-%06d' % i) for i in range(total)]
        missing = [i for i, pp in enumerate(parts) if not os.path.isfile(pp)]
        if missing:
            return self.send_json({'error': 'أجزاء ناقصة من الرفع — حاول مرة أخرى'}, 400)
        dest = os.path.join(udir, 'media' + ext)
        total_size = 0
        too_big = False
        with open(dest, 'wb') as out:
            for pp in parts:
                with open(pp, 'rb') as f:
                    while True:
                        chunk = f.read(262144)
                        if not chunk:
                            break
                        out.write(chunk)
                        total_size += len(chunk)
                        if total_size > MAX_UPLOAD_BYTES:
                            too_big = True
                            break
                if too_big:
                    break
        if too_big:
            try: os.remove(dest)
            except OSError: pass
            return self.send_json({'error': 'حجم الملف يتجاوز حد الرفع المسموح (' + str(MAX_UPLOAD_BYTES // (1024 * 1024)) + 'MB)'}, 413)
        for pp in parts:
            try: os.remove(pp)
            except OSError: pass
        meta = {'id': uid, 'name': name, 'ext': ext, 'size': total_size,
                'created': int(time.time()), 'chunks': total}
        with open(os.path.join(udir, 'meta.json'), 'w', encoding='utf-8') as f:
            json.dump(meta, f, ensure_ascii=False)
        self.send_json({'ok': True, **meta, 'url': '/uploads/' + uid + '/media' + ext})

    def _handle_upload(self):
        ctype = self.headers.get('Content-Type', '') or ''
        m = re.search(r'boundary=(.+)$', ctype)
        if 'multipart/form-data' not in ctype or not m:
            return self.send_json({'error': 'ارفع الملف بطريقة صحيحة (multipart)'}, 400)
        boundary = m.group(1).strip().strip('"').encode('utf-8', 'replace')
        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            length = 0
        if length <= 0:
            return self.send_json({'error': 'ملف فارغ'}, 400)
        if length > MAX_UPLOAD_BYTES + 4 * 1024 * 1024:
            return self.send_json({'error': 'حجم الملف يتجاوز حد الرفع المسموح'}, 413)
        uid = secrets.token_hex(8)
        udir = os.path.join(UPLOAD_DIR, uid)
        os.makedirs(udir, exist_ok=True)
        tmp = os.path.join(udir, '.body.tmp')
        try:
            _spool_body(self.rfile, length, tmp)
            fname = _extract_part_to(tmp, boundary, os.path.join(udir, 'media.tmp'))
        except ValueError as e:
            return self.send_json({'error': str(e)}, 413)
        if not fname:
            return self.send_json({'error': 'لم يتم العثور على ملف صالح في الطلب'}, 400)
        base = os.path.basename(fname.replace('\\', '/'))
        ext = os.path.splitext(base)[1].lower()
        if ext not in MEDIA_EXTS:
            return self.send_json({'error': 'صيغة غير مدعومة — ارفع فيديو أو صوت (MP4, MOV, MKV, WebM, AVI, MP3…)'}, 415)
        dest = os.path.join(udir, 'media' + ext)
        os.replace(os.path.join(udir, 'media.tmp'), dest)
        try: os.remove(tmp)
        except OSError: pass
        meta = {'id': uid, 'name': base, 'ext': ext, 'size': os.path.getsize(dest), 'created': int(time.time())}
        with open(os.path.join(udir, 'meta.json'), 'w', encoding='utf-8') as f:
            json.dump(meta, f, ensure_ascii=False)
        self.send_json({'ok': True, **meta, 'url': '/uploads/' + uid + '/media' + ext})

    def do_PUT(self):
        pid = self._project_id()
        u = self.current_user()
        if pid is None or not u:
            return self.send_json({'error': 'سجل الدخول أولاً'}, 401)
        try:
            p = self.read_json(); data = p.get('data') or {}
            with db_conn() as c:
                cur = c.execute('''UPDATE projects SET name=?, source_lang=?, target_lang=?, preset=?,
                                   data_json=?, updated_at=CURRENT_TIMESTAMP
                                   WHERE id=? AND user_id=?''',
                                (str(p.get('name', data.get('name', 'بدون عنوان')))[:200],
                                 str(p.get('source', 'auto'))[:10], str(p.get('target', 'ar'))[:10],
                                 str(p.get('preset', 'cinematic'))[:60],
                                 json.dumps(data, ensure_ascii=False), pid, u['id']))
            if cur.rowcount == 0: return self.send_json({'error': 'المشروع غير موجود'}, 404)
            self.send_json({'ok': True})
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def do_DELETE(self):
        pid = self._project_id(); u = self.current_user()
        if pid is None or not u:
            return self.send_json({'error': 'سجل الدخول أولاً'}, 401)
        with db_conn() as c:
            cur = c.execute('DELETE FROM projects WHERE id=? AND user_id=?', (pid, u['id']))
        self.send_json({'ok': True} if cur.rowcount else {'error': 'غير موجود'}, 200 if cur.rowcount else 404)

if __name__ == '__main__':
    mimetypes.add_type('video/mp4', '.mp4')
    init_db()
    server = ThreadingHTTPServer(('0.0.0.0', PORT), partial(Handler, directory=SITE_DIR))
    print(f'Cinema Translate v2 on 0.0.0.0:{PORT} serving {SITE_DIR}', flush=True)
    server.serve_forever()
