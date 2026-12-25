// ---- YouTube iframe API ----
var ytPlayer;
var ytReady = false;
var pendingPlay = false;

// Musiqinin səsi (0–100): adi halda və povest oxunanda
var MUSIC_VOLUME = 35;
var MUSIC_VOLUME_READING = 8;
var isReading = false;

// Videonun əvvəlində ~4,5 san, sonunda ~8 san səssizlik var (saniyə ilə ölçülüb).
// Son not sönən kimi birinci nota qayıdırıq ki, təkrarlar arasında boşluq olmasın.
var MUSIC_START = 4.5;
var MUSIC_END = 658.5;

function skipSilence() {
    if (ytPlayer.getPlayerState() === YT.PlayerState.PLAYING &&
        ytPlayer.getCurrentTime() >= MUSIC_END) {
        ytPlayer.seekTo(MUSIC_START, true);
    }
}

function updateMusicVolume() {
    if (ytReady) ytPlayer.setVolume(isReading ? MUSIC_VOLUME_READING : MUSIC_VOLUME);
}

(function () {
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
})();

function onYouTubeIframeAPIReady() {
    ytPlayer = new YT.Player('ytPlayer', {
        videoId: 'LkY6aTw6eWg',
        playerVars: {
            autoplay: 0,
            start: Math.floor(MUSIC_START),
            loop: 1,
            playlist: 'LkY6aTw6eWg',
            controls: 0,
            rel: 0,
            iv_load_policy: 3,
            modestbranding: 1
        },
        events: {
            onReady: function () {
                ytReady = true;
                updateMusicVolume();
                setInterval(skipSilence, 250);
                if (pendingPlay) ytPlayer.playVideo();
            }
        }
    });
}

// ---- Toggle music ----
let musicPaused = false;
function toggleMusic() {
    if (!ytReady) return;
    const bars = document.getElementById('musicBars');
    if (musicPaused) {
        ytPlayer.playVideo();
        bars.classList.remove('paused');
        musicPaused = false;
    } else {
        ytPlayer.pauseVideo();
        bars.classList.add('paused');
        musicPaused = true;
    }
}
