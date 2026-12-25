// ---- Enter site ----
function enterSite() {
    document.body.classList.add('entered');
    document.getElementById('overlay').classList.add('fade-out');
    document.getElementById('main').classList.add('visible');
    document.getElementById('controls').style.display = 'flex';
    document.getElementById('musicStatus').style.display = 'flex';

    if (ytReady) {
        ytPlayer.playVideo();
    } else {
        pendingPlay = true;
    }
}

// ---- Reading progress bar ----
window.addEventListener('scroll', () => {
    const scrolled  = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    document.getElementById('progress').style.width =
        maxScroll > 0 ? (scrolled / maxScroll * 100) + '%' : '0%';
});

// Səslər siyahısını doldur (Chrome onu asinxron yükləyir)
fillVoices();
if (hasTTS) {
    speechSynthesis.onvoiceschanged = fillVoices;
    window.addEventListener('pagehide', stopReading);
}

// ---- Düymələr ----
document.getElementById('enterBtn').addEventListener('click', enterSite);
document.getElementById('musicStatus').addEventListener('click', toggleMusic);
document.getElementById('readBtn').addEventListener('click', () => readStory());
document.getElementById('stopBtn').addEventListener('click', stopReading);
