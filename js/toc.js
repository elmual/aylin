// ---- Mündəricat: fəslə keçid və istənilən fəsildən dinləmə ----
(function () {
    const dialog = document.getElementById('toc');
    const list   = document.getElementById('tocList');

    document.querySelectorAll('#storyContent .chapter').forEach(chapter => {
        const title = chapter.querySelector('.chapter-title').textContent;

        const link = document.createElement('a');
        link.href = '#' + chapter.id;
        link.textContent = title;
        link.addEventListener('click', () => dialog.close());

        const listen = document.createElement('button');
        listen.type = 'button';
        listen.className = 'toc-listen';
        listen.textContent = '🔊';
        listen.title = 'Bu fəsildən dinlə';
        listen.setAttribute('aria-label', title + ' — bu fəsildən dinlə');
        listen.addEventListener('click', () => {
            dialog.close();
            chapter.scrollIntoView();
            readStory(chapter.id);
        });

        const item = document.createElement('li');
        item.dataset.chapter = chapter.id;
        item.append(link, listen);
        list.append(item);
    });

    // Siyahı açılanda oxucunun olduğu fəsil seçilmiş görünür
    function currentChapter() {
        let current = null;
        document.querySelectorAll('#storyContent .chapter').forEach(chapter => {
            if (chapter.getBoundingClientRect().top < window.innerHeight / 3) current = chapter;
        });
        return current;
    }

    document.getElementById('tocBtn').addEventListener('click', () => {
        const current = currentChapter();
        list.querySelectorAll('li').forEach(item => {
            const active = current !== null && item.dataset.chapter === current.id;
            item.classList.toggle('current', active);
        });
        dialog.showModal();
        list.querySelector('.current')?.scrollIntoView({ block: 'center' });
    });

    document.getElementById('tocClose').addEventListener('click', () => dialog.close());
    // Siyahının kənarına klik edəndə bağlanır
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
})();
