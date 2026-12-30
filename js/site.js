/* ==========================================================================
   Sachin Venkatesh — Fast Interactive Portfolio Controller (Vanilla ES6)
   Performance-first: viewport-gated video decoding, zero-GC 30fps ambient
   geodesic field, rAF-throttled spotlight glow, independent compare sliders,
   dead-center morphing role rotator, interactive TRON pipeline, lightbox.
   ========================================================================== */

(function () {
    'use strict';

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ----------------------------------------------------------------------
       1. Dark / Light Theme Toggle (Dark Default, localStorage persisted)
       ---------------------------------------------------------------------- */
    (function initTheme() {
        var root = document.documentElement;
        var btn = document.getElementById('theme-toggle');
        if (!btn) return;

        function syncLabel() {
            var isLight = root.getAttribute('data-theme') === 'light';
            btn.setAttribute('aria-pressed', String(isLight));
            btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
            btn.setAttribute('title', isLight ? 'Switch to dark mode' : 'Switch to light mode');
        }

        btn.addEventListener('click', function () {
            var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            root.setAttribute('data-theme', next);
            try { localStorage.setItem('sv-theme', next); } catch (e) {}
            syncLabel();
        });

        syncLabel();
    })();

    /* ----------------------------------------------------------------------
       2. Zero-GC 30fps Ambient Curved-Spacetime Geodesic Field
       Draws smooth Kerr-inspired orbital arcs with gentle cursor lensing
       below the hero; zero per-frame object allocations.
       ---------------------------------------------------------------------- */
    (function initSpacetimeField() {
        var canvas = document.getElementById('spacetime-field');
        if (!canvas || reducedMotion) return;
        var ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;

        var w = 0, h = 0;
        var COUNT = window.innerWidth < 768 ? 16 : 26;
        var particles = [];
        var pointer = { x: -9999, y: -9999, active: false };

        function resize() {
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w;
            canvas.height = h;
        }

        function seed() {
            particles = [];
            var minR = Math.min(w, h) * 0.16;
            var maxR = Math.hypot(w, h) * 0.56;
            for (var i = 0; i < COUNT; i++) {
                var r = minR + (i / COUNT) * (maxR - minR) + Math.random() * 24;
                particles.push({
                    r: r,
                    angle: Math.random() * Math.PI * 2,
                    speed: 0.00055 + 0.0011 * (minR / Math.max(r, 90)),
                    arcLen: 0.12 + Math.random() * 0.14,
                    width: 1.0 + Math.random() * 1.1,
                    warm: i % 3 !== 0
                });
            }
        }

        window.addEventListener('resize', function () { resize(); seed(); }, { passive: true });
        window.addEventListener('pointermove', function (e) {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.active = true;
        }, { passive: true });
        window.addEventListener('pointerleave', function () { pointer.active = false; }, { passive: true });

        resize();
        seed();

        var lastTs = 0;
        var rafId = null;

        function frame(ts) {
            if (document.hidden) {
                rafId = null;
                return;
            }
            rafId = requestAnimationFrame(frame);

            // Cap smoothly at ~30fps to leave main thread & GPU headroom for scrolling
            if (ts - lastTs < 33) return;
            lastTs = ts;

            var scrollY = window.scrollY || 0;
            if (scrollY < h * 0.55) {
                ctx.clearRect(0, 0, w, h);
                return;
            }

            ctx.clearRect(0, 0, w, h);

            var isLight = document.documentElement.getAttribute('data-theme') === 'light';
            var cx = w * 0.5;
            var cy = h * 0.48;
            var rxScale = 1.32;
            var ryScale = 0.68;

            // 3 subtle Kerr coordinate ellipses
            ctx.lineWidth = 1;
            ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.032)' : 'rgba(255, 255, 255, 0.026)';
            var baseR = Math.min(w, h) * 0.21;
            for (var ring = 1; ring <= 3; ring++) {
                ctx.beginPath();
                ctx.ellipse(cx, cy, baseR * ring * rxScale, baseR * ring * ryScale, -0.14, 0, Math.PI * 2);
                ctx.stroke();
            }

            var warmCol = isLight ? 'rgba(194, 106, 0, 0.14)' : 'rgba(245, 158, 11, 0.17)';
            var coolCol = isLight ? 'rgba(2, 132, 199, 0.13)' : 'rgba(56, 189, 248, 0.15)';

            for (var i = 0; i < particles.length; i++) {
                var p = particles[i];
                p.angle += p.speed;

                var a0 = p.angle - p.arcLen;
                var a1 = p.angle - p.arcLen * 0.5;
                var a2 = p.angle;

                var x0 = cx + Math.cos(a0) * p.r * rxScale;
                var y0 = cy + Math.sin(a0) * p.r * ryScale;
                var x1 = cx + Math.cos(a1) * p.r * rxScale;
                var y1 = cy + Math.sin(a1) * p.r * ryScale;
                var x2 = cx + Math.cos(a2) * p.r * rxScale;
                var y2 = cy + Math.sin(a2) * p.r * ryScale;

                if (pointer.active) {
                    var dx = x2 - pointer.x;
                    var dy = y2 - pointer.y;
                    var d2 = dx * dx + dy * dy;
                    if (d2 > 25 && d2 < 44000) {
                        var dist = Math.sqrt(d2);
                        var bend = (1 - dist / 210) * 16;
                        var ox = (dx / dist) * bend * 0.6 - (dy / dist) * bend * 0.5;
                        var oy = (dy / dist) * bend * 0.6 + (dx / dist) * bend * 0.5;
                        x1 += ox * 0.5;
                        y1 += oy * 0.5;
                        x2 += ox;
                        y2 += oy;
                    }
                }

                ctx.beginPath();
                ctx.moveTo(x0, y0);
                ctx.quadraticCurveTo(x1, y1, x2, y2);
                ctx.strokeStyle = p.warm ? warmCol : coolCol;
                ctx.lineWidth = p.width;
                ctx.stroke();
            }
        }

        document.addEventListener('visibilitychange', function () {
            if (!document.hidden && !rafId) rafId = requestAnimationFrame(frame);
        });

        rafId = requestAnimationFrame(frame);
    })();

    /* ----------------------------------------------------------------------
       3. Scroll Progress Hairline, Sticky Nav & Mobile Drawer
       ---------------------------------------------------------------------- */
    (function initNavAndScroll() {
        var nav = document.getElementById('site-nav');
        var bar = document.getElementById('scroll-progress');
        var burger = document.getElementById('nav-burger');
        var drawer = document.getElementById('mob-drawer');
        var navLinks = document.querySelectorAll('.nav-links a, .mob-drawer-panel a');
        var sectionIds = ['home', 'about-me', 'research', 'experience', 'publications', 'talks', 'services', 'contact'];
        var sections = sectionIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);

        function setDrawer(open) {
            if (!drawer || !burger) return;
            drawer.classList.toggle('open', open);
            drawer.setAttribute('aria-hidden', String(!open));
            burger.setAttribute('aria-expanded', String(open));
        }

        if (burger && drawer) {
            burger.addEventListener('click', function () {
                setDrawer(!drawer.classList.contains('open'));
            });
            drawer.addEventListener('click', function (e) {
                if (e.target === drawer || e.target.closest('a')) setDrawer(false);
            });
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && drawer.classList.contains('open')) setDrawer(false);
            });
        }

        var ticking = false;
        function update() {
            ticking = false;
            var y = window.scrollY || window.pageYOffset || 0;
            var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

            if (bar) {
                bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / docH)).toFixed(4) + ')';
            }
            if (nav) {
                nav.classList.toggle('scrolled', y > 80);
            }

            var current = 'home';
            for (var i = 0; i < sections.length; i++) {
                if (sections[i].getBoundingClientRect().top <= 160) {
                    current = sections[i].id;
                }
            }
            navLinks.forEach(function (a) {
                var href = a.getAttribute('href');
                var isMatch = (href === '#' + current) || (current === 'home' && href === '#home');
                a.classList.toggle('active', isMatch);
            });
        }

        function onScroll() {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(update);
            }
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        update();
    })();

    /* ----------------------------------------------------------------------
       4. Hero Frame-Locked H-AMR vs. TRON Wipe (Auto-Pauses Off-Screen!)
       ---------------------------------------------------------------------- */
    (function initHeroWipe() {
        var hero = document.getElementById('home');
        var wrap = document.getElementById('hero-wipe');
        var vid = document.getElementById('hero-wipe-video');
        var canvas = document.getElementById('hero-wipe-canvas');
        var range = wrap && wrap.querySelector('input[type="range"]');
        var grip = document.getElementById('hero-wipe-grip');
        if (!wrap || !vid || !canvas || !range) return;

        var ctx = canvas.getContext('2d', { alpha: false });
        var pos = 0.5;
        var inView = true;
        var loopActive = false;
        var poster = new Image();
        poster.src = 'images/hero_poster_wipe.jpg';

        function getLayout(sw, sh) {
            if (sw > sh * 1.3) {
                var pw = sw / 2;
                return { pw: pw, ph: sh, gtX: 0, gtY: 0, predX: pw, predY: 0 };
            }
            var ph = sh / 2;
            return { pw: sw, ph: ph, gtX: 0, gtY: 0, predX: 0, predY: ph };
        }

        function syncCanvas() {
            // Cap canvas size cleanly to native panel ceiling (<=1.5x DPR) to keep GPU fast & crisp
            var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            var cw = Math.max(1, Math.round(wrap.clientWidth * dpr));
            var ch = Math.max(1, Math.round(wrap.clientHeight * dpr));
            if (canvas.width !== cw || canvas.height !== ch) {
                canvas.width = cw;
                canvas.height = ch;
            }
        }

        function drawSource(src, sw, sh) {
            var layout = getLayout(sw, sh);
            syncCanvas();

            var cw = canvas.width;
            var ch = canvas.height;
            var srcAspect = layout.pw / layout.ph;
            var dstAspect = cw / ch;
            var cropW, cropH;

            if (dstAspect > srcAspect) {
                cropW = layout.pw;
                cropH = layout.pw / dstAspect;
            } else {
                cropH = layout.ph;
                cropW = layout.ph * dstAspect;
            }

            var cropX = (layout.pw - cropW) / 2;
            var cropY = (layout.ph - cropH) / 2;
            var sxSplit = pos * cropW;
            var dxSplit = Math.round(pos * cw);

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'medium';

            if (dxSplit > 0 && sxSplit > 0) {
                ctx.drawImage(
                    src,
                    layout.gtX + cropX, layout.gtY + cropY, sxSplit, cropH,
                    0, 0, dxSplit, ch
                );
            }
            if (cw - dxSplit > 0 && cropW - sxSplit > 0) {
                ctx.drawImage(
                    src,
                    layout.predX + cropX + sxSplit, layout.predY + cropY, cropW - sxSplit, cropH,
                    dxSplit, 0, cw - dxSplit, ch
                );
            }
        }

        var lastVidTime = -1;
        function render(force) {
            if (!reducedMotion && vid.readyState >= 2 && vid.videoWidth > 0) {
                if (!force && vid.currentTime === lastVidTime) return;
                lastVidTime = vid.currentTime;
                drawSource(vid, vid.videoWidth, vid.videoHeight);
            } else if (poster.complete && poster.naturalWidth > 0) {
                drawSource(poster, poster.naturalWidth, poster.naturalHeight);
            }
        }

        function updatePos() {
            var val = Number(range.value);
            pos = val / 100;
            wrap.style.setProperty('--pos', val + '%');
            wrap.classList.add('interacted');
            if (grip) {
                grip.textContent = '◂ ' + val + '% ▸';
            }
            render(true);
        }

        range.addEventListener('input', updatePos);
        range.addEventListener('pointerdown', function () { wrap.classList.add('interacted'); });
        poster.addEventListener('load', function () { render(true); });
        vid.addEventListener('loadeddata', function () { render(true); });
        window.addEventListener('resize', function () { if (inView) render(true); }, { passive: true });

        if (reducedMotion) {
            vid.pause();
            render(true);
            return;
        }

        function scheduleNext() {
            if (!inView || document.hidden) {
                loopActive = false;
                return;
            }
            loopActive = true;
            if (vid.requestVideoFrameCallback) {
                vid.requestVideoFrameCallback(tick);
            } else {
                requestAnimationFrame(tick);
            }
        }

        function tick() {
            if (!inView || document.hidden) {
                loopActive = false;
                return;
            }
            render(false);
            scheduleNext();
        }

        function startHero() {
            vid.play().catch(function () {});
            if (!loopActive) scheduleNext();
        }

        function stopHero() {
            vid.pause();
            loopActive = false;
        }

        if (hero && 'IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                inView = entries[0].isIntersecting;
                if (inView) startHero();
                else stopHero();
            }, { threshold: 0.02 }).observe(hero);
        }

        document.addEventListener('visibilitychange', function () {
            if (document.hidden) stopHero();
            else if (inView) startHero();
        });

        startHero();
    })();

    /* ----------------------------------------------------------------------
       5. Viewport-Gated Cinema Rollout Video (Only decodes 3000x2800 when visible)
       ---------------------------------------------------------------------- */
    (function initCinemaVideo() {
        var vid = document.getElementById('rollout-video');
        if (!vid || reducedMotion) return;

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                if (entries[0].isIntersecting) {
                    if (vid.preload === 'none') vid.preload = 'auto';
                    vid.play().catch(function () {});
                } else {
                    vid.pause();
                }
            }, { rootMargin: '120px 0px', threshold: 0.05 }).observe(vid);
        }
    })();

    /* ----------------------------------------------------------------------
       6. Dead-Center Dynamic Role Rotator
       ---------------------------------------------------------------------- */
    (function initRotator() {
        var box = document.getElementById('hero-rotator');
        if (!box) return;
        var items = Array.prototype.slice.call(box.querySelectorAll('.rotator-item'));
        if (!items.length) return;

        var idx = 0;

        function measureActive() {
            var el = items[idx];
            if (!el) return;
            var w = Math.ceil(el.getBoundingClientRect().width);
            if (w > 0) box.style.width = w + 'px';
        }

        measureActive();
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(measureActive);
        }
        window.addEventListener('resize', measureActive, { passive: true });

        if (items.length < 2) return;
        var interval = reducedMotion ? 4200 : 2800;

        setInterval(function () {
            if (document.hidden) return;
            var prev = items[idx];
            idx = (idx + 1) % items.length;
            var next = items[idx];

            prev.classList.remove('is-active');
            prev.classList.add('is-exit');
            next.classList.remove('is-exit');
            void next.offsetWidth;
            next.classList.add('is-active');
            measureActive();

            setTimeout(function () {
                prev.classList.remove('is-exit');
            }, 460);
        }, interval);
    })();

    /* ----------------------------------------------------------------------
       7. Interactive TRON 4-Stage Operator Pipeline
       ---------------------------------------------------------------------- */
    (function initPipeline() {
        var nodes = Array.prototype.slice.call(document.querySelectorAll('.pipe-node'));
        var detailEl = document.getElementById('pipe-detail-text');
        var tagEl = document.getElementById('pipe-detail-tag');
        if (!nodes.length || !detailEl) return;

        function activate(node) {
            nodes.forEach(function (n) {
                var active = n === node;
                n.classList.toggle('is-active', active);
                n.setAttribute('aria-pressed', String(active));
            });
            detailEl.innerHTML = node.getAttribute('data-detail') || '';
            if (tagEl) tagEl.textContent = node.getAttribute('data-tag') || '';
        }

        nodes.forEach(function (node) {
            node.addEventListener('click', function () { activate(node); });
            node.addEventListener('mouseenter', function () { activate(node); });
        });
    })();

    /* ----------------------------------------------------------------------
       8. 3-Channel Physical Variable Compare Sliders (Strictly Independent)
       ---------------------------------------------------------------------- */
    (function initCompareSliders() {
        document.querySelectorAll('[data-compare]').forEach(function (el) {
            var range = el.querySelector('input[type="range"]');
            var topImg = el.querySelector('.cmp-top img');
            var baseImg = el.querySelector(':scope > picture img');
            if (!range || !topImg) return;

            function fit() {
                topImg.style.width = el.clientWidth + 'px';
            }

            function set() {
                el.style.setProperty('--pos', range.value + '%');
            }

            range.addEventListener('input', set);
            window.addEventListener('resize', fit, { passive: true });
            if (window.ResizeObserver) new ResizeObserver(fit).observe(el);
            if (baseImg && !baseImg.complete) baseImg.addEventListener('load', fit);
            fit();
            set();
        });
    })();

    /* ----------------------------------------------------------------------
       9. Research Figure Lightbox Modal
       ---------------------------------------------------------------------- */
    (function initLightbox() {
        var modal = document.getElementById('figure-lightbox');
        var trigger = document.getElementById('multi-forecast-trigger');
        var closeBtn = document.getElementById('lightbox-close');
        var modalImg = modal && modal.querySelector('img');
        if (!modal || !trigger || !modalImg) return;

        function openModal() {
            var src = trigger.getAttribute('data-full-src');
            if (src && modalImg.getAttribute('src') !== src) {
                modalImg.setAttribute('src', src);
            }
            modal.classList.add('open');
            modal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        }

        function closeModal() {
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }

        trigger.addEventListener('click', openModal);
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeModal();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
        });
    })();

    /* ----------------------------------------------------------------------
       10. Filter Bars (Experience & Conferences Ledger)
       ---------------------------------------------------------------------- */
    (function initFilters() {
        document.querySelectorAll('[data-filter-group]').forEach(function (group) {
            var targetSel = group.getAttribute('data-filter-group');
            var buttons = Array.prototype.slice.call(group.querySelectorAll('[data-filter]'));
            var items = Array.prototype.slice.call(document.querySelectorAll(targetSel));

            buttons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var val = btn.getAttribute('data-filter');
                    buttons.forEach(function (b) {
                        var active = b === btn;
                        b.classList.toggle('active', active);
                        b.setAttribute('aria-pressed', String(active));
                    });
                    items.forEach(function (item) {
                        var cats = (item.getAttribute('data-cat') || '').split(/\s+/);
                        var show = (val === 'all') || cats.indexOf(val) !== -1;
                        item.classList.toggle('is-hidden', !show);
                    });
                });
            });
        });
    })();

    /* ----------------------------------------------------------------------
       11. rAF-Throttled Spotlight Glow on Cards (Fine Pointer Only)
       ---------------------------------------------------------------------- */
    (function initCardSpotlight() {
        if (reducedMotion) return;
        if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;

        document.querySelectorAll('.g-card').forEach(function (card) {
            var pending = false;
            var lx = 0, ly = 0;
            card.addEventListener('pointermove', function (e) {
                var rect = card.getBoundingClientRect();
                lx = e.clientX - rect.left;
                ly = e.clientY - rect.top;
                if (!pending) {
                    pending = true;
                    requestAnimationFrame(function () {
                        pending = false;
                        card.style.setProperty('--mx', lx + 'px');
                        card.style.setProperty('--my', ly + 'px');
                    });
                }
            }, { passive: true });
        });
    })();

    /* ----------------------------------------------------------------------
       12. Scroll-Triggered Reveal Animations
       ---------------------------------------------------------------------- */
    (function initReveal() {
        var els = document.querySelectorAll('.reveal');
        if (!els.length) return;
        if (reducedMotion || !('IntersectionObserver' in window)) {
            els.forEach(function (el) { el.classList.add('is-visible'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.06, rootMargin: '0px 0px -20px 0px' });

        els.forEach(function (el) { io.observe(el); });
    })();

    /* ----------------------------------------------------------------------
       13. 1-Click Copy Email Button
       ---------------------------------------------------------------------- */
    (function initCopyEmail() {
        var btn = document.getElementById('copy-email-btn');
        if (!btn) return;
        var label = btn.querySelector('.copy-label');
        var origText = label ? label.textContent : 'Copy email';
        var timer = null;

        function confirm() {
            if (label) label.textContent = 'Copied!';
            clearTimeout(timer);
            timer = setTimeout(function () {
                if (label) label.textContent = origText;
            }, 2200);
        }

        btn.addEventListener('click', function () {
            var email = btn.getAttribute('data-email');
            if (!email) return;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(email).then(confirm).catch(fallback);
            } else {
                fallback();
            }
            function fallback() {
                var ta = document.createElement('textarea');
                ta.value = email;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                try { document.execCommand('copy'); confirm(); } catch (e) {}
                document.body.removeChild(ta);
            }
        });
    })();
})();
