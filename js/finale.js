// ---- Final: səhifənin sonunda obrazların şəkilləri növbə ilə yanıb-sönür ----
(function () {
    const finale = document.getElementById('finale');
    const images = [...finale.querySelectorAll('img')];
    let onScreen = false;

    // Şəkillər yüklənməmiş başlamasın, amma zəif internetdə sonsuz da gözləməsin
    const imagesReady = () => Promise.race([
        Promise.allSettled(images.map(img => img.decode())),
        new Promise(resolve => setTimeout(resolve, 8000)),
    ]);

    new IntersectionObserver(async ([entry]) => {
        onScreen = entry.intersectionRatio >= 0.5;
        document.body.classList.toggle('finale-on', onScreen);
        if (onScreen) {
            await imagesReady();
            if (onScreen) finale.classList.add('playing');
        } else if (!entry.isIntersecting) {
            finale.classList.remove('playing'); // qayıdanda yenidən başdan başlasın
        }
    }, { threshold: [0, 0.5] }).observe(finale);
})();
