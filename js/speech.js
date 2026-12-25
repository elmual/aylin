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
    document.getElementById('readBtn').style.display = on ? 'none' : 'flex';
    document.getElementById('stopBtn').style.display = on ? 'flex' : 'none';
}

// Chrome uzun mətni bir dəfəyə oxuya bilmir — cümlələrə görə hissələrə böl
function splitText(text, max = 200) {
    const chunks = [];
    for (const line of text.split(/\n+/)) {
        let current = '';
        for (const word of line.trim().split(/\s+/)) {
            if (current && (current.length + word.length + 1 > max ||
                (current.length > max / 2 && /[.!?…]["”»]?$/.test(current)))) {
                chunks.push(current);
                current = '';
            }
            current += (current ? ' ' : '') + word;
        }
        if (/[\p{L}\p{N}]/u.test(current)) chunks.push(current);
    }
    return chunks;
}

// Oxunacaq mətn: başdan və ya verilmiş fəsildən povestin sonuna qədər
function storyText(chapterId) {
    const parts = [...document.getElementById('storyContent').children];
    const start = chapterId ? parts.findIndex(part => part.id === chapterId) : 0;
    const text  = parts.slice(Math.max(0, start)).map(part => part.innerText).join('\n');
    return start > 0 ? text : document.getElementById('storyTitle').innerText + '.\n' + text;
}

function readStory(chapterId = null, attempt = 0) {
    const voices = getStoryVoices();
    if (!voices.length) {
        // Chrome səsləri gec yükləyə bilər — qısa müddət gözlə
        if (hasTTS && speechSynthesis.getVoices().length === 0 && attempt < 10) {
            setTimeout(() => readStory(chapterId, attempt + 1), 300);
            return;
        }
        showVoiceMsg('Bu brauzerdə Azərbaycan və ya Türk səsi tapılmadı. Povesti dinləmək üçün səhifəni Microsoft Edge ilə açın.');
        return;
    }

    fillVoices();
    const selected = document.getElementById('voiceSelect').value;
    const voice    = voices.find(v => v.voiceURI === selected) || voices[0];
    const chunks   = splitText(storyText(chapterId));

    const id = ++readId;
    speechSynthesis.cancel();
    setReading(true);

    const speakNext = i => {
        if (id !== readId) return;
        if (i >= chunks.length) { setReading(false); return; }
        const utt = new SpeechSynthesisUtterance(chunks[i]);
        utt.voice = voice;
        utt.lang  = voice.lang;
        utt.rate  = 0.88;
        utt.onend = () => speakNext(i + 1);
        utt.onerror = () => {
            if (id !== readId) return;
            setReading(false);
            showVoiceMsg('Səsləndirmə alınmadı. Başqa səs seçin və ya yenidən cəhd edin.');
        };
        window.currentUtterance = utt; // Chrome obyekti yaddaşdan silməsin
        speechSynthesis.speak(utt);
    };
    speakNext(0);
}

function stopReading() {
    readId++;
    if (hasTTS) speechSynthesis.cancel();
    setReading(false);
}
