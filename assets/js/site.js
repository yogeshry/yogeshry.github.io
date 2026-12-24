/* yogeshry.github.io · site script. No dependencies, no network requests.
   Every page works without it; it only adds the behaviors listed below. */
(function () {
  'use strict';

  var doc = document;

  function show(el) { if (el) el.removeAttribute('hidden'); }
  function setHidden(el, hidden) {
    if (!el) return;
    if (hidden) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  /* ------------------------------------------------------------------------
     1. Local preview. Links are written the way GitHub Pages serves them
        ("cv/", "publication/2026-sigma"). A browser opening the files from
        disk needs the real file names, so add them back for file:// only.
     ------------------------------------------------------------------------ */
  var authored = [];   // [link, its address as written] for each link rewritten here
  if (location.protocol === 'file:') {
    var anchors = doc.querySelectorAll('a[href]');
    for (var i = 0; i < anchors.length; i++) {
      var raw = anchors[i].getAttribute('href');
      if (!raw || /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(raw)) continue; // absolute, root-relative, or in-page
      var split = /^([^?#]*)(.*)$/.exec(raw);
      var path = split[1];
      if (!path) continue;
      if (/\/$/.test(path)) path += 'index.html';
      else if (/(^|\/)\.{1,2}$/.test(path)) path += '/index.html';
      else if (!/\.[a-z0-9]+$/i.test(path)) path += '.html';
      authored.push([anchors[i], raw]);
      anchors[i].setAttribute('href', path + split[2]);
    }
  }

  /* ------------------------------------------------------------------------
     2. Navigation: the hairline under the bar appears once the page scrolls.
     ------------------------------------------------------------------------ */
  var nav = doc.querySelector('[data-nav]');
  if (nav) {
    var setTop = function () {
      nav.classList.toggle('nav--top', (window.pageYOffset || doc.documentElement.scrollTop || 0) < 4);
    };
    setTop();
    window.addEventListener('scroll', setTop, { passive: true });
  }

  /* ------------------------------------------------------------------------
     3. Copy buttons: <button data-copy="#id-of-text" hidden>
     ------------------------------------------------------------------------ */
  var status = null;
  function announce(message) {
    if (!status) {
      status = doc.createElement('p');
      status.className = 'visually-hidden';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      doc.body.appendChild(status);
    }
    status.textContent = '';
    window.setTimeout(function () { status.textContent = message; }, 50);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var focused = doc.activeElement;
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
      doc.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (err) { ok = false; }
      doc.body.removeChild(ta);
      if (focused && focused.focus) focused.focus({ preventScroll: true }); // selecting the text took the focus
      if (ok) resolve(); else reject(new Error('copy unavailable'));
    });
  }

  function selectContents(el) {
    var selection = window.getSelection && window.getSelection();
    if (!selection || !doc.createRange) return;
    var range = doc.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  Array.prototype.forEach.call(doc.querySelectorAll('[data-copy]'), function (button) {
    var target = doc.querySelector(button.getAttribute('data-copy'));
    if (!target) return;
    var label = button.textContent;
    var timer = 0;
    show(button);
    button.addEventListener('click', function () {
      var text = target.tagName === 'PRE'
        ? target.textContent.replace(/\s+$/, '')
        : target.textContent.replace(/\s+/g, ' ').trim();
      button.style.minWidth = button.getBoundingClientRect().width + 'px'; // a shorter label must not shrink it
      copyText(text).then(function () {
        button.textContent = 'Copied';
        announce('Copied to the clipboard.');
      }, function () {
        selectContents(target);
        button.textContent = 'Selected';
        announce('Text selected. Copy it with your keyboard.');
      }).then(function () {
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          button.textContent = label;
          button.style.minWidth = '';
        }, 2000);
      });
    });
  });

  /* ------------------------------------------------------------------------
     4. Print buttons: <button data-print hidden>
     ------------------------------------------------------------------------ */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-print]'), function (button) {
    if (!window.print) return;
    show(button);
    button.addEventListener('click', function () { window.print(); });
  });

  /* A PDF saved from a local copy must not carry file:// or localhost links.
     While such a copy prints, its internal links point at the published site,
     which the page names in <link rel="canonical">. */
  var canonical = doc.querySelector('link[rel="canonical"]');
  var published = canonical && canonical.href;
  if (published && typeof URL === 'function' && published.indexOf(location.origin + '/') !== 0) {
    var swapped = null;
    window.addEventListener('beforeprint', function () {
      if (swapped) return;
      swapped = [];
      Array.prototype.forEach.call(doc.querySelectorAll('a[href]'), function (link) {
        var shown = link.getAttribute('href'), written = shown;
        for (var j = 0; j < authored.length; j++) { if (authored[j][0] === link) written = authored[j][1]; }
        if (!written || /^([a-z][a-z0-9+.-]*:|#)/i.test(written)) return; // another site, or this page
        try {
          link.setAttribute('href', new URL(written, published).href);
          swapped.push([link, shown]);
        } catch (err) { /* leave the link as it is */ }
      });
    });
    window.addEventListener('afterprint', function () {
      if (!swapped) return;
      swapped.forEach(function (pair) { pair[0].setAttribute('href', pair[1]); });
      swapped = null;
    });
  }

  /* ------------------------------------------------------------------------
     5. Illustrations marked data-draw finish drawing when first seen.
        The CSS only hides anything when motion is welcome.
     ------------------------------------------------------------------------ */
  var drawings = doc.querySelectorAll('[data-draw]');
  if (drawings.length && 'IntersectionObserver' in window) {
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-drawn');
        watcher.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    Array.prototype.forEach.call(drawings, function (el) {
      el.classList.add('will-draw');
      watcher.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     6. Blocks marked data-scroll="name" may scroll sideways on narrow screens.
        While one does, it takes keyboard focus, so that arrow keys can scroll
        it, and it carries its name for screen readers.
     ------------------------------------------------------------------------ */
  var scrollers = doc.querySelectorAll('[data-scroll]');
  if (scrollers.length) {
    var markScrollers = function () {
      Array.prototype.forEach.call(scrollers, function (el) {
        var name = el.getAttribute('data-scroll');
        var scrolls = el.scrollWidth > el.clientWidth + 1;
        if (scrolls === el.hasAttribute('tabindex')) return;
        if (scrolls) {
          el.setAttribute('tabindex', '0');
          if (name) {
            el.setAttribute('role', 'group');
            el.setAttribute('aria-label', name);
          }
        } else {
          el.removeAttribute('tabindex');
          el.removeAttribute('role');
          el.removeAttribute('aria-label');
        }
      });
    };
    markScrollers();
    if ('ResizeObserver' in window) {
      var scrollWatch = new ResizeObserver(markScrollers);
      Array.prototype.forEach.call(scrollers, function (el) { scrollWatch.observe(el); });
    } else {
      window.addEventListener('resize', markScrollers);
    }
  }

  /* ------------------------------------------------------------------------
     7. The footer's year follows the calendar, and never runs backwards.
     ------------------------------------------------------------------------ */
  var thisYear = new Date().getFullYear();
  Array.prototype.forEach.call(doc.querySelectorAll('[data-year]'), function (el) {
    if (thisYear > parseInt(el.textContent, 10)) el.textContent = String(thisYear);
  });

  /* ------------------------------------------------------------------------
     8. SIGMA sketch (home page). Evaluates one rule of sample.uc1.json from
        github.com/yogeshry/SIGMA_NEW against two displays drawn to scale.
        Geometry is in centimeters; the SVG's user unit is one centimeter.
     ------------------------------------------------------------------------ */
  var figure = doc.querySelector('[data-sigma]');
  if (figure) sigma(figure);

  function sigma(root) {
    function q(name) { return root.querySelector('[data-sg="' + name + '"]'); }

    var svg = q('svg');
    var stage = q('stage');
    var range = q('range');
    if (!svg || !stage || !range || !svg.getScreenCTM || !Math.fround) return;

    /* The rule, as written in the specification. */
    var SPEC = {
      config: { metrics: { distance: { unit: 'cm', tol: 1 }, angle: { unit: 'deg', tol: 2 } } },
      entities: {
        tablet: { type: 'Tablet', ppi: 206, widthpx: 1920, heightpx: 1200 },
        mobile: { type: 'Mobile', ppi: 395, widthpx: 1080, heightpx: 2340 }
      },
      predicate: {
        name: 'sideBySideProximate',
        expr: { AND: [
          { proximate: [{ refs: ['A.eR', 'B.eL'], range: [0, 12] }] },
          { aligned: [{ axis: 'fwd' }, { axis: 'up' }] }
        ] }
      },
      mapping: {
        entities: { A: 'tablet', B: 'mobile' },
        predicate: 'sideBySideProximate',
        mode: 'enter',
        event: 'changeFilterCoupling',
        params: [{ name: 'filterOpacity', stream: 'proximate.distance', map: { in: [0, 12], out: [0, 1, 0.1] } }]
      }
    };

    var ROTATION = 10;                       // degrees the "Rotate the phone" control turns B
    var MAX = parseFloat(range.max);         // farthest distance the phone can be moved to
    var REST = parseFloat(range.getAttribute('value')); // distance the figure starts at

    /* ---- vectors ---- */
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function along(p, d, t) { return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function len(a) { return Math.sqrt(dot(a, a)); }
    function neg(a) { return [-a[0], -a[1], -a[2]]; }
    function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

    /* Shortest distance between segments p1-q1 and p2-q2. */
    function segmentDistance(p1, q1, p2, q2) {
      var d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
      var a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
      var EPS = 1e-12, s, t;
      if (a <= EPS && e <= EPS) {
        s = 0; t = 0;
      } else if (a <= EPS) {
        s = 0; t = clamp01(f / e);
      } else {
        var c = dot(d1, r);
        if (e <= EPS) {
          t = 0; s = clamp01(-c / a);
        } else {
          var b = dot(d1, d2), denom = a * e - b * b;
          s = denom > EPS ? clamp01((b * f - c * e) / denom) : 0;
          t = (b * s + f) / e;
          if (t < 0) { t = 0; s = clamp01(-c / a); }
          else if (t > 1) { t = 1; s = clamp01((b - c) / a); }
        }
      }
      return len(sub(along(p1, d1, s), along(p2, d2, t)));
    }

    function angleBetween(a, b) {
      var cos = dot(a, b) / (len(a) * len(b));
      return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
    }

    /* ---- displays ---- */

    /* Physical size from pixels and pixel density, as the runtime derives it. */
    function physicalSize(entity) {
      return { w: entity.widthpx / entity.ppi * 2.54, h: entity.heightpx / entity.ppi * 2.54 };
    }

    /* A display lying face up on the table, centered at (cx, 0) and turned
       clockwise by `deg`. Local frame as in the runtime: right is toward the
       right edge, fwd toward the top edge, up is the screen normal. */
    function place(size, cx, deg) {
      var t = deg * Math.PI / 180, cos = Math.cos(t), sin = Math.sin(t);
      var right = [cos, -sin, 0], fwd = [sin, cos, 0], up = [0, 0, 1];
      function corner(sx, sy) {
        var hw = sx * size.w / 2, hh = sy * size.h / 2;
        return [cx + hw * right[0] + hh * fwd[0], hw * right[1] + hh * fwd[1], 0];
      }
      var TR = corner(1, 1), TL = corner(-1, 1), BR = corner(1, -1), BL = corner(-1, -1);
      return {
        axes: { right: right, left: neg(right), fwd: fwd, back: neg(fwd), up: up, down: neg(up) },
        features: { eT: [TL, TR], eB: [BR, BL], eL: [BL, TL], eR: [TR, BR] }
      };
    }

    function feature(ref, A, B) {
      var at = ref.indexOf('.');
      return (ref.slice(0, at) === 'A' ? A : B).features[ref.slice(at + 1)];
    }

    /* ---- predicate evaluation ---- */

    var PRIMITIVES = {
      /* Valid when the distance lies inside the range, bounds included. */
      proximate: function (arg, A, B) {
        var a = feature(arg.refs[0], A, B), b = feature(arg.refs[1], A, B);
        var distance = Math.round(segmentDistance(a[0], a[1], b[0], b[1]) * 10) / 10; // to the millimeter
        return { valid: distance >= arg.range[0] && distance <= arg.range[1], streams: { distance: distance } };
      },
      /* Valid when the two displays' axes agree within the angular tolerance. */
      aligned: function (arg, A, B) {
        var angle = angleBetween(A.axes[arg.axis], B.axes[arg.axis]);
        return { valid: Math.abs(angle) <= SPEC.config.metrics.angle.tol, angle: angle, streams: {} };
      }
    };

    /* Walks AND nodes and primitives. Several argument objects inside one
       primitive are an implicit AND, as in the grammar. */
    function evaluate(expr, A, B) {
      var parts = [], streams = {};
      function walk(node) {
        if (node.AND) return node.AND.map(walk).every(Boolean);
        var type = Object.keys(node)[0];
        return node[type].map(function (arg) {
          var result = PRIMITIVES[type](arg, A, B);
          parts.push(result);
          Object.keys(result.streams).forEach(function (key) { streams[type + '.' + key] = result.streams[key]; });
          return result.valid;
        }).every(Boolean);
      }
      return { state: walk(expr), parts: parts, streams: streams };
    }

    /* ---- mapping ---- */

    /* Event messages follow the mapping's mode. */
    function shouldEmit(mode, state) {
      if (mode === 'exit') return !state;
      if (mode === 'toggle') return true;
      return state;
    }

    /* Unity's Mathf.Round sends halves to the even neighbor. */
    function roundHalfEven(x) {
      var floor = Math.floor(x), rest = x - floor;
      if (rest < 0.5) return floor;
      if (rest > 0.5) return floor + 1;
      return floor % 2 === 0 ? floor : floor + 1;
    }

    /* The runtime's parameter transform, in single precision like the C#:
       optional input step, linear map clamped to the range, optional output step. */
    function transform(value, map) {
      var f = Math.fround;
      var input = f(value);
      if (!map) return input;
      if (map.in.length >= 3 && map.in[2] > 0) {
        input = f(roundHalfEven(f(input / f(map.in[2]))) * f(map.in[2]));
      }
      var inMin = f(map.in[0]), inMax = f(map.in[1]), outMin = f(map.out[0]), outMax = f(map.out[1]);
      var span = f(inMax - inMin);
      var t = span !== 0 ? clamp01(f(f(input - inMin) / span)) : 0;
      var output = f(outMin + f(t * f(outMax - outMin)));
      if (map.out.length >= 3 && map.out[2] > 0) {
        output = f(roundHalfEven(f(output / f(map.out[2]))) * f(map.out[2]));
      }
      return output;
    }

    /* ---- drawing ---- */

    var el = {
      phone: q('phone'), phoneRot: q('phone-rot'), phoneFrame: q('phone-frame'),
      ref: q('ref'), refLine: q('ref-line'), angleText: q('angle-text'),
      dimLine: q('dim-line'), dimLabel: q('dim-label'), dimText: q('dim-text'),
      hint: q('hint'), bandLabel: q('band-label'), tabFrame: q('tab-frame'), gridDot: q('dot'),
      state: q('state'), stateCode: q('state-code'), p0: q('p0'), a0: q('a0'), a1: q('a1'),
      out: q('out'), param: q('param'), msgEvent: q('msg-event'), msgParam: q('msg-param'),
      noteLive: q('note-live'), noteIdle: q('note-idle'),
      controls: q('controls'), rotate: q('rotate'), announce: q('announce'), grip: q('grip')
    };
    for (var key in el) { if (!el[key]) return; }

    var pxGroups = root.querySelectorAll('.sg-px');
    var tablet = physicalSize(SPEC.entities[SPEC.mapping.entities.A]);
    var mobile = physicalSize(SPEC.entities[SPEC.mapping.entities.B]);

    var state = { distance: parseFloat(range.value), deg: 0, rotated: false };
    var unit = 0.1;             // centimeters per CSS pixel, set by fit()
    var nudge = 0;              // sideways offset of the axis glyphs on a small stage, set by fit()
    var compact = false;        // whether the phone is drawn too small to hold every label, set by fit()
    var view = { minX: 0, minY: 0, scale: 10, left: 0, top: 0 }; // where the drawing sits in the stage, set by fit()
    var GRIP = { w: 8.6, h: 16.7 };  // the drag handle, in centimeters: the phone and a margin around it
    var lastState = null;
    var lastParam = el.param.textContent;
    var hintShown = true;

    function n(x) { return String(Math.round(x * 1000) / 1000); }
    function px(x) { return Math.round(x * 100) / 100 + 'px'; }

    /* Half the phone's horizontal extent when turned by `deg`. */
    function halfExtent(deg) {
      var t = Math.abs(deg) * Math.PI / 180;
      return mobile.w / 2 * Math.cos(t) + mobile.h / 2 * Math.sin(t);
    }

    function badge(node, text, on) {
      if (node.textContent !== text) node.textContent = text;
      node.classList.toggle('is-on', !!on);
    }

    function render() {
      var cx = state.distance + halfExtent(state.deg);
      var A = place(tablet, -tablet.w / 2, 0);
      var B = place(mobile, cx, state.deg);
      var result = evaluate(SPEC.predicate.expr, A, B);
      var proximate = result.parts[0], fwd = result.parts[1], up = result.parts[2];
      var distance = proximate.streams.distance;
      var cm = distance.toFixed(1);

      /* stage */
      el.phone.setAttribute('transform', 'translate(' + n(cx) + ' 0)');
      el.phoneRot.setAttribute('transform', 'rotate(' + n(state.deg) + ')');
      el.hint.setAttribute('transform', 'translate(' + n(cx) + ' ' + n(mobile.h / 2) + ')');
      var turn = state.deg * Math.PI / 180;       // the reference arrow starts where the turned one does
      el.ref.setAttribute('transform', 'translate(' + n(nudge * Math.cos(turn)) + ' ' + n(nudge * Math.sin(turn)) + ')');
      setHidden(el.ref, state.deg < 0.5);
      el.angleText.textContent = Math.round(fwd.angle) + '°';
      /* The angle is written beside the reference arrow. A small phone has no
         room for it there, so it goes below the phone's right corner, level
         with the distance. (The group it sits in is already moved by the nudge.) */
      el.angleText.setAttribute('x', n(compact ? (halfExtent(state.deg) - nudge * Math.cos(turn)) / unit : 13));
      el.angleText.setAttribute('y', n(compact ? (mobile.h / 2 - nudge * Math.sin(turn)) / unit + 35 : -47));
      el.grip.style.transform =
        'translate(' + px((cx - GRIP.w / 2 - view.minX) * view.scale + view.left) + ',' +
        px((-GRIP.h / 2 - view.minY) * view.scale + view.top) + ') rotate(' + n(state.deg) + 'deg)';

      var y = mobile.h / 2 + 18 * unit, tick = 5 * unit;
      el.dimLine.setAttribute('d',
        'M0 ' + n(y) + 'H' + n(distance) +
        'M0 ' + n(y - tick) + 'V' + n(y + tick) +
        'M' + n(distance) + ' ' + n(y - tick) + 'V' + n(y + tick));
      el.dimLabel.setAttribute('transform', 'translate(' + n(distance / 2) + ' ' + n(y) + ')');
      el.dimText.textContent = cm + ' cm';

      stage.classList.toggle('is-near', proximate.valid);
      stage.classList.toggle('is-aligned', fwd.valid && up.valid);

      /* specification */
      badge(el.p0, cm + ' cm', proximate.valid);
      badge(el.a0, Math.round(fwd.angle) + '°', fwd.valid);
      badge(el.a1, Math.round(up.angle) + '°', up.valid);
      badge(el.state, String(result.state), result.state);
      badge(el.stateCode, String(result.state), result.state);

      /* messages */
      if (result.state) {
        var param = SPEC.mapping.params[0];
        lastParam = transform(result.streams[param.stream], param.map).toFixed(1);
        el.param.textContent = lastParam;
        badge(el.out, lastParam, true);
      } else {
        badge(el.out, '—', false);
      }

      if (result.state !== lastState) {
        var initial = lastState === null;
        lastState = result.state;
        el.msgEvent.classList.toggle('is-stale', !result.state);
        el.msgParam.classList.toggle('is-stale', !result.state);
        setHidden(el.noteLive, !result.state);
        setHidden(el.noteIdle, result.state);
        el.msgEvent.classList.remove('is-fresh');
        if (!initial && shouldEmit(SPEC.mapping.mode, result.state)) {
          void el.msgEvent.offsetWidth; // restart the highlight
          el.msgEvent.classList.add('is-fresh');
        }
      }

      /* the slider that keyboards and screen readers use */
      if (parseFloat(range.value) !== state.distance) range.value = String(state.distance);
      range.setAttribute('aria-valuetext', cm + ' centimeters, predicate ' +
        (result.state ? 'true, filterOpacity ' + lastParam : 'false'));
    }

    /* Fit the scene to the stage. Label rows above and below the displays
       keep a fixed pixel height; the displays take the rest. A wide stage
       centers the scene as first shown, as long as the farthest phone
       position still fits; on a narrow stage the tablet runs off the left
       edge. `size` stands in for the measured box when the page is about
       to print. */
    function fit(size) {
      var box = size || svg.getBoundingClientRect();
      var W = box.width, H = box.height;
      if (!W || !H) return;
      var PAD_TOP = 52, PAD_BOTTOM = 46, PAD_SIDE = 22, TABLET_MIN = 6, COMPACT_BELOW = 76;
      var right = MAX + 2 * halfExtent(ROTATION);
      var full = tablet.w + right;
      var scale = (H - PAD_TOP - PAD_BOTTOM) / mobile.h; // pixels per centimeter
      var minX;
      if ((W - 2 * PAD_SIDE) / scale >= full) {
        var atRest = tablet.w + REST + mobile.w;
        var left = Math.min((W / scale - atRest) / 2, W / scale - full - PAD_SIDE / scale);
        minX = -tablet.w - left;
      } else {
        var shown = (W - PAD_SIDE) / scale - right;
        if (shown < TABLET_MIN) {
          shown = TABLET_MIN;
          scale = (W - PAD_SIDE) / (TABLET_MIN + right);
        }
        minX = -shown;
      }
      var visW = W / scale, visH = H / scale;
      var minY = -visH / 2 - (PAD_TOP - PAD_BOTTOM) / (2 * scale);
      unit = 1 / scale;
      view.minX = minX;
      view.minY = minY;
      view.scale = scale;
      if (!size) {
        var frame = stage.getBoundingClientRect();
        view.left = box.left - frame.left - stage.clientLeft;
        view.top = box.top - frame.top - stage.clientTop;
      }

      svg.setAttribute('viewBox', [n(minX), n(minY), n(visW), n(visH)].join(' '));
      var k = 'scale(' + unit.toFixed(5) + ')';
      for (var i = 0; i < pxGroups.length; i++) pxGroups[i].setAttribute('transform', k);
      el.gridDot.setAttribute('r', n(0.8 * unit));
      el.bandLabel.setAttribute('transform', 'translate(0 ' + n(minY) + ')');
      el.grip.style.width = px(GRIP.w * scale);
      el.grip.style.height = px(GRIP.h * scale);

      /* A small phone has no room for its letter next to the axis glyph:
         drop the letters (the edge labels still name A and B) and move the
         glyphs off the labels’ way. */
      compact = mobile.w * scale < COMPACT_BELOW;
      nudge = compact ? 8 * unit : 0;
      stage.classList.toggle('is-compact', compact);
      el.refLine.setAttribute('d', compact ? 'M0 -9V-46' : 'M0 -9V-56');
      el.angleText.setAttribute('text-anchor', compact ? 'end' : 'start');
      el.tabFrame.setAttribute('transform', 'translate(' + n(Math.max(-tablet.w / 2, minX / 2) + nudge) + ' 0)');
      el.phoneFrame.setAttribute('transform', 'translate(' + n(nudge) + ' 0)');
      render();
    }

    /* ---- interaction ---- */

    function setDistance(cm) {
      if (isNaN(cm)) return;
      var value = Math.min(MAX, Math.max(0, Math.round(cm * 10) / 10));
      if (value === state.distance) return;
      state.distance = value;
      render();
    }

    function dismissHint() {
      if (!hintShown) return;
      hintShown = false;
      setHidden(el.hint, true);
    }

    function pointerCm(event) {
      var m = svg.getScreenCTM();
      return m && m.a ? (event.clientX - m.e) / m.a : 0;
    }

    var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

    /* Calls apply(t) on each frame with eased progress, t from 0 to 1, over
       `duration` milliseconds; where motion is unwelcome it jumps to the end.
       Returns a function that stops it. */
    function tween(duration, apply, done) {
      var frame = 0, start = null;
      function finish() {
        apply(1);
        if (done) done();
      }
      if (reduceMotion.matches || !window.requestAnimationFrame) {
        finish();
        return function () {};
      }
      frame = window.requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        var p = Math.min(1, (now - start) / duration);
        if (p < 1) {
          apply(1 - Math.pow(1 - p, 3));
          frame = window.requestAnimationFrame(step);
        } else {
          finish();
        }
      });
      return function () { window.cancelAnimationFrame(frame); };
    }

    /* Slides the phone to a distance. */
    var stopGlide = function () {};
    function glideTo(cm) {
      var from = state.distance, to = Math.min(MAX, Math.max(0, cm));
      stopGlide();
      stopGlide = tween(220, function (t) { setDistance(t < 1 ? from + (to - from) * t : to); });
    }

    /* Dragging happens on the handle that render() keeps over the phone. */
    var drag = null;
    el.grip.addEventListener('pointerdown', function (event) {
      if (!event.isPrimary || event.button !== 0) return;   // one finger, or the main mouse button
      stopGlide();
      drag = { id: event.pointerId, offset: pointerCm(event) - state.distance, from: state.distance };
      try { el.grip.setPointerCapture(event.pointerId); } catch (err) { /* capture is optional */ }
      stage.classList.add('is-dragging');
      dismissHint();
      event.preventDefault();
    });
    el.grip.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      setDistance(pointerCm(event) - drag.offset);
    });
    function endDrag(event) {
      if (!drag || event.pointerId !== drag.id) return;
      /* The browser cancels a touch that it takes over to scroll or zoom the
         page. That touch was not a drag, so put the phone back. */
      if (event.type === 'pointercancel') setDistance(drag.from);
      drag = null;
      stage.classList.remove('is-dragging');
    }
    el.grip.addEventListener('pointerup', endDrag);
    el.grip.addEventListener('pointercancel', endDrag);
    el.grip.addEventListener('lostpointercapture', endDrag);

    /* A click or tap anywhere else on the table moves the phone there, so
       that nothing in the figure depends on dragging. A press that travels is
       not a click: it may have been an attempt to drag something else. */
    var TAP_SLOP = 6;           // pixels
    var press = null;
    svg.addEventListener('pointerdown', function (event) {
      if (event.isPrimary) press = { x: event.clientX, y: event.clientY };
    });
    svg.addEventListener('click', function (event) {
      var from = press;
      press = null;
      if (!from || Math.abs(event.clientX - from.x) > TAP_SLOP || Math.abs(event.clientY - from.y) > TAP_SLOP) return;
      dismissHint();
      glideTo(pointerCm(event) - halfExtent(state.deg));
    });

    var KEY_STEPS = { ArrowLeft: -0.5, ArrowDown: -0.5, ArrowRight: 0.5, ArrowUp: 0.5, PageDown: -2, PageUp: 2 };
    range.addEventListener('keydown', function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (!Object.prototype.hasOwnProperty.call(KEY_STEPS, event.key)) return;
      event.preventDefault();
      stopGlide();
      dismissHint();
      setDistance(state.distance + KEY_STEPS[event.key]);
    });
    range.addEventListener('input', function () {
      stopGlide();
      dismissHint();
      setDistance(parseFloat(range.value));
    });

    function settleRotation() {
      el.announce.textContent = 'Phone ' + (state.rotated ? 'rotated ' + ROTATION + ' degrees' : 'straight') +
        '. Predicate ' + (lastState ? 'true' : 'false') + '.';
    }
    var stopTurn = function () {};
    el.rotate.addEventListener('click', function () {
      state.rotated = !state.rotated;
      el.rotate.setAttribute('aria-pressed', state.rotated ? 'true' : 'false');
      dismissHint();
      var from = state.deg, to = state.rotated ? ROTATION : 0;
      stopTurn();
      stopTurn = tween(280, function (t) {
        state.deg = t < 1 ? from + (to - from) * t : to;
        render();
      }, settleRotation);
    });

    /* On paper the drawing takes the shape that the print stylesheet gives
       it (.is-live .sigma__svg), so it is fitted to that shape while printing. */
    var PRINT_BOX = { width: 690, height: 300 };
    var printing = false;
    window.addEventListener('beforeprint', function () {
      printing = true;
      fit(PRINT_BOX);
    });
    window.addEventListener('afterprint', function () {
      printing = false;
      fit();
    });
    function refit() { if (!printing) fit(); }

    /* ---- start ---- */
    root.classList.add('is-live');
    show(range);
    show(el.controls);
    show(el.hint);
    show(el.grip);
    show(doc.querySelector('[data-sg-intro]'));
    el.msgEvent.addEventListener('animationend', function () { el.msgEvent.classList.remove('is-fresh'); });
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(refit).observe(svg);
    else window.addEventListener('resize', refit);
  }
})();
