/*
 * 站点公共逻辑
 * ---------------------------------------------------------------------------
 * 1. 加载页与页面擦入
 * 2. 主题切换
 * 3. 滚动动效
 * 4. 从 content/site-data.js 读取内容并渲染首页、列表页、文章页、图片页
 * 5. 文章目录、图片灯箱、时间轴渐隐
 *
 * 普通改内容不需要动这个文件，改 content/site-data.js 即可。
 */
(function () {
  /* ========================= 基础工具 ========================= */

  function safeGet(k) { try { return window.localStorage && window.localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { if (window.localStorage) window.localStorage.setItem(k, v); } catch (e) {} }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  /* YYYY.MM.DD → 可比较数字；与构建脚本保持一致，兼容未补零的手写日期 */
  function dateKey(d) {
    var m = String(d || '').match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})$/);
    return m ? Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]) : 0;
  }
  function data() { return window.EF_CONTENT || {}; }
  function posts() { return data().posts || []; }
  function gallery() { return data().gallery || []; }
  function timeline() { return data().timeline || []; }
  function ocCards() { return data().ocCards || []; }
  function ocDocs() { return data().ocDocs || []; }
  function siteInfo() { return data().site || {}; }
  function umamiConfig() { return (data().analytics || {}).umami || {}; }
  function analyticsOn() {
    var c = umamiConfig();
    return c.enabled === true && !!c.websiteId;
  }
  var pendingEvents = [];
  function trackEvent(name, extra) {
    if (!analyticsOn()) return;
    if (!window.umami || typeof window.umami.track !== 'function') {
      pendingEvents.push([name, extra || {}]);
      return;
    }
    window.umami.track(name, extra || {});
  }

  /* 曝光统计：元素 50% 进入视口才算一次，每个元素每次加载只记一次 */
  var impressionSeen = null;
  var impressionObserver = null;
  function observeImpression(el, event, attrs) {
    if (!impressionObserver || !impressionSeen || !el || impressionSeen.has(el)) return;
    el.__impressionEvent = event;
    el.__impressionAttrs = attrs || {};
    impressionSeen.add(el);
    el.setAttribute('data-impression-observed', '1');
    impressionObserver.observe(el);
  }

  function postHref(id) { return 'article.html?post=' + encodeURIComponent(id) + '#post-' + encodeURIComponent(id); }
  function dateHref(date) { return 'gallery.html?date=' + encodeURIComponent(date) + '#date-' + date; }
  function timelineAnchor(date) { return 'visual.html#tl-' + encodeURIComponent(date); }
  function targetTimelineDate() {
    var m = location.hash.match(/[#&]tl-([0-9.]+)/) || location.search.match(/[?&]tl=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }
  function shortDate(p) { return '// ' + p.category + '　' + p.date; }
  function fullDate(p) { return shortDate(p) + (p.readTime ? '　·　' + p.readTime : ''); }

  /* ========================= 内容渲染 ========================= */

  function renderHomePosts() {
    var root = document.getElementById('home-posts');
    if (!root) return;

    /* 最近记录只放文章；posts 已按 date 从新到旧排好，取最新三条 */
    root.innerHTML = posts().slice(0, 3).map(function (p, i) {
      var href = postHref(p.id);
      var plate = p.plateClass || '';
      var tags = (p.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
      return '<article class="post">' +
        '<a class="plate ' + esc(plate) + '" href="' + href + '" aria-label="阅读：' + esc(p.title) + '"><span>' + esc(p.plateLabel || ('PL.' + pad2(i + 1))) + '</span></a>' +
        '<div class="post-body">' +
          '<p class="micro">' + esc(shortDate(p)) + '</p>' +
          '<h3><a href="' + href + '">' + esc(p.title) + '</a></h3>' +
          '<p>' + esc(p.summary) + '</p>' +
          '<div class="post-foot"><span class="chips">' + tags + '</span><a href="' + href + '">READ →</a></div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderArticleIndex() {
    var root = document.getElementById('article-index');
    if (!root) return;
    root.innerHTML = posts().map(function (p, i) {
      /* 左侧与首页「最近记录」一致：plateClass 控制图案，plateLabel 或序号作角标 */
      /* id 作为从文章页返回时的定位锚点（id 含空格也能被 getElementById 精确匹配） */
      return '<a id="post-' + esc(p.id) + '" href="' + postHref(p.id) + '">' +
        '<span class="plate ' + esc(p.plateClass || '') + '"><span>' + esc(p.plateLabel || ('PL.' + pad2(i + 1))) + '</span></span>' +
        '<div>' +
          '<span class="micro">' + esc(shortDate(p)) + '</span>' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<p>' + esc(p.summary) + '</p>' +
        '</div>' +
        '<span class="idx-go">→</span>' +
      '</a>';
    }).join('');

    var count = document.getElementById('article-count');
    if (count) count.textContent = '// 长文 · 笔记　' + pad2(posts().length) + ' ENTRIES / UPDATED ' + (siteInfo().updated || '');
  }

  function renderHomeGallery() {
    var root = document.getElementById('home-gallery');
    if (!root) return;
    var byDate = {};
    gallery().forEach(function (item) { if (!byDate[item.date]) byDate[item.date] = item; });
    /* gallery() 已按日期从新到旧排好；自动取最近四个有图的日期，不再手动维护日期列表 */
    var dates = Object.keys(byDate)
      .sort(function (a, b) { return dateKey(b) - dateKey(a); })
      .slice(0, 4);
    root.innerHTML = dates.map(function (date) {
      var item = byDate[date];
      return '<a class="plate plate--photo" href="' + dateHref(date) + '" aria-label="查看作品：' + esc(item.title) + '">' +
        '<img src="' + esc(item.thumb || item.image) + '" data-fallback="' + esc(item.image) + '" alt="' + esc(item.alt || item.title) + '" loading="lazy" decoding="async">' +
        '<span>' + esc(item.plateLabel || item.title) + '</span></a>';
    }).join('');
  }

  function renderOcCards() {
    var root = document.getElementById('home-oc');
    if (!root) return;
    root.innerHTML = ocCards().map(function (card, i) {
      return '<a class="oc-card" href="oc.html" aria-label="进入设定：' + esc(card.title) + '">' +
        '<div class="oc-card__label">' +
          '<p class="micro">' + esc(card.no) + ' / ' + esc(card.cat) + '</p>' +
          '<h3>' + esc(card.title) + '</h3>' +
          '<p>' + esc(card.subtitle) + '</p>' +
        '</div>' +
        '<span class="oc-card__tri" aria-hidden="true"></span>' +
        '<span class="oc-card__aside">' + esc(card.text) + '</span>' +
      '</a>';
    }).join('');
  }

  function renderOcDoc() {
    var root = document.getElementById('oc-doc-layout');
    if (!root) return;
    var docs = ocDocs();
    if (!docs.length) {
      root.innerHTML = '<div class="oc-doc-empty">暂无 OC 正文。</div>';
      return;
    }

    /* 一个 md 分组 = 一个正文大块；# 是 h2 标题，## 是块内小节，### 是小标题 */
    var groups = [];
    var groupMap = {};
    docs.forEach(function (d) {
      if (!groupMap[d.groupNo]) {
        groupMap[d.groupNo] = { no: d.groupNo, title: d.groupTitle, label: d.groupLabel, items: [] };
        groups.push(groupMap[d.groupNo]);
      }
      groupMap[d.groupNo].items.push(d);
    });
    var firstNo = groups[0].no;

    var navHtml = '<aside class="oc-doc-nav">' +
      '<p class="eyebrow">READING ORDER</p><h2>阅读顺序</h2><ol>' +
      groups.map(function (g) {
        var open = g.no === firstNo;
        var items = g.items.map(function (d) {
          var subs = (d.nav || []).map(function (n) {
            return '<li class="lv3"><a href="#' + esc(n.id) + '" data-oc-group-link="' + esc(g.no) + '">' + esc(n.text) + '</a></li>';
          }).join('');
          return '<li class="lv2"><a href="#' + esc(d.id) + '" data-oc-group-link="' + esc(g.no) + '">' + esc(d.title) + '</a>' +
            (subs ? '<ol class="oc-nav-sub">' + subs + '</ol>' : '') + '</li>';
        }).join('');
        return '<li class="lv1' + (open ? ' is-open' : '') + '" data-oc-group="' + esc(g.no) + '">' +
          '<button class="oc-nav-toggle" type="button" data-oc-group-toggle="' + esc(g.no) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' + esc(g.label) + '</button>' +
          '<div class="oc-nav-group-list"><div class="oc-nav-group-list-inner"><ol>' + items + '</ol></div></div>' +
        '</li>';
      }).join('') + '</ol></aside>';

    var bodyHtml = groups.map(function (g, gi) {
      var open = gi === 0;
      var blocksHtml = g.items.map(function (d) {
        var rendered = renderMarkdown(d.markdown || '', 1);
        var seq = 0;
        rendered = rendered.replace(/id="md-sec-\d+"/g, function () {
          seq++;
          var n = (d.nav || [])[seq - 1];
          return n ? 'id="' + esc(n.id) + '"' : '';
        });
        return '<div class="oc-block" id="' + esc(d.id) + '">' +
          '<h3>' + esc(d.title) + '</h3>' + rendered + '</div>';
      }).join('');
      return '<section class="oc-section' + (open ? ' is-open' : '') + '" id="oc-group-' + esc(g.no) + '" data-oc-group="' + esc(g.no) + '">' +
        '<span class="oc-reg-strip" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
        '<button class="oc-section-toggle" type="button" data-oc-group-toggle="' + esc(g.no) + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="oc-group-' + esc(g.no) + '-body">' +
          '<h2><span class="oc-title-main"><span>' + esc(g.title) + '</span>' +
            '<span class="oc-arrow-mark" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M6 6 L18 18 M18 18 L18 10 M18 18 L10 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"/></svg></span>' +
          '</span></h2>' +
        '</button>' +
        '<div class="oc-section-body" id="oc-group-' + esc(g.no) + '-body"><div class="oc-section-body-inner">' + blocksHtml + '</div></div>' +
      '</section>';
    }).join('');

    root.innerHTML = navHtml + '<div class="oc-doc">' + bodyHtml + '</div>';

    function setOpen(no, open) {
      var nav = root.querySelector('.lv1[data-oc-group="' + no + '"]');
      var sec = root.querySelector('.oc-section[data-oc-group="' + no + '"]');
      if (nav) {
        nav.classList.toggle('is-open', open);
        var navBtn = nav.querySelector('.oc-nav-toggle');
        if (navBtn) navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      if (sec) {
        sec.classList.toggle('is-open', open);
        var bodyBtn = sec.querySelector('.oc-section-toggle');
        if (bodyBtn) bodyBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
    }
    function openOnly(no) {
      groups.forEach(function (g) { setOpen(g.no, g.no === no); });
    }
    function toggleGroup(no) {
      var sec = root.querySelector('.oc-section[data-oc-group="' + no + '"]');
      openOnly(sec && sec.classList.contains('is-open') ? '' : no);
    }
    root.addEventListener('click', function (e) {
      function closest(attr) {
        var node = e.target;
        while (node && node !== root) {
          if (node.getAttribute && node.getAttribute(attr)) return node;
          node = node.parentNode;
        }
        return null;
      }
      var toggle = closest('data-oc-group-toggle');
      if (toggle) { toggleGroup(toggle.getAttribute('data-oc-group-toggle')); return; }
      var link = closest('data-oc-group-link');
      if (link) { openOnly(link.getAttribute('data-oc-group-link')); return; }
    });
  }

  function renderStats() {
    var map = {};
    posts().forEach(function (p) { (p.tags || []).forEach(function (t) { map[t] = true; }); });
    gallery().forEach(function (item) { (item.tags || []).forEach(function (t) { map[t] = true; }); });
    var values = {
      'stat-posts': pad2(posts().length),
      'stat-gallery': pad2(gallery().length),
      'stat-tags': pad2(Object.keys(map).length),
      'stat-host': siteInfo().host || 'GH PAGES',
      'home-updated': '// 档案　' + (siteInfo().updated || ''),
      'home-entry-count': '// SEC.02 / UPDATED ' + (siteInfo().updated || '')
    };
    Object.keys(values).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = values[id];
    });
  }

  function renderTimeline() {
    var root = document.getElementById('timeline');
    if (!root) return;
    var byNo = {};
    gallery().forEach(function (item) { byNo[item.no] = item; });
    var groups = timeline();
    var targetDate = targetTimelineDate();
    var targetIndex = targetDate ? groups.map(function (g) { return g.date; }).indexOf(targetDate) : -1;
    var shown = 0;
    var batch = 2;
    var sentinel = document.createElement('div');
    sentinel.className = 'tl-sentinel';
    var observer = null;

    function groupHtml(group) {
      var n = group.items.length;
      var cards = group.items.map(function (no) {
        var item = byNo[no];
        if (!item) return '';
        return '<figure class="polaroid" data-no="' + esc(item.no) + '" data-date="' + esc(group.date) + '" data-title="' + esc(item.title) + '"><a href="' + dateHref(group.date) + '" data-track="gallery_entry" data-date="' + esc(group.date) + '">' +
          '<span class="thumb"><img src="' + esc(item.thumb || item.image) + '" data-fallback="' + esc(item.image) + '" alt="' + esc(item.alt || item.title) + '" loading="lazy" decoding="async" width="480" height="480"></span>' +
          '<figcaption>' + esc(item.title) + ' · ' + esc(item.kind) + '<br>' + esc(item.no) + '</figcaption>' +
        '</a></figure>';
      }).join('');
      var dp = String(group.date).split('.');
      var year = dp.shift() || '';
      var monthDay = dp.length ? '.' + dp.join('.') : '';
      return '<div class="tl-group">' +
        '<div class="tl-date" id="tl-' + esc(group.date) + '"><span class="tl-date-main"><span class="tl-date-y">' + esc(year) + '</span><span class="tl-date-md">' + esc(monthDay) + '</span></span><small>' + esc(group.weekday || '') + ' / ' + n + (n === 1 ? ' PLATE' : ' PLATES') + '</small></div>' +
        '<div class="tl-items">' + cards + '</div>' +
      '</div>';
    }
    function appendNext() {
      if (shown >= groups.length) return;
      var html = groups.slice(shown, shown + batch).map(groupHtml).join('');
      if (shown === 0) root.insertBefore(sentinel, root.firstChild);
      sentinel.insertAdjacentHTML('beforebegin', html);
      shown += batch;
      Array.prototype.forEach.call(root.querySelectorAll('.polaroid:not([data-impression-bound])'), function (el) {
        el.setAttribute('data-impression-bound', '1');
        observeImpression(el, 'image_view', {
          no: el.getAttribute('data-no') || '',
          date: el.getAttribute('data-date') || '',
          title: el.getAttribute('data-title') || '',
          source: 'timeline'
        });
      });
      if (shown >= groups.length) {
        if (observer) observer.disconnect();
        if (sentinel.parentNode) sentinel.parentNode.removeChild(sentinel);
      }
    }
    /* 从图片页返回时，先把目标日期之前的分组渲染出来，避免锚点还不存在 */
    if (targetIndex >= 0) {
      while (shown <= targetIndex && shown < groups.length) appendNext();
    } else {
      appendNext();
    }
    if (shown < groups.length && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) appendNext();
      }, { rootMargin: '900px 0px' });
      observer.observe(sentinel);
    } else {
      while (shown < groups.length) appendNext();
    }

    var count = document.getElementById('visual-count');
    if (count) count.textContent = '// 绘画 · 摄影　' + pad2(gallery().length) + ' PLATES / ' + pad2(timeline().length) + ' DATES';
  }

  function renderFeed() {
    var root = document.getElementById('feed');
    if (!root) return;
    root.innerHTML = gallery().map(function (item) {
      var tags = (item.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
      return '<article class="feed-card" data-date="' + esc(item.date) + '" data-no="' + esc(item.no) + '" data-title="' + esc(item.title) + '">' +
        '<div class="zoomable feed-media" data-caption="' + esc(item.caption || (item.no + ' / ' + item.title + ' · ' + item.date)) + '" data-full="' + esc(item.image) + '" data-no="' + esc(item.no) + '" data-date="' + esc(item.date) + '" role="button" tabindex="0" aria-label="放大查看：' + esc(item.title) + '" style="background:var(--sunken)">' +
          '<img src="' + esc(item.image) + '" alt="' + esc(item.alt || item.title) + '" loading="lazy" decoding="async">' +
          '<span class="zoom-tag">ZOOM +</span>' +
        '</div>' +
        '<div class="feed-info">' +
          '<p class="micro">// ' + esc(item.kind) + '　' + esc(item.date) + '</p>' +
          '<h3>' + esc(item.title) + '</h3>' +
          '<p>' + esc(item.description) + '</p>' +
          '<div class="feed-tags">' + tags + '</div>' +
          '<div class="feed-stats"><span>' + esc(item.no) + '</span><span>' + esc(item.date) + '</span></div>' +
        '</div>' +
      '</article>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('.feed-card'), function (el) {
      el.setAttribute('data-impression-bound', '1');
      observeImpression(el, 'image_view', {
        no: el.getAttribute('data-no') || '',
        date: el.getAttribute('data-date') || '',
        title: el.getAttribute('data-title') || '',
        source: 'gallery'
      });
    });
  }

  function renderAll() {
    renderHomePosts();
    renderHomeGallery();
    renderOcCards();
    renderOcDoc();
    renderStats();
    renderArticleIndex();
    renderTimeline();
    renderFeed();
  }

  /* ========================= 加载与页面入场 ========================= */

  var splash = document.getElementById('splash');
  var pctEl = document.getElementById('pct');
  var page = document.getElementById('page');
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var timers = [];
  var raf = 0;
  var running = false;

  function reduced() { return !!mq.matches; }
  function later(fn, ms) { timers.push(window.setTimeout(fn, ms)); }
  function clear() {
    for (var i = 0; i < timers.length; i++) window.clearTimeout(timers[i]);
    timers = [];
    if (window.cancelAnimationFrame) window.cancelAnimationFrame(raf);
    running = false;
  }

  var progressValue = 0;
  function setProgress(v) {
    if (v <= progressValue) return;
    progressValue = v;
    if (splash) splash.style.setProperty('--ef-splash-progress', String(Math.round(v)));
    if (pctEl) pctEl.textContent = String(Math.round(v));
  }

  function finish() {
    page.classList.add('is-entered');
    if (splash) splash.style.display = 'none';
    page.addEventListener('animationend', function (e) {
      if (e.animationName === 'page-enter') {
        page.style.animation = 'none';
        page.style.clipPath = 'none';
        page.style.opacity = '1';
      }
    }, { once: true });
  }

  function replayClass(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  var observersStarted = false;
  var lastScrollY = 0;
  var scrollingDown = true;
  var isHome = !!document.getElementById('splash');

  window.addEventListener('scroll', function () {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    scrollingDown = y >= lastScrollY;
    lastScrollY = y;
  }, { passive: true });

  function startObservers() {
    if (observersStarted) return;
    observersStarted = true;

    /* OC 黄条触发比例：OC 露出四分之三；若区块比视口高到够不到 75%，退化为「占满视口 75%」 */
    function ocBarNeed(el) {
      var h = el.getBoundingClientRect().height;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      if (!h || !vh) return 0.75;
      return Math.min(0.75, vh * 0.75 / h);
    }

    function apply(el, enter, ratio) {
      var was = el.__wasInView === true;
      el.__wasInView = enter;
      var barWas = el.__barInView === true;
      var barEnter = el.id === 'oc' && ratio >= ocBarNeed(el);
      if (el.id === 'oc') el.__barInView = barEnter;
      if (isHome && !scrollingDown) return;

      function fire(cls) {
        if (!enter || was) return;
        if (isHome) replayClass(el, cls);
        else if (!el.classList.contains(cls)) el.classList.add(cls);
      }

      fire(el.classList.contains('section-title') ? 'title-in' : 'is-visible');
      if (barEnter && !barWas) {
        if (isHome) replayClass(el, 'is-wall-in');
        else el.classList.add('is-wall-in');
      }
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var need = e.target.id === 'oc' ? 0.5 : 0.12;
          apply(e.target, e.intersectionRatio >= need, e.intersectionRatio);
        });
      }, { threshold: [0, 0.12, 0.25, 0.5, 0.6, 0.75, 0.9, 1] });

      var els = document.querySelectorAll('.reveal');
      for (var i = 0; i < els.length; i++) io.observe(els[i]);
      var titles = document.querySelectorAll('.section-title');
      for (var k = 0; k < titles.length; k++) io.observe(titles[k]);
    } else {
      window.addEventListener('scroll', function () {
        var els = document.querySelectorAll('.reveal, .section-title');
        var vh = window.innerHeight || document.documentElement.clientHeight;
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          var r = e.getBoundingClientRect();
          var ratio = r.height > 0 ? Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / r.height : 0;
          apply(e, r.top < vh * 0.88 && r.bottom > 0, ratio);
        }
      }, { passive: true });
      window.dispatchEvent(new Event('scroll'));
    }
  }

  function play() {
    clear();
    page.classList.remove('is-entered');
    page.style.animation = '';
    page.style.clipPath = '';
    page.style.opacity = '';

    if (!splash) {
      if (reduced()) {
        page.classList.add('is-entered');
        startObservers();
        return;
      }
      void page.offsetWidth;
      page.classList.add('is-entered');
      startObservers();
      return;
    }

    splash.style.display = 'block';
    splash.classList.remove('is-filling', 'is-fading');
    if (reduced()) {
      setProgress(100);
      pctEl.textContent = '100';
      finish();
      startObservers();
      return;
    }

    running = true;
    progressValue = 0;
    splash.style.setProperty('--ef-splash-progress', '0');
    pctEl.textContent = '0';

    var startedAt = Date.now();
    var DURATION = 1150; /* 0% → 100% 的动画时长 */
    var loaded = false;

    function finishSequence() {
      if (loaded) return;
      loaded = true;
      running = false;
      setProgress(100);
      later(function () { splash.classList.add('is-filling'); }, 80);
      later(function () {
        splash.classList.add('is-fading');
        page.classList.add('is-entered');
        startObservers();
      }, 460);
      later(function () { splash.style.display = 'none'; }, 1020);
    }

    /* 用时间驱动的 ease-in-out 曲线匀速推进，确保每次加载都能完整看到 0% → 100% */
    function frame() {
      if (!running) return;
      var t = Math.min(1, (Date.now() - startedAt) / DURATION);
      var eased = 0.5 - Math.cos(Math.PI * t) / 2;
      setProgress(Math.round(eased * 100));
      if (t >= 1) { finishSequence(); return; }
      raf = window.requestAnimationFrame(frame);
    }

    raf = window.requestAnimationFrame(frame);
  }

  /* ========================= Markdown 渲染 ========================= */

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* 代码块语言别名 → 已加载的 Prism 语言包；未加载的语言保持纯文本，不高亮 */
  var langAlias = { sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', py: 'python' };
  function prismLang(lang) {
    if (!lang) return '';
    var l = langAlias[lang] || lang;
    return (l === 'bash' || l === 'python') ? l : '';
  }
  /* 右上角语言名按钮显示的文案：归一化别名，未标注时显示 text */
  function codeLabel(lang) {
    return (lang && (langAlias[lang] || lang)) || 'text';
  }

  /* 正文动态渲染后调用，Prism 以 manual 模式加载，不会自动扫描 */
  function highlightCode(root) {
    if (!root || !window.Prism || typeof window.Prism.highlightAllUnder !== 'function') return;
    try { window.Prism.highlightAllUnder(root); } catch (e) { /* 高亮失败不影响阅读 */ }
  }

  function inlineMd(s) {
    return escapeHtml(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/==([^=]+)==/g, '<span class="hl">$1</span>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  }

  /* 拆分表格行：跳过 \| 转义的管道符 */
  function splitTableRow(s) {
    var t = String(s).trim();
    if (/^\|/.test(t)) t = t.slice(1);
    if (/\|$/.test(t)) t = t.slice(0, -1);
    var cells = [];
    var cur = '';
    for (var k = 0; k < t.length; k++) {
      var ch = t.charAt(k);
      if (ch === '\\' && t.charAt(k + 1) === '|') { cur += '|'; k++; }
      else if (ch === '|') { cells.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  }

  /* 分隔行（| --- | :---: |），返回每列的对齐方式；不是分隔行返回 null */
  function tableAligns(s) {
    var cells = splitTableRow(s);
    if (!cells.length || !/\|/.test(s)) return null;
    var aligns = [];
    for (var n = 0; n < cells.length; n++) {
      var m = cells[n].match(/^(:?)-{3,}(:?)$/);
      if (!m) return null;
      aligns.push(m[1] && m[2] ? 'center' : m[1] ? 'left' : m[2] ? 'right' : '');
    }
    return aligns;
  }

  function indentOf(s) {
    return s.match(/^\s*/)[0].replace(/\t/g, '    ').length;
  }

  function listMarker(s) {
    var m = s.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (!m) return null;
    return { indent: indentOf(m[1]), ordered: /^\d+\./.test(m[2]), text: m[3] };
  }

  function isBlockStart(s) {
    return /^\s*(#{1,4}\s|>\s?|[-*]\s|\d+\.\s|```|:::notes|!\[|\|)/.test(s);
  }

  function renderBlocks(lines, state) {
    var out = [];
    var i = 0;

    /* 按缩进层级递归渲染列表：更深的缩进成为上一个列表项的子列表 */
    function renderList(start) {
      var base = listMarker(lines[start]);
      var tag = base.ordered ? 'ol' : 'ul';
      var items = [];
      var idx = start;
      while (idx < lines.length) {
        var cur = listMarker(lines[idx]);
        if (!cur) {
          /* 允许列表项之间夹一个空行后接更深缩进的子列表 */
          if (!lines[idx].trim()) {
            var k = idx + 1;
            while (k < lines.length && !lines[k].trim()) k++;
            var nextMk = k < lines.length ? listMarker(lines[k]) : null;
            if (nextMk && nextMk.indent > base.indent) { idx = k; continue; }
          }
          break;
        }
        if (cur.indent < base.indent) break;
        if (cur.indent > base.indent) {
          var sub = renderList(idx);
          if (items.length) items[items.length - 1].children.push(sub.html);
          idx = sub.next;
          continue;
        }
        if (cur.ordered !== base.ordered) break;
        var item = { text: cur.text, children: [] };
        items.push(item);
        idx++;
        while (idx < lines.length && lines[idx].trim() && !isBlockStart(lines[idx])) {
          if (indentOf(lines[idx]) <= base.indent) break;
          item.text += ' ' + lines[idx].trim();
          idx++;
        }
      }
      return {
        html: '<' + tag + '>' + items.map(function (it) {
          return '<li>' + inlineMd(it.text) + it.children.join('') + '</li>';
        }).join('') + '</' + tag + '>',
        next: idx
      };
    }

    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }

      /* 允许代码块标记带前导空白（例如列表/正文里缩进写的 ```），否则会被当成普通段落 */
      if (/^\s*```/.test(line)) {
        var fence = line.match(/^\s*```\s*([A-Za-z0-9+#_-]+)/);
        var rawLang = fence ? fence[1].toLowerCase() : '';
        var lang = prismLang(rawLang);
        var label = codeLabel(rawLang);
        i++;
        var code = [];
        while (i < lines.length && !/^\s*```/.test(lines[i])) { code.push(lines[i]); i++; }
        i++;
        var cls = lang ? ' class="language-' + lang + '"' : '';
        out.push('<div class="code-block"><button type="button" class="code-block__lang" data-copy-code title="复制代码">' + escapeHtml(label) + '</button><pre' + cls + '><code' + cls + '>' + escapeHtml(code.join('\n')) + '</code></pre></div>');
        continue;
      }

      /* OC 用：:::notes 双栏信息块，每行「标签 | 内容」 */
      if (/^:::notes\s*$/.test(line)) {
        i++;
        var notes = [];
        while (i < lines.length && !/^:::\s*$/.test(lines[i])) {
          var nm = lines[i].match(/^(.+?)\s*\|\s*(.+)$/);
          if (nm) notes.push('<div><p class="micro">' + inlineMd(nm[1]) + '</p><p>' + inlineMd(nm[2]) + '</p></div>');
          i++;
        }
        i++;
        out.push('<div class="note-grid">' + notes.join('') + '</div>');
        continue;
      }

      /* 表格：表头行 + 分隔行 + 若干数据行 */
      if (/^\s*\|/.test(line) && i + 1 < lines.length) {
        var aligns = tableAligns(lines[i + 1]);
        if (aligns) {
          var headCells = splitTableRow(line);
          i += 2;
          var bodyRows = [];
          while (i < lines.length && /^\s*\|/.test(lines[i]) && lines[i].trim()) {
            var rowCells = splitTableRow(lines[i]);
            bodyRows.push('<tr>' + headCells.map(function (_, c) {
              var a = aligns[c] ? ' style="text-align:' + aligns[c] + '"' : '';
              return '<td' + a + '>' + inlineMd(rowCells[c] || '') + '</td>';
            }).join('') + '</tr>');
            i++;
          }
          var ths = headCells.map(function (h, c) {
            var a = aligns[c] ? ' style="text-align:' + aligns[c] + '"' : '';
            return '<th' + a + '>' + inlineMd(h) + '</th>';
          }).join('');
          out.push('<div class="md-table-wrap"><table><thead><tr>' + ths + '</tr></thead><tbody>' + bodyRows.join('') + '</tbody></table></div>');
          continue;
        }
      }

      var h = line.match(/^\s*(#{1,4})\s+(.*)$/);
      if (h) {
        var lv = h[1].length;
        var txt = inlineMd(h[2]);
        if (lv === 1) out.push('<h1>' + txt + '</h1>');
        else {
          state.headingNo++;
          var outLv = Math.min(6, lv + state.levelOffset);
          out.push('<h' + outLv + ' id="md-sec-' + state.headingNo + '">' + txt + '</h' + outLv + '>');
        }
        i++;
        continue;
      }

      /* 引用块：允许前导缩进，内部递归解析（列表、嵌套引用、代码块等） */
      if (/^\s*>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          q.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push('<blockquote>' + renderBlocks(q, state).join('') + '</blockquote>');
        continue;
      }

      /* 列表：允许前导缩进，按缩进层级嵌套 */
      if (listMarker(line)) {
        var res = renderList(i);
        out.push(res.html);
        i = res.next;
        continue;
      }

      var im = line.match(/^\s*!\[([^\]]+)\]\(([^)]+)\)$/);
      if (im) {
        var parts = im[1].split('|');
        var imgAlt = parts[0].trim() || im[2].split('/').pop();
        var imgCap = (parts[1] || parts[0]).trim();
        out.push('<figure class="md-figure zoomable" role="button" tabindex="0" data-caption="' + escapeHtml(imgCap) + '" aria-label="放大查看：' + escapeHtml(imgAlt) + '">' +
          '<img src="' + escapeHtml(im[2]) + '" alt="' + escapeHtml(imgAlt) + '">' +
          '<figcaption>' + inlineMd(imgCap) + '</figcaption></figure>');
        i++;
        continue;
      }

      var p = [line];
      i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { p.push(lines[i]); i++; }
      out.push('<p>' + inlineMd(p.join(' ')) + '</p>');
    }

    return out;
  }

  function renderMarkdown(md, levelOffset) {
    var lines = String(md).replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '').split('\n');
    return renderBlocks(lines, { headingNo: 0, levelOffset: levelOffset || 0 }).join('\n');
  }

  /* ========================= 文章页 ========================= */

  function currentPostId() {
    /* id 可以是数字（01）或任意字符串（如 'AI lession 00.01'）；hash 与 query 均支持 */
    var m = location.hash.match(/[#&]post-([^&]+)/) || location.search.match(/[?&]post=([^&]+)/);
    var id = m ? decodeURIComponent(m[1]) : '';
    return id || (posts()[0] ? posts()[0].id : '01');
  }

  function findPost(id) {
    var list = posts();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || null;
  }

  /* 底部上一篇 / 下一篇：按文章列表顺序（新→旧）取相邻文章，头尾缺失时隐藏按钮 */
  function initArticleNav(post) {
    var prev = document.getElementById('prev-post');
    var next = document.getElementById('next-post');
    if (!prev && !next) return;

    var list = posts();
    var index = -1;
    for (var i = 0; i < list.length; i++) {
      if (post && list[i].id === post.id) { index = i; break; }
    }

    function bind(link, target, label) {
      if (!link) return;
      if (!target) {
        link.hidden = true;
        link.removeAttribute('href');
        link.removeAttribute('title');
        link.removeAttribute('aria-label');
        return;
      }
      link.hidden = false;
      link.href = postHref(target.id);
      link.title = label + '：' + target.title;
      link.setAttribute('aria-label', label + '：' + target.title);
    }

    bind(prev, index > 0 ? list[index - 1] : null, '上一篇');
    bind(next, index >= 0 && index < list.length - 1 ? list[index + 1] : null, '下一篇');
  }

  function initArticle() {
    var body = document.getElementById('article-body');
    if (!body) return;
    var post = findPost(currentPostId());
    initArticleNav(post);
    /* 返回文章列表：带上当前文章锚点，回到列表时定位到这一条 */
    var back = document.getElementById('article-back');
    if (back) back.href = 'articles.html#post-' + encodeURIComponent(currentPostId());
    if (!post) {
      body.innerHTML = '<p>暂无文章内容，请在 content/site-data.js 的 posts 中添加。</p>';
      body.classList.add('is-rendered');
      return;
    }

    var md = Array.isArray(post.markdown) ? post.markdown.join('\n') : (post.markdown || '');
    body.innerHTML = renderMarkdown(md);
    highlightCode(body);
    body.classList.add('is-rendered');

    var title = document.getElementById('article-title');
    var date = document.getElementById('article-date');
    var cat = document.getElementById('article-cat');
    var tags = document.getElementById('article-tags');
    if (title) title.textContent = post.title;
    if (date) date.textContent = fullDate(post);
    if (cat) cat.textContent = '// 分类　' + post.category;
    if (tags) tags.innerHTML = (post.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    document.title = post.title + ' // 个人档案库';
  }

  var tocScrollHandler = null;
  function initToc() {
    var body = document.getElementById('article-body');
    var toc = document.getElementById('toc-list');
    if (!body || !toc) return;

    var hs = body.querySelectorAll('h2, h3');
    toc.innerHTML = Array.prototype.map.call(hs, function (h, i) {
      if (!h.id) h.id = 'md-sec-' + (i + 1);
      var cls = 'toc-item' + (h.tagName === 'H3' ? ' toc-sub' : '');
      return '<a class="' + cls + '" href="#' + h.id + '" data-target="' + h.id + '">' + esc(h.textContent) + '</a>';
    }).join('');

    var items = toc.querySelectorAll('.toc-item');

    /* 让目录跟随高亮项滚动：上下各留一个完整可见的相邻标题项作为缓冲，不贴隐藏边缘 */
    function syncTocScroll(active) {
      if (!active || toc.scrollHeight <= toc.clientHeight + 1) return;
      var idx = Array.prototype.indexOf.call(items, active);
      if (idx < 0) return;

      var listRect = toc.getBoundingClientRect();
      function topOf(el) { return el.getBoundingClientRect().top - listRect.top + toc.scrollTop; }
      function heightOf(el) { return el.getBoundingClientRect().height; }

      var gap = items.length > 1
        ? Math.max(0, topOf(items[1]) - topOf(items[0]) - heightOf(items[0]))
        : 0;
      var bufAbove = idx > 0 ? heightOf(items[idx - 1]) + gap : 0;
      var bufBelow = idx < items.length - 1 ? heightOf(items[idx + 1]) + gap : 0;

      var aTop = topOf(active);
      var aBottom = aTop + heightOf(active);
      var maxScroll = toc.scrollHeight - toc.clientHeight;
      var minTop = Math.max(0, aBottom + bufBelow - toc.clientHeight);
      var maxTop = Math.min(maxScroll, aTop - bufAbove);

      var target = toc.scrollTop;
      if (minTop <= maxTop) {
        if (target < minTop) target = minTop;
        else if (target > maxTop) target = maxTop;
      } else {
        /* 缓冲与可视高度冲突时，优先保证高亮项完整可见，移动量尽量小 */
        var minVisible = Math.max(0, aBottom - toc.clientHeight);
        var maxVisible = Math.min(maxScroll, aTop);
        if (minVisible <= maxVisible) {
          if (target < minVisible) target = minVisible;
          else if (target > maxVisible) target = maxVisible;
        }
      }
      target = Math.max(0, Math.min(maxScroll, target));
      if (Math.abs(target - toc.scrollTop) >= 1) toc.scrollTop = target;
    }

    function onScroll() {
      var best = null;
      var bestTop = -Infinity;
      for (var i = 0; i < hs.length; i++) {
        var t = hs[i].getBoundingClientRect().top;
        if (t < 180 && t > bestTop) { bestTop = t; best = hs[i]; }
      }
      var active = null;
      for (var j = 0; j < items.length; j++) {
        var isActive = !!(best && items[j].getAttribute('data-target') === best.id);
        items[j].classList.toggle('active', isActive);
        if (isActive) active = items[j];
      }
      syncTocScroll(active);
    }

    if (tocScrollHandler) window.removeEventListener('scroll', tocScrollHandler);
    tocScrollHandler = onScroll;
    window.addEventListener('scroll', tocScrollHandler, { passive: true });
    onScroll();
  }

  /* ========================= 图片页 ========================= */

  function initLightbox() {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    var img = lb.querySelector('img');
    var cap = lb.querySelector('.lightbox-cap');

    function close() { lb.classList.remove('open'); document.body.style.overflow = ''; }
    function open(el) {
      var real = el.querySelector('img') || el;
      var full = el.getAttribute('data-full') || real.getAttribute('src');
      if (!full) return;
      img.src = full;
      cap.textContent = el.getAttribute('data-caption') || '';
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
      trackEvent('image_open', {
        no: el.getAttribute('data-no') || '',
        date: el.getAttribute('data-date') || '',
        image: full.split('/').pop()
      });
    }

    document.addEventListener('click', function (e) {
      var el = e.target;
      while (el && el !== document.body && !(el.classList && el.classList.contains('zoomable'))) el = el.parentNode;
      if (!el || el === document.body) return;
      open(el);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var el = document.activeElement;
      if (!el || !el.classList || !el.classList.contains('zoomable')) return;
      e.preventDefault();
      open(el);
    });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || (e.target.classList && e.target.classList.contains('lightbox-close'))) close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  function initGalleryFilter() {
    var feed = document.getElementById('feed');
    if (!feed) return;
    var m = location.hash.match(/[#&]date-([0-9.]+)/) || location.search.match(/[?&]date=([^&]+)/);
    var date = m ? decodeURIComponent(m[1]) : (siteInfo().defaultGalleryDate || '');
    var cards = feed.querySelectorAll('.feed-card');
    var shown = 0;

    for (var i = 0; i < cards.length; i++) {
      var ok = !date || cards[i].getAttribute('data-date') === date;
      cards[i].hidden = !ok;
      if (ok) shown++;
    }

    var label = document.getElementById('gallery-date');
    if (label) label.textContent = date ? ('// 上传日期　' + date) : '// 全部上传日期';

    var back = document.getElementById('gallery-back');
    if (back) back.href = date ? timelineAnchor(date) : 'visual.html';

    /* 当日总描述：像朋友圈文案一样，一段话配下面的图片列表；不改动图片条目 */
    var intro = document.getElementById('gallery-intro');
    if (intro) {
      var summaries = data().gallerySummaries || {};
      var summary = date ? (summaries[date] || '') : '';
      intro.textContent = summary;
      intro.hidden = !summary;
    }

    var empty = document.getElementById('gallery-empty');
    if (empty) empty.hidden = shown > 0;

    /* 底部上一组 / 下一组：按时间轴日期顺序（新→旧）取相邻日期 */
    var prev = document.getElementById('prev-group');
    var next = document.getElementById('next-group');
    if (!prev && !next) return;
    var dates = timeline().map(function (g) { return g.date; });
    var index = date ? dates.indexOf(date) : -1;
    function bind(link, target, label) {
      if (!link) return;
      if (!target) {
        link.hidden = true;
        link.removeAttribute('href');
        link.removeAttribute('title');
        link.removeAttribute('aria-label');
        return;
      }
      link.hidden = false;
      link.href = dateHref(target);
      link.title = label + '：' + target;
      link.setAttribute('aria-label', label + '：' + target);
    }
    bind(prev, index > 0 ? dates[index - 1] : null, '上一组');
    bind(next, index >= 0 && index < dates.length - 1 ? dates[index + 1] : null, '下一组');
  }

  function initPolaroidLinks() {
    var cards = document.querySelectorAll('.polaroid');
    if (!cards.length) return;
    document.addEventListener('click', function (e) {
      var el = e.target;
      while (el && el !== document.body && !(el.classList && el.classList.contains('polaroid'))) el = el.parentNode;
      if (!el || el === document.body) return;
      var a = el.querySelector('a[href]');
      if (!a) return;
      if (a === e.target || a.contains(e.target)) return;
      window.location.href = a.getAttribute('href');
    });
  }

  /* 从图片页返回时间轴：把对应日期块滚到屏幕中间 */
  function initTimelineFocus() {
    var date = targetTimelineDate();
    if (!date) return;
    var el = document.getElementById('tl-' + date);
    if (!el) return;
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (!el.isConnected) return;
        var rect = el.getBoundingClientRect();
        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        var top = y + rect.top - Math.max(0, (window.innerHeight - rect.height) / 2);
        window.scrollTo(0, Math.max(0, top));
      });
    });
  }

  /* 从文章页返回列表：把对应文章卡片滚到屏幕中间 */
  function initArticleListFocus() {
    var root = document.getElementById('article-index');
    if (!root) return;
    var m = location.hash.match(/[#&]post-([^&]+)/);
    if (!m) return;
    var el = document.getElementById('post-' + decodeURIComponent(m[1]));
    if (!el) return;
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (!el.isConnected) return;
        var rect = el.getBoundingClientRect();
        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        var top = y + rect.top - Math.max(0, (window.innerHeight - rect.height) / 2);
        window.scrollTo(0, Math.max(0, top));
      });
    });
  }

  function initTimelineFade() {
    if (!document.querySelector('.polaroid') || reduced()) return;
    var ticking = false;

    function update() {
      var cards = document.querySelectorAll('.polaroid');
      var vh = window.innerHeight;
      var maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var atTop = y <= 3;
      var atBottom = y >= maxScroll - 3;
      var zone = Math.min(180, vh * 0.24);
      for (var i = 0; i < cards.length; i++) {
        var r = cards[i].getBoundingClientRect();
        var f = 1;
        if (!atTop) f = Math.min(f, Math.max(0.16, (r.top - 8) / zone));
        if (!atBottom) f = Math.min(f, Math.max(0.16, (vh - r.bottom - 8) / zone));
        cards[i].style.opacity = String(Math.round(f * 100) / 100);
        cards[i].style.transform = 'translateY(' + Math.round((1 - f) * 8) + 'px)';
      }
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { update(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ========================= 启动 ========================= */

  /* Umami Cloud：手动 pageview + 按文章/日期/图片上报事件；配置为空时完全静默 */
  function initAnalytics() {
    if (!analyticsOn()) return;
    var c = umamiConfig();
    var src = c.scriptUrl || 'https://cloud.umami.is/script.js';
    var host = src;
    try { host = new URL(src, location.href).origin; } catch (e) { /* 保留原值 */ }

    window.umamiConfig = {
      websiteId: c.websiteId,
      hostUrl: host,
      autoPageview: false,
      excludeHash: true
    };
    if (c.domains) window.umamiConfig.domains = c.domains;

    if ('IntersectionObserver' in window) {
      impressionSeen = new WeakSet();
      impressionObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          impressionObserver.unobserve(el);
          trackEvent(el.__impressionEvent, el.__impressionAttrs);
        });
      }, { threshold: 0.5 });
    }

    var script = document.createElement('script');
    script.defer = true;
    script.src = src;
    script.setAttribute('data-website-id', c.websiteId);
    script.setAttribute('data-auto-pageview', 'false');
    script.onload = function () {
      if (!window.umami || typeof window.umami.track !== 'function') return;
      /* 用 pathname + search 作为页面地址：hash 只是锚点，不单独算页面 */
      window.umami.track(function (props) {
        props.url = location.pathname + location.search;
        props.title = document.title;
        return props;
      });
      pendingEvents.splice(0).forEach(function (args) { window.umami.track(args[0], args[1]); });
      var page = location.pathname.split('/').pop() || 'index.html';
      if (page === 'article.html') {
        var id = currentPostId();
        var post = findPost(id);
        trackEvent('article_view', { post: id, title: post ? post.title : '' });
      } else if (page === 'gallery.html') {
        var m = location.hash.match(/[#&]date-([0-9.]+)/) || location.search.match(/[?&]date=([^&]+)/);
        trackEvent('gallery_view', { date: m ? decodeURIComponent(m[1]) : (siteInfo().defaultGalleryDate || 'all') });
      } else if (page === 'visual.html') {
        trackEvent('timeline_view', {});
      } else if (page === 'oc.html') {
        trackEvent('oc_view', {});
      } else {
        trackEvent('home_view', {});
      }
    };
    document.head.appendChild(script);

    /* 时间轴卡片进入某日：只记入口，不替代图片页的 gallery_view */
    document.addEventListener('click', function (e) {
      var el = e.target;
      while (el && el !== document.body && !(el.getAttribute && el.getAttribute('data-track'))) el = el.parentNode;
      if (!el || el === document.body) return;
      trackEvent(el.getAttribute('data-track'), {
        date: el.getAttribute('data-date') || '',
        no: el.getAttribute('data-no') || ''
      });
    }, true);
  }

  /* 缩略图缺失时（例如本地没有 ImageMagick）自动回退到原图 */
  function initImageFallback() {
    document.addEventListener('error', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      var fallback = img.getAttribute('data-fallback');
      if (!fallback || img.getAttribute('src') === fallback) return;
      img.src = fallback;
      img.removeAttribute('data-fallback');
    }, true);
  }

  function applyTheme(next) {
    root.dataset.theme = next;
    safeSet('ef-theme', next);
  }

  /* 左上角语言名按钮：点击复制整块代码，短暂显示 COPIED 后恢复语言名 */
  function initCodeCopy() {
    document.addEventListener('click', function (e) {
      var btn = e.target;
      while (btn && btn !== document.body && !(btn.getAttribute && btn.hasAttribute('data-copy-code'))) btn = btn.parentNode;
      if (!btn || btn === document.body) return;
      var block = btn.parentNode;
      var code = block && block.querySelector('pre code');
      if (!code) return;
      var text = code.textContent;
      var original = btn.textContent;
      function feedback(ok) {
        btn.textContent = ok ? 'COPIED' : 'FAILED';
        window.setTimeout(function () { btn.textContent = original; }, 1200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { feedback(true); }, function () { feedback(false); });
      } else {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          feedback(document.execCommand('copy'));
          document.body.removeChild(ta);
        } catch (err) { feedback(false); }
      }
    });
  }

  try {
    initAnalytics();
    initCodeCopy();
    initImageFallback();
    renderAll();

    var saved = safeGet('ef-theme');
    if (saved) root.dataset.theme = saved;

    var toggle = document.getElementById('theme-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (document.startViewTransition && !reduced()) document.startViewTransition(function () { applyTheme(next); });
      else applyTheme(next);
    });

    window.addEventListener('hashchange', function () {
      if (/(#|&)tl-/.test(location.hash)) { initTimelineFocus(); return; }
      /* 列表页的 #post- 锚点只负责回到原位置，不要走文章页的渲染流程 */
      if (document.getElementById('article-index') && /(#|&)post-[^&]/.test(location.hash)) {
        initArticleListFocus();
        return;
      }
      if (!/(#|&)post-[^&]/.test(location.hash) && !/(#|&)date-/.test(location.hash)) return;
      initArticle();
      initToc();
      initGalleryFilter();
    });

    initArticle();
    initToc();
    initLightbox();
    initGalleryFilter();
    initPolaroidLinks();
    initTimelineFade();
    initTimelineFocus();
    initArticleListFocus();
    play();
  } catch (err) {
    if (splash) splash.style.display = 'none';
    page.classList.add('is-entered');
    var t = document.querySelectorAll('.section-title');
    for (var n = 0; n < t.length; n++) t[n].classList.add('title-in');
    var r = document.querySelectorAll('.reveal');
    for (var p = 0; p < r.length; p++) r[p].classList.add('is-visible');
    var wall = document.getElementById('oc');
    if (wall) wall.classList.add('is-wall-in');
    if (window.console && window.console.error) window.console.error(err);
  }
})();
