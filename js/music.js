// ---- YouTube iframe API ----
var ytPlayer;
var ytReady = false;
var pendingPlay = false;

// Musiqinin səsi (0–100): adi halda və povest oxunanda
var MUSIC_VOLUME = 35;
var MUSIC_VOLUME_READING = 8;
var isReading = false;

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
