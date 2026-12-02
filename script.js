(function () {
    'use strict';

    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* ---------- Link source tracking (?from=...) -> Clarity tag ---------- */
    try {
        const params = new URLSearchParams(location.search);
        let from = (params.get('from') || '').replace(/[^\w-]/g, '').slice(0, 40);
        if (from) sessionStorage.setItem('from', from);
        else from = sessionStorage.getItem('from') || '';
        if (from && typeof window.clarity === 'function') {
            window.clarity('set', 'from', from);
            window.clarity('event', 'from_' + from);
        }
    } catch (e) { }

    /* ---------- Year ---------- */
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    /* ---------- Theme toggle ---------- */
    const root = document.documentElement;
    const themeBtn = $('#themeToggle');
    const setThemeIcon = () => {
        const dark = root.getAttribute('data-theme') === 'dark';
        themeBtn.innerHTML = dark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    };
    if (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.setAttribute('data-theme', 'dark');
    }
    setThemeIcon();
    themeBtn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) { }
        setThemeIcon();
    });

    /* ---------- Mobile menu ---------- */
    const nav = $('#nav');
    const menuBtn = $('#menuToggle');
    const closeMenu = () => {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
    };
    menuBtn.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(open));
    });
    $$('.nav-link').forEach(l => l.addEventListener('click', closeMenu));
    document.addEventListener('click', e => {
        if (!nav.contains(e.target)) closeMenu();
    });

    /* ---------- Scroll: navbar state + progress bar ---------- */
    const progress = $('.scroll-progress');
    const onScroll = () => {
        const y = window.scrollY;
        nav.classList.toggle('scrolled', y > 40);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Scrollspy ---------- */
    const links = $$('.nav-link');
    const spy = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + id));
            }
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(s => spy.observe(s));

    /* ---------- Reveal on scroll (with sibling stagger) ---------- */
    const reveals = $$('.reveal');
    reveals.forEach(el => {
        const siblings = Array.from(el.parentElement.children).filter(c => c.classList.contains('reveal'));
        const i = siblings.indexOf(el);
        el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
    });
    if ('IntersectionObserver' in window && !reduceMotion) {
        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(el => io.observe(el));
    } else {
        reveals.forEach(el => el.classList.add('in'));
    }

    /* ---------- Skill meters + counters ---------- */
    const meters = $('#meters');
    if (meters) {
        const animateMeters = () => {
            $$('.meter-fill', meters).forEach(f => { f.style.width = f.dataset.width + '%'; });
            $$('.meter-val', meters).forEach(v => {
                const target = +v.dataset.value;
                if (reduceMotion) { v.textContent = target + '%'; return; }
                const start = performance.now();
                const dur = 1600;
                const tick = now => {
                    const p = Math.min((now - start) / dur, 1);
                    const eased = 1 - Math.pow(1 - p, 3);
                    v.textContent = Math.round(target * eased) + '%';
                    if (p < 1) requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            });
        };
        const mo = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting) {
                setTimeout(animateMeters, 300);
                mo.disconnect();
            }
        }, { threshold: 0.4 });
        mo.observe(meters);
    }

    /* ---------- Typing effect ---------- */
    const typed = $('#typed');
    const words = ['modern web apps', 'full stack solutions', 'beautiful interfaces', 'cloud-ready platforms'];
    if (typed && !reduceMotion) {
        let w = 0, c = words[0].length, deleting = true;
        const loop = () => {
            const word = words[w];
            c += deleting ? -1 : 1;
            typed.textContent = word.slice(0, c);
            let delay = deleting ? 40 : 85;
            if (!deleting && c === word.length) { deleting = true; delay = 2000; }
            else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
            setTimeout(loop, delay);
        };
        setTimeout(loop, 2400);
    }

    /* ---------- Cursor glow + service spotlight + card tilt (desktop) ---------- */
    if (finePointer && !reduceMotion) {
        const glow = $('.cursor-glow');
        let gx = 0, gy = 0, tx = 0, ty = 0, raf = null;
        const follow = () => {
            gx += (tx - gx) * 0.15;
            gy += (ty - gy) * 0.15;
            glow.style.transform = `translate(${gx - 210}px, ${gy - 210}px)`;
            raf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(follow) : null;
        };
        window.addEventListener('mousemove', e => {
            tx = e.clientX; ty = e.clientY;
            document.body.classList.add('has-cursor');
            if (!raf) raf = requestAnimationFrame(follow);
        }, { passive: true });
        document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));

        $$('.service-card').forEach(card => {
            card.addEventListener('mousemove', e => {
                const r = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${e.clientX - r.left}px`);
                card.style.setProperty('--my', `${e.clientY - r.top}px`);
            });
        });

        $$('.project-card').forEach(card => {
            card.addEventListener('mousemove', e => {
                const r = card.getBoundingClientRect();
                const px = (e.clientX - r.left) / r.width - 0.5;
                const py = (e.clientY - r.top) / r.height - 0.5;
                card.style.transform = `perspective(1000px) rotateX(${-py * 5}deg) rotateY(${px * 5}deg) translateY(-6px)`;
            });
            card.addEventListener('mouseleave', () => { card.style.transform = ''; });
        });
    }

    /* ---------- Portfolio filters ---------- */
    const filterBtns = $$('.filter-btn');
    const indicator = $('.filter-indicator');
    const cards = $$('.project-card');
    const moveIndicator = btn => {
        indicator.style.width = btn.offsetWidth + 'px';
        indicator.style.transform = `translateX(${btn.offsetLeft}px)`;
    };
    const activeBtn = () => $('.filter-btn.active');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            moveIndicator(btn);
            const f = btn.dataset.filter;
            cards.forEach(card => {
                const show = f === 'all' || card.dataset.category.split(' ').includes(f);
                card.classList.remove('is-entering');
                card.classList.toggle('is-hidden', !show);
                if (show) {
                    card.classList.add('in');
                    void card.offsetWidth; // restart animation
                    card.classList.add('is-entering');
                }
            });
        });
    });
    window.addEventListener('load', () => moveIndicator(activeBtn()));
    window.addEventListener('resize', () => moveIndicator(activeBtn()));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator(activeBtn()));

    /* ---------- Screenshot fallback ---------- */
    $$('img.shot').forEach(img => {
        img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
    });

    /* ---------- Copy email ---------- */
    const copyBtn = $('#copyEmail');
    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            const label = $('span', copyBtn);
            try {
                await navigator.clipboard.writeText(copyBtn.dataset.email);
                label.textContent = 'Copied!';
                if (typeof window.clarity === 'function') window.clarity('event', 'copied_email');
            } catch (e) {
                label.textContent = copyBtn.dataset.email;
            }
            setTimeout(() => { label.textContent = 'Copy email'; }, 2000);
        });
    }

    /* ---------- Project modal ---------- */
    const shot = url => `https://s0.wp.com/mshots/v1/${encodeURIComponent(url)}?w=1200&h=800`;
    const projects = {
        'pointili': {
            title: 'Pointili',
            category: 'HR Management · Tanemirt Tech',
            date: 'Ongoing',
            status: ['dev', 'In development'],
            url: 'https://pointili.com/',
            desc: 'Pointili simplifies HR management by automating processes. It centralizes HR operations so companies save time and can focus on developing their teams. Originally developed by IndiaNIC International, the codebase was brought in-house when Tanemirt Tech ended its collaboration with IndiaNIC, and I now develop and ship all of its updates across the whole product.',
            points: [
                'Client panel: new features and updates',
                'Admin panel: new features and updates',
                'Backend: APIs, business logic and ongoing improvements',
                'Mobile app: redesigning and updating the UI'
            ],
            tags: ['Client Panel', 'Admin Panel', 'Backend', 'Mobile UI']
        },
        'samdo': {
            title: 'Samdo Auto Parts',
            category: 'E-Commerce · Spare Parts',
            date: '2025',
            status: ['live', 'Live'],
            url: 'https://samdo.ae/',
            desc: 'Online marketplace for high-quality car parts in the UAE and the Middle East. Built with multi-language support and optimized for fast delivery.',
            points: ['Multi-language interface (i18n)', 'Product catalogue for car spare parts', 'Responsive, mobile-friendly UI'],
            tags: ['React.js', 'MUI', 'i18n']
        },
        'ehare-tech': {
            title: 'Ehare-Tech Platform',
            category: 'Accounting Platform',
            date: '2024',
            status: ['live', 'Live'],
            url: 'https://www.ehare-tech.com/',
            desc: 'A comprehensive platform that simplifies accounting, bringing together CRM, e-invoicing, e-documents and an analytics dashboard.',
            points: ['CRM module', 'E-invoicing & e-documents', 'Analytics dashboard'],
            tags: ['React.js', 'MUI', 'PHP', 'Bootstrap']
        },
        'virta-calls': {
            title: 'Virta Calls',
            category: 'Communication Platform',
            date: '2023',
            status: ['live', 'Live'],
            url: 'https://www.virta-calls.com/',
            desc: 'Real-time customer communication tool supporting video calling and instant messaging, designed for smooth, modern engagement.',
            points: ['Video calling', 'Instant messaging', 'Modern, responsive interface'],
            tags: ['HTML', 'CSS', 'PHP', 'JS', 'Bootstrap']
        }
    };

    const modal = $('#modal');
    let lastFocus = null;
    const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

    const openModal = id => {
        const p = projects[id];
        if (!p) return;
        if (typeof window.clarity === 'function') window.clarity('event', 'project_details_' + id);
        lastFocus = document.activeElement;
        const img = $('#modalImg');
        img.style.visibility = '';
        img.src = shot(p.url);
        img.alt = p.title;
        $('#modalTitle').textContent = p.title;
        $('#modalCat').textContent = p.category;
        $('#modalDesc').textContent = p.desc;
        $('#modalMeta').innerHTML = `<span>${esc(p.date)}</span><span class="status"><span class="dot ${p.status[0]}"></span> ${esc(p.status[1])}</span>`;
        $('#modalPoints').innerHTML = p.points.map(t => `<li><i class="fas fa-check"></i> ${esc(t)}</li>`).join('');
        $('#modalTags').innerHTML = p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('');
        $('#modalLink').href = p.url;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        $('.modal-close', modal).focus();
    };
    const closeModal = () => {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');
        if (lastFocus) lastFocus.focus();
    };

    $$('[data-modal]').forEach(b => b.addEventListener('click', () => openModal(b.dataset.modal)));
    $$('[data-close]', modal).forEach(b => b.addEventListener('click', closeModal));
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });
})();
