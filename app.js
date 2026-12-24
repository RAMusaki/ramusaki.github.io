// Languages, and the choice between the 3D scene (computers) and the light picture version (phones, tablets, slow PCs).
import { EMBLEM } from './brand.js';
const $ = id => document.getElementById(id), root = document.documentElement, parts = [...document.querySelectorAll('section')], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
{ const l = document.createElement('link'); l.rel = 'icon'; l.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 1000 976"><rect x="-60" y="-60" width="1000" height="976" rx="160" fill="#a81d18"/><path fill="#fff1dc" d="${EMBLEM}"/></svg>`); document.head.append(l); }

let scene = null;
// where the text stands above the scene, tell the camera how much of the window the text takes
const room = () => parts.map((p, i) => { const f = (p.querySelector('.txt').getBoundingClientRect().bottom - p.getBoundingClientRect().top) / innerHeight; return i === 0 || i > 3 || innerWidth < 820 ? clamp(f, .2, .68) : i > 1 ? -f : 0; }); // below zero: the text is beside the scene, so only make sure the board stays under it
const measure = () => scene?.room(room());
/* ---------- languages: English is in index.html ---------- */
const WORDS = {
  az: {
    name: 'Amin Rəhimov', nGames: 'Oyunlar', nWeb: 'Veb', hWeb: 'Veb-saytlar', nCode: 'Kod', nMail: 'Əlaqə', write: 'Mənə yaz', flip: 'Kartı çevir', unflip: 'Geri çevir',
    hero: 'Oyunlar üçün rəsm çəkirəm və kod yazıram. Üç nəfərlik DevOra oyun studiyasının art direktoruyam və Bakıda kompüter mühəndisliyi oxuyuram.',
    games: 'Komandada yeganə rəssam mənəm: personajlar, kartlar, otaqlar və interfeyslər mənim işimdir.', soccer: 'hazırlanır, demosu var', ghost: '5-ci yer, OU Game Jam', itch: 'Oyunları itch.io-da aç', gamble: '6-cı yer, Game Jam Plus', pm: '10-cu yer, GamePons Jam',
    web: 'Veb-developer işləmişəm. Telefonda da rahat açılan saytlar hazırlayıram: kiçik biznes üçün bir səhifədən bu kart kimi 3D saytlara qədər.', site1: 'oyun studiyamızın 3D saytı', site2: 'bərbərxana üçün demo sayt', devora: 'DevOra saytını aç',
    channel: 'Oyun əfsanələri haqqında kanalım: əslində nə olub, nəyi oyunçular uydurub. İlk buraxılış Civilization-dakı nüvə Qandisi haqqındadır. Rus dilində.', watch: 'YouTube-da bax',
    code: 'Bunlar öz layihələrimdir, onları süni intellekt alətləri ilə birlikdə hazırlayıram.', ss: 'Ekrandakı tapşırığa baxıb onu necə həll etməyi izah edən Android tətbiqi. Qapalı testdədir.', rw: 'Veb səhifələri izləyir və nəyin dəyişdiyini Telegram-da qısaca yazır.', rv: 'Kompüter üçün şəxsi səsli köməkçim.', pb: 'Məhsul istədiyin qiymətə düşəndə Telegram-da xəbər verir.', gh: 'GitHub-da kod',
    mail: 'Sayt, Telegram botu və ya oyun üçün art lazımdırsa, LinkedIn-də yaz.', ytt: 'YouTube və TikTok', ours: 'DevOra oyunları'
  },
  ru: {
    name: 'Амин Рагимов', nGames: 'Игры', nWeb: 'Веб', hWeb: 'Веб-разработка', nCode: 'Проекты', nMail: 'Контакты', write: 'Написать мне', flip: 'Перевернуть визитку', unflip: 'Перевернуть обратно',
    hero: 'Рисую арт для игр и пишу код. Я арт-директор DevOra, игровой студии из трёх человек, и учусь на компьютерного инженера в Баку.',
    games: 'В команде я единственный художник: персонажи, карты, комнаты и интерфейсы на мне.', soccer: 'в разработке, есть демо', ghost: '5-е место, OU Game Jam', itch: 'Открыть игры на itch.io', gamble: '6-е место, Game Jam Plus', pm: '10-е место, GamePons Jam',
    web: 'Работал веб-разработчиком. Делаю сайты, которые удобно открываются с телефона: от одной страницы для малого бизнеса до 3D, как эта визитка.', site1: '3D-сайт нашей игровой студии', site2: 'демо-сайт барбершопа', devora: 'Открыть сайт DevOra',
    channel: 'Мой канал об игровых легендах: что было на самом деле, а что придумали игроки. Первый выпуск про ядерного Ганди в Civilization.', watch: 'Смотреть на YouTube',
    code: 'Это мои собственные проекты, делаю их вместе с ИИ-инструментами.', ss: 'Приложение для Android: смотрит на задачу на экране и объясняет, как её решить. В закрытом тесте.', rw: 'Следит за веб-страницами и коротко пишет в Telegram, что изменилось.', rv: 'Мой личный голосовой помощник для компьютера.', pb: 'Пишет в Telegram, когда товар подешевел до нужной цены.', gh: 'Код на GitHub',
    mail: 'Пиши в LinkedIn, если нужен сайт, бот в Telegram или арт для игры.', ytt: 'YouTube и TikTok', ours: 'Игры DevOra'
  }, en: { unflip: 'Flip it back' }
}, words = [...document.querySelectorAll('[data-t]')]; let lang = 'en', turned = false;
for (const n of words) WORDS.en[n.dataset.t] = n.textContent;
const say = n => { n.textContent = WORDS[lang][n.id === 'flip' && turned ? 'unflip' : n.dataset.t]; };
function speak(l, save) { lang = root.lang = l; words.forEach(say); document.title = WORDS[l].name; for (const k of ['en', 'az', 'ru']) $('lang-' + k).setAttribute('aria-pressed', k === l); if (save) keep.set('ram-lang', l); measure(); }
{ const l = (keep.get('ram-lang') || navigator.language || '').slice(0, 2); if (l === 'az' || l === 'ru') speak(l); }
for (const k of ['en', 'az', 'ru']) $('lang-' + k).addEventListener('click', () => speak(k, true));
const showTurn = v => { turned = v; say($('flip')); };

/* ---------- scrolling: the header steps aside, and the camera learns which section is on screen ---------- */
const bar = document.querySelector('header'); let was = scrollY;
function place() { // 0 is the first section, 1 the second, and in between the camera is on its way
  const y = scrollY, top = parts.map(p => p.offsetTop), last = parts.length - 1; if (y + innerHeight >= root.scrollHeight - 4) return last;
  let i = 0; while (i < last && y >= top[i + 1]) i++; if (i === last) return last;
  const long = Math.max(0, parts[i].offsetHeight - innerHeight), f = clamp((y - top[i] - long) / Math.max(1, top[i + 1] - top[i] - long)), k = clamp((f - .2) / .66); return i + k * k * (3 - 2 * k);
}
addEventListener('scroll', () => { if (Math.abs(scrollY - was) > 6) { bar.classList.toggle('away', scrollY > was && scrollY > 160); was = scrollY; } scene?.go(place()); }, { passive: true });
addEventListener('resize', () => { measure(); scene?.go(place()); }); bar.addEventListener('focusin', () => bar.classList.remove('away'));

/* ---------- things in the scene that open a page: scene.js puts each link over its object ---------- */
const DOORS = { soccer: ['SOCCER PACKS', 'https://okaniyev.itch.io/soccer-packs'], pm: ['pm', 'https://okaniyev.itch.io/pm'], ghost: ['Ghost Mirror', 'https://okaniyev.itch.io/ghost-mirror'], gamble: ['GambleOrDie', 'https://okaniyev.itch.io/gambleordie'], devora: ['devora-games.github.io', 'https://devora-games.github.io'] };
const links = Object.fromEntries(Object.entries(DOORS).map(([n, [text, href]]) => { // later ones lie on top
  const l = document.createElement('a'); Object.assign(l, { href, target: '_blank', rel: 'noopener', tabIndex: -1 }); $('doors').append(l);
  l.addEventListener('pointermove', e => { const t = $('tag'); t.textContent = text; t.classList.add('on'); t.style.transform = `translate(${Math.min(innerWidth - t.offsetWidth - 12, e.clientX + 16)}px,${Math.min(innerHeight - 46, e.clientY + 18)}px)`; }); l.addEventListener('pointerleave', () => $('tag').classList.remove('on')); return [n, l];
}));

/* ---------- which version ---------- */
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, iPad = /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
const computer = matchMedia('(hover:hover) and (pointer:fine)').matches && !iPad;
const can = computer && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })(); let turnNo = 0;
root.classList.toggle('can', can);
async function show3D() {
  const n = ++turnNo; root.classList.remove('lite'); root.classList.add('deep'); $('mode').setAttribute('aria-pressed', true);
  try {
    const { start } = await import('./scene.js'); if (n !== turnNo) return;
    const old = $('scene'), fresh = old.cloneNode(); old.replaceWith(fresh); // a stopped canvas cannot be reused
    const s = await start(fresh, { calm, onSlow: showLite, onPick: i => parts[i].scrollIntoView() }); if (n !== turnNo) return s.stop();
    scene = s; s.doors(links); measure(); document.fonts.ready.then(measure); s.onTurn(showTurn); s.jump(place()); showTurn(false); root.classList.add('ready');
  } catch (e) { console.error(e); if (n === turnNo) showLite(); }
}
function showLite() { turnNo++; scene?.stop(); scene = null; root.classList.remove('deep', 'ready'); root.classList.add('lite'); $('mode').setAttribute('aria-pressed', false); showTurn(false); light(); }
$('mode').addEventListener('click', () => { const on = !scene; keep.set('ram-3d', on ? 'on' : 'off'); on ? show3D() : showLite(); });
$('flip').addEventListener('click', () => { if (scene) { scrollTo({ top: 0 }); scene.turn(); } else flipLite(); });

/* ---------- light version: every picture is a strip of frames taken from the same 3D scene ---------- */
const SHOTS = { card: [16, 800, 800], games: [10, 800, 720], web: [10, 800, 660], channel: [10, 800, 760], code: [10, 960, 560], plug: [12, 1000, 540] }; // frames, width, height
const SPOTS = {
  soccer: ['games', '11.4% 75.2%,23.7% 19.8%,50.9% 20.7%,49.7% 61.2%,43.0% 77.5%'],
  pm: ['games', '54.4% 60.8%,55.7% 20.8%,84.2% 21.7%,82.2% 62.5%'],
  ghost: ['games', '52.4% 68.9%,52.6% 41.8%,72.0% 42.7%,71.0% 70.1%'],
  gamble: ['games', '67.7% 76.9%,68.2% 58.1%,82.1% 57.1%,81.1% 75.7%'],
  devora: ['web', '30.1% 35.5%,70.6% 32.0%,69.6% 65.2%,31.1% 71.1%']
}; // where the links lie on the last frame, in percent: printed by lite.py
let lit = null;
function flipLite() { if (!lit) return; showTurn(!turned); lit.card.goal = turned ? 1 : 0; lit.run(); }
function light() {
  if (lit) return; lit = {}; const all = [...document.querySelectorAll('[data-shot]')].map(el => { const n = el.dataset.shot, [frames, w, h] = SHOTS[n], c = document.createElement('canvas'); c.width = w; c.height = h; c.style.cssText = 'display:block;width:100%;height:auto'; el.append(c); return lit[n] = { el, n, frames, w, h, g: c.getContext('2d'), at: 0, goal: 0, shown: -1, im: null }; });
  const near = new IntersectionObserver(l => l.forEach(i => { if (!i.isIntersecting) return; const o = lit[i.target.dataset.shot]; near.unobserve(o.el); const im = new Image(); im.onload = () => { o.im = im; run(); }; im.src = `img/lite/${o.n}.webp`; }), { rootMargin: '900px' });
  const paint = o => { const f = Math.round(o.at * (o.frames - 1)); if (!o.im || f === o.shown) return; o.shown = f; const cols = 4, fw = o.im.width / cols, fh = o.im.height / Math.ceil(o.frames / cols); o.g.clearRect(0, 0, o.w, o.h); o.g.drawImage(o.im, f % cols * fw, Math.floor(f / cols) * fh, fw, fh, 0, 0, o.w, o.h); };
  let raf = 0, last = 0; const tick = now => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let busy = false; for (const o of all) { const d = o.goal - o.at, v = (o.n === 'card' ? 1.5 : 1.7) * dt; o.at = calm || Math.abs(d) <= v ? o.goal : o.at + Math.sign(d) * v; if (o.at !== o.goal) busy = true; paint(o); } raf = busy ? requestAnimationFrame(tick) : 0; };
  const run = lit.run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const see = () => { const end = scrollY + innerHeight >= root.scrollHeight - 60; for (const o of all) { if (o.n === 'card') continue; const b = o.el.getBoundingClientRect(), mid = b.top + b.height * .5; o.goal = mid < innerHeight * .8 && mid > innerHeight * -.1 || end && o.n === 'plug' ? 1 : 0; } run(); }; // a chip opens when its picture comes into view
  addEventListener('scroll', see, { passive: true }); addEventListener('resize', see); all.forEach(o => near.observe(o.el)); see();
  for (const [n, [shot, shape]] of Object.entries(SPOTS)) { const d = links[n].cloneNode(); d.style.cssText = `position:absolute;inset:0;display:block;clip-path:polygon(${shape})`; lit[shot].el.append(d); } // the same links over the pictures
  lit.card.el.addEventListener('click', flipLite); lit.card.el.style.cursor = 'pointer';
}

can && keep.get('ram-3d') !== 'off' ? show3D() : showLite();

addEventListener('contextmenu', e => { if (e.target.closest?.('canvas, .shot') && !e.target.closest('a')) e.preventDefault(); });
