// ---- Generate stars ----
(function () {
    const container = document.getElementById('stars');
    for (let i = 0; i < 120; i++) {
        const s = document.createElement('div');
        s.className = 'star';
        const size = Math.random() * 2.5 + 0.5;
        s.style.cssText = `
            width:${size}px; height:${size}px;
            top:${Math.random()*100}%;
            left:${Math.random()*100}%;
            --o:${Math.random()*0.6+0.2};
            --d:${Math.random()*4+2}s;
            animation-delay:${Math.random()*5}s;
        `;
        container.appendChild(s);
    }
})();

// ---- Buludlar: kənarları birləşən küy (noise) teksturası ----
(function () {
    function cloudTexture(seed, cover) {
        const W = 1024, H = 320;
        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');
        const img = ctx.createImageData(W, H);

        const hash = (x, y) => {
            const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
            return n - Math.floor(n);
        };
        const smooth = t => t * t * (3 - 2 * t);
        const noise = (x, y, period) => {
            const xi = Math.floor(x), yi = Math.floor(y);
            const u = smooth(x - xi), v = smooth(y - yi);
            const x0 = xi % period, x1 = (xi + 1) % period;
            const a = hash(x0, yi),     b = hash(x1, yi);
            const c = hash(x0, yi + 1), d = hash(x1, yi + 1);
            return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
        };

        for (let y = 0; y < H; y++) {
            const edge = Math.min(1, (H - y) / (H * 0.55)); // aşağıya doğru əriyir
            for (let x = 0; x < W; x++) {
                let sum = 0, amp = 0.5;
                for (let o = 0, cells = 6; o < 6; o++, cells *= 2, amp /= 2) {
                    sum += amp * noise(x / W * cells, y / H * cells * 0.6 + o * 17, cells);
                }
                let d = (sum - cover) / 0.11;
                d = smooth(Math.max(0, Math.min(1, d))) * smooth(edge);
                // nazik yerlər ay işığında açıq, qalın yerlər tünd
                const i = (y * W + x) * 4;
                img.data[i]     = 128 - 88 * d;
                img.data[i + 1] = 130 - 88 * d;
                img.data[i + 2] = 158 - 94 * d;
                img.data[i + 3] = 255 * d;
            }
        }
        ctx.putImageData(img, 0, 0);
        return `url(${canvas.toDataURL()})`;
    }

    document.querySelector('.cloud-far').style.backgroundImage  = cloudTexture(3, 0.50);
    document.querySelector('.cloud-near').style.backgroundImage = cloudTexture(8, 0.47);
})();

// ---- Başını aşağı əymiş bənövşələr ----
(function () {
    const meadow = document.getElementById('meadow');
    const colors = [['#7a55c4', '#4a2c8c'], ['#8c68d6', '#573aa0'], ['#6a48b4', '#3c2478'], ['#9a7ade', '#6444ac']];

    function violet(x, height, flip, [light, dark]) {
        // külək soldan sağa dalğa kimi keçir
        const delay = -(7 - x / 100 * 3.5) - Math.random() * 0.8;
        return `
        <svg class="violet" viewBox="0 0 140 200" data-x="${x}" data-h="${height}" data-delay="${delay.toFixed(2)}">
            <g ${flip ? 'transform="translate(140 0) scale(-1 1)"' : ''}>
                <path d="M70 200C52 186 22 184 14 160C32 148 62 160 70 200Z" fill="#234a34"/>
                <path d="M70 200C84 178 112 172 128 182C122 200 94 206 70 200Z" fill="#1b3c2b"/>
                <path d="M70 200C54 182 34 170 14 160M70 200C90 188 108 182 128 182" fill="none" stroke="#3d6e50" stroke-width="1"/>
                <path d="M70 200C64 140 56 84 66 54C72 35 89 33 92 48" fill="none" stroke="#3f7350" stroke-width="3.4" stroke-linecap="round"/>
                <g class="head">
                    <g transform="translate(94 66) rotate(16)">
                        <path d="M-3-6C-26-26-38-8-29 5C-22 13-8 8 0 0Z" fill="${dark}"/>
                        <path d="M3-6C24-28 38-10 30 4C23 13 9 8 0 0Z" fill="${dark}"/>
                        <path d="M-1 0C-24-4-33 14-23 25C-13 32-3 16 0 4Z" fill="${light}"/>
                        <path d="M1 0C24-5 34 12 24 24C14 32 4 16 0 4Z" fill="${light}"/>
                        <path d="M0 1C-17 14-16 38 0 41C16 38 17 14 0 1Z" fill="${light}"/>
                        <path d="M0 8V28M-3 9C-6 16-7 21-7 26M3 9C6 16 7 21 7 26" stroke="${dark}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
                        <ellipse cx="0" cy="5" rx="5" ry="4.5" fill="#f3ecff"/>
                        <circle cx="0" cy="5" r="2.4" fill="#eebc4e"/>
                        <path d="M-11-9C-6-20 6-20 11-9C5-5-5-5-11-9Z" fill="#356346"/>
                    </g>
                </g>
            </g>
        </svg>`;
    }

    function plant() {
        const width = window.innerWidth;
        const tall  = meadow.clientHeight;
        const count = Math.max(9, Math.min(38, Math.round(width / 46)));
        const list  = [];
        for (let i = 0; i < count; i++) {
            const x = (i + 0.5 + (Math.random() - 0.5) * 0.7) / count * 100;
            list.push({ x, h: tall * (0.48 + Math.random() * 0.42) });
        }
        list.sort((a, b) => b.h - a.h); // hündürlər arxada
        meadow.innerHTML = list.map(f =>
            violet(f.x, f.h, Math.random() < 0.35, colors[Math.floor(Math.random() * colors.length)])
        ).join('');
        meadow.querySelectorAll('.violet').forEach(el => {
            el.style.left = el.dataset.x + '%';
            el.style.setProperty('--h', el.dataset.h + 'px');
            el.style.setProperty('--delay', el.dataset.delay + 's');
        });
    }

    plant();
    let lastWidth = window.innerWidth, timer;
    window.addEventListener('resize', () => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        clearTimeout(timer);
        timer = setTimeout(plant, 200);
    });
})();
