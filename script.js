(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- Theme ---------- */
  var btn = document.querySelector('.theme-toggle');
  function current() {
    if (root.dataset.theme) return root.dataset.theme;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function label() {
    btn.setAttribute('aria-label', current() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  if (btn) {
    label();
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      label();
    });
  }

  /* ---------- Year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Reveal ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (!hasIO || reduce) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { rio.observe(el); });
  }

  /* ---------- Count-up ---------- */
  var counters = document.querySelectorAll('[data-count]');
  function runCount(el) {
    var target = parseFloat(el.dataset.count);
    var dec = parseInt(el.dataset.decimals || '0', 10);
    var start = null, dur = 1400;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toFixed(dec);
    }
    requestAnimationFrame(step);
  }
  if (hasIO && !reduce && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Coast: chapter -> phone screen ---------- */
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  var screens = Array.prototype.slice.call(document.querySelectorAll('.scr'));
  if (chapters.length && screens.length) {
    var active = 0;
    var show = function (i) {
      active = i;
      screens.forEach(function (s, j) { s.classList.toggle('on', j === i); });
      chapters.forEach(function (c, j) { c.classList.toggle('active', j === i); });
    };
    var desktop = window.matchMedia('(min-width: 960px)');
    var timer = null;

    if (hasIO) {
      var chio = new IntersectionObserver(function (entries) {
        if (!desktop.matches) return;
        entries.forEach(function (e) {
          if (e.isIntersecting) show(parseInt(e.target.dataset.chapter, 10));
        });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      chapters.forEach(function (c) { chio.observe(c); });
    }

    // Mobile: the phone sits above the chapters, so cycle screens while it is visible.
    var phone = document.querySelector('.phone');
    var cycle = function (on) {
      clearInterval(timer); timer = null;
      if (on && !desktop.matches && !reduce) {
        timer = setInterval(function () { show((active + 1) % screens.length); }, 2800);
      }
    };
    if (hasIO && phone) {
      var pio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { cycle(e.isIntersecting); });
      }, { threshold: 0.4 });
      pio.observe(phone);
    }
    var onChange = function () {
      cycle(false);
      chapters.forEach(function (c) { c.classList.toggle('active', !desktop.matches || +c.dataset.chapter === active); });
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    onChange();
  }

  /* ---------- Roadmap filters ---------- */
  var filterBtns = document.querySelectorAll('.filter');
  var entries = Array.prototype.slice.call(document.querySelectorAll('.entry[data-track]'));
  if (filterBtns.length && entries.length) {
    document.querySelectorAll('[data-count-for]').forEach(function (el) {
      var k = el.dataset.countFor;
      el.textContent = k === 'all' ? entries.length : entries.filter(function (e) { return e.dataset.track === k; }).length;
    });
    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.filter;
        filterBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        entries.forEach(function (e) { e.hidden = !(f === 'all' || e.dataset.track === f); });
        document.querySelectorAll('.year').forEach(function (y) {
          y.hidden = !y.querySelector('.entry:not([hidden])');
        });
        if (updateRail) updateRail();
      });
    });
  }

  /* ---------- Roadmap rail progress ---------- */
  var timeline = document.querySelector('.timeline');
  var fill = document.querySelector('.rail-fill');
  var updateRail = null;
  if (timeline && fill) {
    var ticking = false;
    updateRail = function () {
      var r = timeline.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.5 - r.top) / Math.max(r.height, 1);
      fill.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateRail); }
    }, { passive: true });
    window.addEventListener('resize', updateRail);
    updateRail();
  }
})();
