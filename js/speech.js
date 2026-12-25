// ---- Text-to-speech ----
// Yalnız Azərbaycan və Türk səsləri istifadə olunur. Belə səs yoxdursa,
// brauzer mətni ingilis səsi ilə oxumasın deyə oxu başlamır, mesaj göstərilir.
const hasTTS = 'speechSynthesis' in window;
let readId = 0; // hər yeni oxu / dayandırma köhnə oxunu etibarsız edir

function getStoryVoices() {
    if (!hasTTS) return [];
    const all = speechSynthesis.getVoices();
    const byLang = code => all.filter(v => /^[a-z]+/i.exec(v.lang)?.[0].toLowerCase() === code);
    return [...byLang('az'), ...byLang('tr')];
}

// "Microsoft Banu Online (Natural) - …" əvəzinə sadəcə "Banu"
function voiceLabel(name) {
    if (/banu/i.test(name)) return 'Banu';
    if (/bab[eə]k/i.test(name)) return 'Babək';
    return name;
}

function fillVoices() {
    const select   = document.getElementById('voiceSelect');
    const previous = select.value;
    const usable   = getStoryVoices();
    // Siyahıda yalnız Azərbaycan səsləri görünür; Türk səsi gizli ehtiyatdır
    const voices   = usable.filter(v => /^az/i.test(v.lang));
    select.innerHTML = '';
    voices.forEach(v => select.add(new Option(voiceLabel(v.name), v.voiceURI)));
    if (voices.some(v => v.voiceURI === previous)) select.value = previous;
    select.style.display = voices.length ? '' : 'none';
    if (usable.length) showVoiceMsg('');
}

function showVoiceMsg(message) {
    const el = document.getElementById('voiceMsg');
    el.textContent = message;
    el.style.display = message ? 'block' : 'none';
}

function setReading(on) {
    isReading = on;
    updateMusicVolume();
    document.getElementById('readBtn').textContent = position ? '▶ Davam et' : '🔊 Dinlə';
    document.getElementById('readBtn').style.display = on ? 'none' : 'flex';
    document.getElementById('pauseBtn').style.display = on ? 'flex' : 'none';
}

// Chrome uzun mətni bir dəfəyə oxuya bilmir — abzası cümlələrə görə hissələrə böl.
// Hər sözün həm hissədəki (at), həm də abzasdakı (start, end) yeri saxlanılır.
function splitBlock(block, max = 200) {
    const chunks = [];
    let chunk = { block, text: '', words: [] };
    const flush = () => {
        if (/[\p{L}\p{N}]/u.test(chunk.text)) chunks.push(chunk);
        chunk = { block, text: '', words: [] };
    };
    for (const match of block.textContent.matchAll(/\S+/g)) {
        const word = match[0];
        const length = chunk.text.length;
        if (length && (length + word.length + 1 > max ||
            (length > max / 2 && /[.!?…]["”»]?$/.test(chunk.text)))) flush();
        if (chunk.text) chunk.text += ' ';
        chunk.words.push({ at: chunk.text.length, start: match.index, end: match.index + word.length });
        chunk.text += word;
    }
    flush();
    return chunks;
}

// Oxunacaq hissələr: başdan və ya verilmiş fəsildən povestin sonuna qədər
function storyChunks(chapterId) {
    const blocks  = [...document.querySelectorAll('#storyTitle, #storyContent p, #storyContent h2')];
    const chapter = chapterId && document.getElementById(chapterId);
    const start   = chapter ? blocks.findIndex(block => chapter.contains(block)) : 0;
    return blocks.slice(Math.max(0, start)).flatMap(block => splitBlock(block));
}

// ---- Oxunan sözün parıldaması və səhifənin onun ardınca sürüşməsi ----
// CSS Custom Highlight API mətnin HTML-inə toxunmadan rəngləyir;
// onu tanımayan köhnə brauzerdə yalnız sürüşmə işləyir.
const canHighlight = 'highlights' in CSS && typeof Highlight === 'function';
const USER_SCROLL_PAUSE = 5000; // oxucu özü sürüşdürəndə bu qədər (ms) mane olma
let userScrolledAt = -Infinity;
let autoScrolledAt = -Infinity;

function textRange(block, start, end) {
    const range  = document.createRange();
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let offset = 0, started = false;
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!started && start < offset + node.length) {
            range.setStart(node, start - offset);
            started = true;
        }
        if (started && end <= offset + node.length) {
            range.setEnd(node, end - offset);
            break;
        }
        offset += node.length;
    }
    return range;
}

function highlight(name, range, priority) {
    if (!canHighlight) return;
    const mark = new Highlight(range);
    mark.priority = priority;
    CSS.highlights.set(name, mark);
}

function clearHighlight() {
    glowRange = null;
    drawGlow();
    if (!canHighlight) return;
    CSS.highlights.delete('reading-chunk');
    CSS.highlights.delete('reading-word');
}

function followRange(range) {
    const now = performance.now();
    if (now - userScrolledAt < USER_SCROLL_PAUSE || now - autoScrolledAt < 700) return;
    const top = range.getBoundingClientRect().top;
    if (top > innerHeight * 0.2 && top < innerHeight * 0.6) return;
    autoScrolledAt = now;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: top - innerHeight * 0.35, behavior: calm ? 'auto' : 'smooth' });
}

// ::highlight box-shadow dəstəkləmir, ona görə işıq sözün arxasında ayrıca
// elementdir. Sətirdən-sətrə keçən söz üçün hər sətirdə biri olur.
let glowRange = null;

function drawGlow() {
    document.querySelectorAll('.word-glow').forEach(el => el.remove());
    if (!glowRange) return;
    const main   = document.getElementById('main');
    const origin = main.getBoundingClientRect();
    for (const rect of glowRange.getClientRects()) {
        if (!rect.width) continue;
        const glow = document.createElement('div');
        glow.className = 'word-glow';
        glow.setAttribute('aria-hidden', 'true');
        glow.style.left   = rect.left - origin.left + 'px';
        glow.style.top    = rect.top + rect.height / 2 - origin.top + 'px';
        glow.style.width  = rect.width + 'px';
        main.append(glow);
    }
}

window.addEventListener('resize', drawGlow);

function showChunk({ block, words }, from) {
    const next = words.find(w => w.at >= from);
    if (from === 0) {
        if (canHighlight) CSS.highlights.delete('reading-word');
        glowRange = null;
        drawGlow();
    }
    highlight('reading-chunk', textRange(block, words[0].start, words.at(-1).end), 0);
    followRange(textRange(block, next.start, next.end));
}

function showWord(block, word) {
    glowRange = textRange(block, word.start, word.end);
    highlight('reading-word', glowRange, 1);
    drawGlow();
    followRange(glowRange);
}

for (const type of ['wheel', 'touchmove']) {
    window.addEventListener(type, () => { userScrolledAt = performance.now(); }, { passive: true });
}
window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) {
        userScrolledAt = performance.now();
    }
});

// Qalınan yer: { chunks, index, from } — from hissənin daxilində sözün yeridir
let position = null;

function readStory(chapterId = null) {
    position = { chunks: storyChunks(chapterId), index: 0, from: 0 };
    playReading();
}

// "Dinlə / Davam et": pauzadan sonra qaldığı sözdən, əks halda başdan oxuyur
function resumeReading() {
    if (position) playReading();
    else readStory();
}

function playReading(attempt = 0) {
    const id = ++readId;
    const voices = getStoryVoices();
    if (!voices.length) {
        // Chrome səsləri gec yükləyə bilər — qısa müddət gözlə
        if (hasTTS && speechSynthesis.getVoices().length === 0 && attempt < 10) {
            setTimeout(() => { if (id === readId) playReading(attempt + 1); }, 300);
            return;
        }
        showVoiceMsg('Bu brauzerdə Azərbaycan və ya Türk səsi tapılmadı. Povesti dinləmək üçün səhifəni Microsoft Edge ilə açın.');
        return;
    }

    fillVoices();
    const selected = document.getElementById('voiceSelect').value;
    const voice    = voices.find(v => v.voiceURI === selected) || voices[0];

    speechSynthesis.cancel();
    setReading(true);
    userScrolledAt = autoScrolledAt = -Infinity;

    const speakNext = () => {
        if (id !== readId) return;
        const { chunks, index, from } = position;
        if (index >= chunks.length) {
            position = null;
            clearHighlight();
            setReading(false);
            // Dinləyən oxucunu final səhnəsinə apar
            document.getElementById('finale').scrollIntoView({ behavior: 'smooth' });
            return;
        }
        const chunk = chunks[index];
        const utt = new SpeechSynthesisUtterance(chunk.text.slice(from));
        utt.voice = voice;
        utt.lang  = voice.lang;
        utt.rate  = 0.88;
        // Bəzi səslər söz hadisəsi göndərmir — onda yalnız cümlə işıqlı qalır
        utt.onboundary = event => {
            if (id !== readId || event.name === 'sentence') return;
            const word = chunk.words.findLast(w => w.at <= from + event.charIndex);
            if (!word) return;
            position.from = word.at;
            showWord(chunk.block, word);
        };
        utt.onend = () => {
            if (id !== readId) return;
            position.index++;
            position.from = 0;
            speakNext();
        };
        utt.onerror = () => {
            if (id !== readId) return;
            setReading(false);
            showVoiceMsg('Səsləndirmə alınmadı. Başqa səs seçin və ya yenidən cəhd edin.');
        };
        window.currentUtterance = utt; // Chrome obyekti yaddaşdan silməsin
        showChunk(chunk, from);
        speechSynthesis.speak(utt);
    };
    speakNext();
}

// speechSynthesis.pause() onlayn səslərdə etibarlı deyil: oxunu kəsib yerini
// saxlayırıq. Söz işıqlı qalır ki, harada dayandığı görünsün.
function pauseReading() {
    readId++;
    if (hasTTS) speechSynthesis.cancel();
    setReading(false);
}
