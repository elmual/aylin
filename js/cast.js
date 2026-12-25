// ---- Yan şəkillər: oxunan hissədə söhbət kimdən gedirsə, o görünür ----
// Əli sağda, qalanları solda. Əli hissədə yoxdursa, sağda ikinci obraz görünə bilər.
(function () {
    const PEOPLE = {
        aylin:    { image: 'images/aylin.jpeg',    name: /(?<!\p{L})Aylin/gu },
        ali:      { image: 'images/ali.png',       name: /(?<!\p{L})Əli(?!yev)/gu },
        sona:     { image: 'images/sona.jpeg',     name: /(?<!\p{L})Sona(?!\p{L})/gu },
        zernigar: { image: 'images/zernigar.jpeg', name: /(?<!\p{L})(Zərnigar|[Nn]ənə)/gu },
        nergiz:   { image: 'images/nergiz.jpeg',   name: /(?<!\p{L})Nərgiz/gu },
    };
    const OTHERS  = Object.keys(PEOPLE).filter(id => id !== 'ali');
    const DEFAULT = { left: 'aylin', right: 'ali' }; // epiqraf, son söz və adsız hissələr
    const BEFORE = 0.8;  // adın təsiri sonrakı abzaslarda belə azalır (“o”, “qız” deyiləndə də qalsın)
    const AFTER  = 0.45; // qarşıdan gələn ad da bir az təsir edir
    const MIN    = 0.1;  // bundan zəifdirsə, artıq söhbət ondan getmir
    const STICKY = 1.3;  // şəkil hər abzasda dəyişməsin: yenisi nəzərəçarpan qədər güclü olmalıdır

    // Bir fəslin hər abzası üçün: { left, right }
    function castChapter(blocks) {
        const scores = {};
        let anyone = false;
        for (const [id, { name }] of Object.entries(PEOPLE)) {
            const hits = blocks.map(block => Math.min(2, (block.textContent.match(name) || []).length));
            if (hits.some(Boolean)) anyone = true;
            const total = [...hits];
            let carry = 0;
            for (let i = 0; i < hits.length; i++) {
                total[i] += carry;
                carry = (carry + hits[i]) * BEFORE;
            }
            carry = 0;
            for (let i = hits.length - 1; i >= 0; i--) {
                total[i] += carry;
                carry = (carry + hits[i]) * AFTER;
            }
            scores[id] = total;
        }
        if (!anyone) return blocks.map(() => DEFAULT);

        let left = null;
        return blocks.map((_, i) => {
            const ranked = OTHERS.filter(id => scores[id][i] >= MIN).sort((a, b) => scores[b][i] - scores[a][i]);
            if (!ranked.includes(left) || scores[ranked[0]][i] > scores[left][i] * STICKY) left = ranked[0] ?? null;
            const right = scores.ali[i] >= MIN ? 'ali' : ranked.find(id => id !== left) ?? null;
            return { left, right };
        });
    }

    const blocks = [...document.querySelectorAll('#storyContent p, #storyContent h2')];
    const cast   = new Map();
    const byChapter = Map.groupBy
        ? Map.groupBy(blocks, block => block.closest('.chapter'))
        : blocks.reduce((map, block) => {
            const chapter = block.closest('.chapter');
            return map.set(chapter, [...(map.get(chapter) || []), block]);
        }, new Map());
    for (const [chapter, list] of byChapter) {
        const result = chapter ? castChapter(list) : list.map(() => DEFAULT);
        list.forEach((block, i) => cast.set(block, result[i]));
    }

    // Hər tərəfdə şəkillər üst-üstədir, biri sönür, o biri yanır
    function slot(side) {
        const box = document.querySelector('.cast-' + side);
        const faces = {};
        let shown = null;
        return async id => {
            if (id === shown) return;
            shown = id;
            if (id && !faces[id]) {
                const img = faces[id] = new Image();
                img.className = 'cast-face face-' + id;
                img.alt = '';
                img.src = PEOPLE[id].image;
                box.append(img);
            }
            if (id) await faces[id].decode().catch(() => {});
            if (id !== shown) return; // yüklənənə qədər oxucu başqa yerə keçib
            for (const key in faces) faces[key].classList.toggle('on', key === id);
        };
    }
    const show = { left: slot('left'), right: slot('right') };

    // Ekranın ortasındakı abzas (abzaslar yuxarıdan aşağı sıralıdır)
    function currentBlock() {
        const line = innerHeight * 0.45;
        let low = 0, high = blocks.length - 1;
        while (low < high) {
            const mid = Math.ceil((low + high) / 2);
            if (blocks[mid].getBoundingClientRect().top <= line) low = mid;
            else high = mid - 1;
        }
        return blocks[low];
    }

    function update() {
        const { left, right } = cast.get(currentBlock());
        show.left(left);
        show.right(right);
    }

    let timer = null;
    function schedule() {
        timer ??= setTimeout(() => { timer = null; update(); }, 200);
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
})();
