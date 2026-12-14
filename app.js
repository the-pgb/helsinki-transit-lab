// Helsinki Transit Lab: all the page's code.
//
// This was rebuilt from a minified bundle (Linear PAU-14), so most names are
// still single letters. Section notes below mark the main parts. Rename
// things gradually as you work on them, and check every view after changes.
//
// Route data lives in routes.js. The live MQTT library lives in vendor/.
(() => {
  "use strict";
  const HFP_TOPIC = "/hfp/v2/journey/ongoing/vp/#";
  // PAU-15: honour the system "reduce motion" setting in canvas animations.
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // Route geometry (routes.js) and map projection.
  const t = window.HTL_ROUTES,
    e = 1162,
    i = 918,
    n = (111320 * Math.cos((60.2 * Math.PI) / 180)) / 20,
    a = 5566,
    s = (t, e) => [(t - 24.78) * n, (60.3 - e) * a];
  const l =
    ((o = 20261116),
    function () {
      o = (1831565813 + (o |= 0)) | 0;
      let t = Math.imul(o ^ (o >>> 15), 1 | o);
      return (
        (t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t),
        ((t ^ (t >>> 14)) >>> 0) / 4294967296
      );
    });
  var o;
  const r = (t, e, i) => (t < e ? e : t > i ? i : t),
    d = (t) => String(t).padStart(2, "0"),
    c = {
      tram: {
        label: "Tram",
        speed: 0.25,
        gap: 22,
        dwell: 12,
        spacing: 35,
        light: "#00985f",
        trail: "47,230,160",
        head: "#7dffd0",
      },
      bus: {
        label: "Bus",
        speed: 0.38,
        gap: 28,
        dwell: 15,
        spacing: 75,
        light: "#007ac9",
        trail: "76,180,255",
        head: "#a6dcff",
      },
      metro: {
        label: "Metro",
        speed: 0.9,
        gap: 60,
        dwell: 25,
        spacing: 60,
        light: "#ff6319",
        trail: "255,138,76",
        head: "#ffc09c",
      },
      train: {
        label: "Train",
        speed: 1,
        gap: 110,
        dwell: 35,
        spacing: 120,
        light: "#8c4799",
        trail: "200,120,230",
        head: "#ecc6f7",
      },
      ferry: {
        label: "Ferry",
        speed: 0.3,
        gap: 1e6,
        dwell: 0,
        spacing: 100,
        light: "#00b9e4",
        trail: "60,210,240",
        head: "#b6f2ff",
      },
    },
    h = Object.keys(c),
    u = [];
  function m(t, e, i, n) {
    const a = [0];
    for (let t = 1; t < i.length; t++)
      a.push(
        a[t - 1] + Math.hypot(i[t][0] - i[t - 1][0], i[t][1] - i[t - 1][1]),
      );
    const s = c[e],
      l = a[a.length - 1],
      o = Math.min(s.gap, l),
      r = o / s.speed;
    u.push({
      i: u.length,
      name: t,
      mode: e,
      desc: n,
      pts: i,
      cum: a,
      len: l,
      speed: s.speed,
      gapStop: o,
      dwellBase: s.dwell,
      sched: ((s.speed * r) / (r + s.dwell)) * 0.97,
      veh: [],
      ideal: 0,
    });
  }
  for (const e of t) {
    const t = [];
    let i = 0,
      n = 0;
    for (let a = 0; a < e.p.length; a += 2)
      ((i += e.p[a]), (n += e.p[a + 1]), t.push([i / 2, n / 2]));
    t.length > 1 && m(e.n, e.m, t, e.d);
  }
  const p = new Map();
  function f(t, e) {
    if (!e) return -1;
    let i = p.get(t + "|" + e);
    return (
      null == i &&
        e.length > 1 &&
        /[A-Za-z]$/.test(e) &&
        (i = p.get(t + "|" + e.slice(0, -1))),
      null == i ? -1 : i
    );
  }
  function k(t, e, i) {
    let n = 1e18,
      a = 0;
    const s = t.pts,
      l = t.cum;
    for (let t = 1; t < s.length; t++) {
      const o = s[t - 1][0],
        d = s[t - 1][1],
        c = s[t][0] - o,
        h = s[t][1] - d,
        u = r(((e - o) * c + (i - d) * h) / (c * c + h * h || 1), 0, 1),
        m = o + c * u - e,
        p = d + h * u - i,
        f = m * m + p * p;
      f < n && ((n = f), (a = l[t - 1] + (l[t] - l[t - 1]) * u));
    }
    return { s: a, d: Math.sqrt(n) };
  }
  u.forEach((t) => p.set(t.mode + "|" + t.name, t.i));
  const g = [];
  let b = 0;
  const v = [];
  let y = 0;
  function M() {
    return v.length && y - v[0].at > 3900
      ? v.shift().i
      : b < 8e3
        ? b++
        : v.length
          ? v.shift().i
          : -1;
  }
  const w = [],
    x = [];
  let T = 0,
    K = -1 / 0;
  function L() {
    y >= T &&
      (!(function () {
        const t = new Float32Array(4 * b);
        for (let e = 0; e < b; e++) {
          const i = g[e],
            n = 4 * e;
          i && i.alive
            ? ((t[n] = i.x),
              (t[n + 1] = i.y),
              (t[n + 2] = i.li >= 0 ? (i.s + 1) * i.dir : 0),
              (t[n + 3] = i.delay))
            : (t[n] = NaN);
        }
        (w.push(t), x.push(y), w.length > 720 && (w.shift(), x.shift()));
      })(),
      (T = y + 5));
  }
  function S(t) {
    let e = 0,
      i = x.length - 1;
    if (i < 0) return -1;
    if (t <= x[0]) return 0;
    for (; e < i;) {
      const n = (e + i + 1) >> 1;
      x[n] <= t ? (e = n) : (i = n - 1);
    }
    return e;
  }
  function P() {
    (void 0 !== yt && yt.reset(),
      (g.length = 0),
      (b = 0),
      (v.length = 0),
      (w.length = 0),
      (x.length = 0),
      (T = 0),
      (K = -1 / 0));
  }
  function I(t, e, i) {
    const n = t.cum;
    let a = 0,
      s = n.length - 1;
    for (; s - a > 1;) {
      const t = (a + s) >> 1;
      n[t] <= e ? (a = t) : (s = t);
    }
    const l = t.pts[a],
      o = t.pts[s],
      r = o[0] - l[0],
      d = o[1] - l[1],
      c = Math.hypot(r, d) || 1,
      h = (e - n[a]) / (n[s] - n[a] || 1),
      u = 1.6 * i;
    return [l[0] + r * h - (d / c) * u, l[1] + d * h + (r / c) * u];
  }
  const E = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Helsinki",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: !1,
    }),
    H = (t) => E.format(new Date(1e3 * t)),
    $ = (t) => H(t).slice(0, 5);
  function C(t) {
    if (t > -60 && t < 60) return "on time";
    const e = Math.abs(t),
      i = Math.floor(e / 60) + ":" + d(Math.floor(e % 60));
    return t > 0 ? "+" + i + " late" : i + " early";
  }
  // ---- Simulation source: made-up vehicles when the live feed is unavailable
  const R = {
      V: [],
      incidents: [],
      nextInc: 0,
      start() {
        (P(), (this.V = []), (this.incidents = []));
        const t = Date.now();
        ((y =
          t / 1e3 -
          (function (t) {
            const [e, i, n] = E.format(new Date(t)).split(":").map(Number);
            return (e % 24) * 3600 + 60 * i + n;
          })(t) +
          27e3),
          (this.nextInc = y + 60),
          (T = y));
        for (const t of u) {
          t.veh = [];
          const e = c[t.mode],
            i = r(Math.round(t.len / e.spacing), 2, 40);
          t.ideal = (2 * t.len) / i;
          for (let e = 0; e < i; e++) {
            const n = ((e + 0.5 * l()) / i) * 2 * t.len,
              a = n < t.len ? 1 : -1,
              s = n < t.len ? n : 2 * t.len - n,
              o = t.gapStop,
              r = M(),
              c = {
                i: r,
                li: t.i,
                name: t.name,
                mode: t.mode,
                label: t.name + "·" + d(e + 1),
                k: e,
                s: s,
                dir: a,
                next:
                  a > 0
                    ? (Math.floor(s / o) + 1) * o
                    : (Math.ceil(s / o) - 1) * o,
                dwell: 0,
                lay: 0,
                delay: 150 * l() - 30,
                noise: 0.9 + 0.2 * l(),
                gap: t.ideal,
                x: 0,
                y: 0,
                alive: !0,
              };
            ((g[r] = c), this.V.push(c), t.veh.push(c), this.place(c));
          }
        }
        for (let t = 0; t < 3600; t++) this.step(0.5);
      },
      stop() {},
      tick(t) {
        let e = t * j.speed;
        for (; e > 0;) {
          const t = Math.min(0.5, e);
          (this.step(t), (e -= t));
        }
      },
      incFactor(t, e) {
        for (const i of this.incidents)
          if (i.li === t && y >= i.start && y < i.end && e >= i.a && e <= i.b)
            return i.f;
        return 1;
      },
      place(t) {
        const e = u[t.li],
          i = e.cum;
        let n = 0,
          a = i.length - 1;
        for (; a - n > 1;) {
          const e = (n + a) >> 1;
          i[e] <= t.s ? (n = e) : (a = e);
        }
        const s = e.pts[n],
          l = e.pts[a],
          o = l[0] - s[0],
          r = l[1] - s[1],
          d = Math.hypot(o, r) || 1,
          c = (t.s - i[n]) / (i[a] - i[n] || 1),
          h = 1.6 * t.dir;
        ((t.x = s[0] + o * c - (r / d) * h),
          (t.y = s[1] + r * c + (o / d) * h));
      },
      headways() {
        for (const t of u) {
          const e = [],
            i = [];
          for (const n of t.veh) n.lay > 0 || (n.dir > 0 ? e : i).push(n);
          (e.sort((t, e) => t.s - e.s), i.sort((t, e) => e.s - t.s));
          for (let i = 0; i < e.length; i++)
            e[i].gap = i < e.length - 1 ? e[i + 1].s - e[i].s : t.ideal;
          for (let e = 0; e < i.length; e++)
            i[e].gap = e < i.length - 1 ? i[e].s - i[e + 1].s : t.ideal;
        }
      },
      step(t) {
        if (((y += t), y >= this.nextInc)) {
          const t = u.filter((t) => "bus" === t.mode || "tram" === t.mode),
            e = t[Math.floor(l() * t.length)],
            i = l() * Math.max(1, e.len - 90);
          (this.incidents.push({
            li: e.i,
            a: i,
            b: i + 60 + 40 * l(),
            f: 0.22 + 0.15 * l(),
            start: y,
            end: y + 360 + 540 * l(),
            kind: [
              "Roadworks",
              "Heavy traffic",
              "Signal fault",
              "Vehicle breakdown",
            ][Math.floor(4 * l())],
          }),
            (this.nextInc = y + 200 + 320 * l()),
            this.incidents.length > 40 && this.incidents.shift());
        }
        this.headways();
        for (const e of this.V) {
          const i = u[e.li];
          if (e.lay > 0) {
            ((e.lay = Math.max(0, e.lay - t)),
              (e.delay = Math.max(-30, e.delay - 1.3 * t)));
            continue;
          }
          if (e.dwell > 0) {
            ((e.dwell -= t), (e.delay += t));
            continue;
          }
          e.noise = r(e.noise + 0.06 * (l() - 0.5) * t, 0.8, 1.15);
          const n = i.speed * e.noise * this.incFactor(e.li, e.s) * t;
          if (
            ((e.s += n * e.dir),
            (e.delay = r(e.delay + t - n / i.sched, -120, 1800)),
            (e.dir > 0 && e.s >= e.next) || (e.dir < 0 && e.s <= e.next))
          ) {
            const t = r(e.gap / i.ideal, 0.3, 2.2);
            ((e.dwell = i.dwellBase * (0.75 + 0.25 * t) * (0.7 + 0.6 * l())),
              (e.next += i.gapStop * e.dir));
          }
          (e.s >= i.len
            ? ((e.s = i.len),
              (e.dir = -1),
              (e.lay = 60 + 120 * l()),
              (e.next = i.len - i.gapStop))
            : e.s <= 0 &&
              ((e.s = 0),
              (e.dir = 1),
              (e.lay = 60 + 120 * l()),
              (e.next = i.gapStop)),
            this.place(e));
        }
        (L(), yt.tick());
      },
    },
    B = {
      bus: "bus",
      ubus: "bus",
      robot: "bus",
      tram: "tram",
      metro: "metro",
      train: "train",
      ferry: "ferry",
    },
    // ---- Live source: HSL high-frequency positioning feed over MQTT
    A = {
      client: null,
      pending: new Map(),
      byKey: new Map(),
      gotFirst: !1,
      lastExpire: 0,
      msgs: 0,
      firstAt: 0,
      backfilled: !1,
      quickFilled: !1,
      lineFlip: new Map(),
      lastCal: 0,
      loadLib: () =>
        window.mqtt
          ? Promise.resolve()
          : new Promise((t, e) => {
              const i = document.createElement("script");
              ((i.src = "vendor/mqtt.min.js"),
                (i.onload = t),
                (i.onerror = () =>
                  e(new Error("Could not load the MQTT library"))),
                document.head.appendChild(i));
            }),
      start(t) {
        (P(),
          this.pending.clear(),
          this.byKey.clear(),
          (this.gotFirst = !1),
          (this.msgs = 0),
          (this.backfilled = !1),
          (this.quickFilled = !1),
          this.lineFlip.clear(),
          (this.lastCal = 0),
          (y = Date.now() / 1e3),
          (T = y));
        let e = !1;
        const i = (i) => {
            e || this.gotFirst || ((e = !0), this.stop(), t(i));
          },
          n = setTimeout(() => i("No data from the HSL feed"), 12e3);
        this.loadLib()
          .then(() => {
            if (e) return;
            let t;
            try {
              t = window.mqtt.connect("wss://mqtt.hsl.fi:443/", {
                connectTimeout: 9e3,
                reconnectPeriod: 4e3,
                keepalive: 30,
              });
            } catch (t) {
              return void i("Live connection blocked here");
            }
            ((this.client = t),
              t.on("connect", () => {
                // Stay quiet while the tab is hidden (PAU-11).
                document.hidden || t.subscribe(HFP_TOPIC);
                this.lastMsg = Date.now();
              }),
              t.on("error", () => i("Live connection blocked here")),
              t.on("message", (t, e) => {
                (this.gotFirst ||
                  ((this.gotFirst = !0),
                  (this.firstAt = Date.now() / 1e3),
                  (K = this.firstAt),
                  clearTimeout(n)),
                  this.msgs++,
                  (this.lastMsg = Date.now()));
                const i = t.split("/"),
                  a = B[i[6]];
                if (!a) return;
                let s;
                try {
                  s = JSON.parse(e).VP;
                } catch (t) {
                  return;
                }
                s &&
                  null != s.lat &&
                  null != s.long &&
                  this.pending.set(i[7] + "/" + i[8], {
                    mode: a,
                    desi: s.desi || "",
                    dir: s.dir,
                    lat: s.lat,
                    lon: s.long,
                    dl: s.dl || 0,
                    veh: +i[8],
                    eol: "EOL" === i[13],
                  });
              }));
          })
          .catch((t) => i(t.message));
      },
      stop() {
        if (this.client) {
          try {
            this.client.end(!0);
          } catch (t) {}
          this.client = null;
        }
      },
      tick(t) {
        if (((y = Date.now() / 1e3), this.pending.size)) {
          for (const [n, a] of this.pending) {
            const [l, o] = s(a.lon, a.lat);
            let r = this.byKey.get(n);
            if (l < -60 || o < -60 || l > e + 60 || o > i + 60) {
              r && this.kill(r);
              continue;
            }
            if (!r) {
              const e = M();
              if (e < 0) continue;
              ((r = {
                i: e,
                key: n,
                alive: !0,
                x: l,
                y: o,
                fx: l,
                fy: o,
                tx: l,
                ty: o,
                t0: t,
                lay: !1,
                name: "",
                li: -1,
                s: 0,
              }),
                (g[e] = r),
                this.byKey.set(n, r));
            }
            (r.name === a.desi && r.mode === a.mode) ||
              ((r.name = a.desi),
              (r.mode = a.mode),
              (r.li = f(a.mode, a.desi)),
              (r.label = a.desi + "·" + a.veh));
            const d = Math.hypot(l - r.x, o - r.y) > 30;
            if (
              ((r.fx = d ? l : r.x),
              (r.fy = d ? o : r.y),
              (r.tx = l),
              (r.ty = o),
              (r.t0 = t),
              (r.delay = -a.dl),
              (r.dir =
                ("2" === a.dir ? -1 : 1) * (this.lineFlip.get(r.li) || 1)),
              (r.lay = a.eol),
              (r.seen = y),
              r.li >= 0)
            ) {
              const t = k(u[r.li], l, o);
              ((r.s = t.s), t.d > 40 && (r.li = -1));
            }
            r.li >= 0 &&
              (void 0 === r.s0 || r.li0 !== r.li) &&
              ((r.s0 = r.s), (r.li0 = r.li));
          }
          this.pending.clear();
        }
        for (let e = 0; e < b; e++) {
          const i = g[e];
          if (!i || !i.alive || void 0 === i.fx) continue;
          const n = r((t - i.t0) / 1e3, 0, 1);
          ((i.x = i.fx + (i.tx - i.fx) * n), (i.y = i.fy + (i.ty - i.fy) * n));
        }
        if (y - this.lastExpire > 2) {
          this.lastExpire = y;
          for (const t of this.byKey.values()) y - t.seen > 90 && this.kill(t);
        }
        (L(),
          yt.tick(),
          !this.quickFilled &&
            this.gotFirst &&
            y - this.firstAt > 3 &&
            ((this.quickFilled = !0), this.backfill(!1)),
          !this.backfilled && this.gotFirst && y - this.firstAt > 12
            ? this.backfill(!0)
            : this.backfilled && y - this.lastCal > 30 && this.calibrate());
      },
      calibrate() {
        this.lastCal = y;
        const t = new Map();
        for (const e of this.byKey.values()) {
          if (e.li < 0 || e.li0 !== e.li) continue;
          const i = e.s - e.s0;
          if (Math.abs(i) < 0.8) continue;
          const n = e.dir * (this.lineFlip.get(e.li) || 1),
            a = t.get(e.li) || [0, 0];
          (a[Math.sign(i) === n ? 0 : 1]++, t.set(e.li, a));
        }
        for (const [e, [i, n]] of t) {
          const t = n > i ? -1 : 1;
          if (t !== (this.lineFlip.get(e) || 1)) {
            this.lineFlip.set(e, t);
            for (const t of this.byKey.values()) t.li === e && (t.dir = -t.dir);
          }
        }
        for (const t of this.byKey.values())
          t.li >= 0 && ((t.s0b = t.s0), (t.s0 = t.s), (t.li0 = t.li));
      },
      backfill(t) {
        for (
          t && ((this.backfilled = !0), this.calibrate());
          w.length && w[0].traced;
        )
          (w.shift(), x.shift());
        const e = x.length ? x[0] : y,
          i = b,
          n = [];
        for (let t = y - 480; t < e - 2; t += 5) {
          const e = new Float32Array(4 * i).fill(NaN);
          e.traced = !0;
          for (const n of this.byKey.values()) {
            if (n.li < 0 || !n.alive || n.i >= i) continue;
            const a = u[n.li],
              s = void 0 !== n.s0b ? n.s - n.s0b : 0,
              l = Math.abs(s) > 0.8 ? Math.sign(s) : n.dir,
              o = n.s - l * a.sched * (y - t);
            if (o < 0 || o > a.len) continue;
            const [r, d] = I(a, o, l),
              c = 4 * n.i;
            ((e[c] = r),
              (e[c + 1] = d),
              (e[c + 2] = (o + 1) * l),
              (e[c + 3] = n.delay));
          }
          n.push([t, e]);
        }
        for (
          w.unshift(...n.map((t) => t[1])), x.unshift(...n.map((t) => t[0]));
          w.length > 720;
        )
          (w.shift(), x.shift());
      },
      kill(t) {
        ((t.alive = !1), this.byKey.delete(t.key), v.push({ i: t.i, at: y }));
      },
    },
    j = { live: !0, cursorT: 0, speed: 10, sel: null, source: "sim" },
    F = [],
    N = { t: 0, live: !0, snapIdx: -1, veh: [] };
  const V = (t) => N.veh.find((e) => e.i === t),
    W = document.getElementById("map"),
    O = W.getContext("2d"),
    D = document.getElementById("mapwrap"),
    q = { s: 1, x: 0, y: 0, fit: 1 };
  let J = 1,
    _ = 1,
    Y = 1,
    z = null;
  function U() {
    const t = D.getBoundingClientRect();
    ((J = Math.max(1, t.width)),
      (_ = Math.max(1, t.height)),
      (Y = Math.min(2, window.devicePixelRatio || 1)),
      (W.width = Math.round(J * Y)),
      (W.height = Math.round(_ * Y)),
      X());
  }
  function X() {
    const t = Math.min(J / e, _ / i);
    ((q.fit = t),
      (q.s = t),
      (q.x = (J - e * t) / 2),
      (q.y = (_ - i * t) / 2),
      (z = null));
  }
  function G(t, e, i) {
    ((i = r(i, 0.8 * q.fit, 16 * q.fit)),
      (z = {
        t0: performance.now(),
        from: { s: q.s, x: q.x, y: q.y },
        to: { s: i, x: J / 2 - t * i, y: _ / 2 - e * i },
      }));
  }
  function Q(t, e, i) {
    const n = r(q.s * i, 0.8 * q.fit, 16 * q.fit);
    ((q.x = t - (t - q.x) * (n / q.s)),
      (q.y = e - (e - q.y) * (n / q.s)),
      (q.s = n),
      (z = null));
  }
  function Z(t) {
    const e = t.skin;
    (O.setTransform(Y, 0, 0, Y, 0, 0),
      (O.globalCompositeOperation = "source-over"),
      (O.globalAlpha = 1),
      (O.fillStyle = e.sea),
      O.fillRect(0, 0, J, _),
      (function (t) {
        if (!at.on || !t.tiles) return;
        const e = 20 / q.s,
          i = r(
            Math.round(
              Math.log2((156543.03 * Math.cos(60.2 * st)) / e) + (nt ? 0 : 0.3),
            ),
            9,
            nt ? 18 : 19,
          ),
          l = -q.x / q.s / n + 24.78,
          o = (J - q.x) / q.s / n + 24.78,
          d = 60.3 - -q.y / q.s / a,
          c = 60.3 - (_ - q.y) / q.s / a,
          h = Math.floor(rt(l, i)),
          u = Math.floor(rt(o, i)),
          m = Math.floor(dt(d, i)),
          p = Math.floor(dt(c, i));
        if ((u - h + 1) * (p - m + 1) > 140) return;
        ((O.globalAlpha = t.tileAlpha),
          (O.imageSmoothingEnabled = !0),
          !nt && t.osmFilter && (O.filter = t.osmFilter));
        for (let e = h; e <= u; e++)
          for (let n = m; n <= p; n++) {
            const a = ct(t.tiles, i, e, n);
            if (!a.ok) continue;
            const [l, o] = s(lt(e, i), ot(n, i)),
              [r, d] = s(lt(e + 1, i), ot(n + 1, i)),
              c = tt(l),
              h = et(o);
            O.drawImage(
              a.img,
              Math.floor(c),
              Math.floor(h),
              Math.ceil(tt(r) - c) + 1,
              Math.ceil(et(d) - h) + 1,
            );
          }
        ((O.globalAlpha = 1), (O.filter = "none"));
      })(e),
      O.setTransform(Y * q.s, 0, 0, Y * q.s, Y * q.x, Y * q.y),
      (O.lineJoin = "round"),
      (O.lineCap = "round"));
    for (const i of u) {
      const n = t.routeStyle ? t.routeStyle(i) : null;
      (O.beginPath(), O.moveTo(i.pts[0][0], i.pts[0][1]));
      for (let t = 1; t < i.pts.length; t++) O.lineTo(i.pts[t][0], i.pts[t][1]);
      ("ferry" !== i.mode || n || O.setLineDash([3 / q.s, 4 / q.s]),
        (O.strokeStyle = n ? n.c : e.route),
        (O.lineWidth =
          (n ? n.w : "metro" === i.mode || "train" === i.mode ? 1.8 : 1) / q.s),
        O.stroke(),
        O.setLineDash([]));
    }
    O.setTransform(Y, 0, 0, Y, 0, 0);
  }
  new ResizeObserver(U).observe(D);
  const tt = (t) => t * q.s + q.x,
    et = (t) => t * q.s + q.y,
    it = "cb1_59zn_1_808a6dcd68d95b9a21c57fd9",
    nt = !!it && !it.startsWith("PASTE_"),
    at = { on: !1, cache: new Map(), loads: 0, errors: 0, warned: !1 };
  try {
    at.on = "1" === localStorage.getItem("htl_basemap");
  } catch (t) {}
  const st = Math.PI / 180,
    lt = (t, e) => (t / Math.pow(2, e)) * 360 - 180,
    ot = (t, e) => {
      const i = Math.PI * (1 - (2 * t) / Math.pow(2, e));
      return Math.atan(Math.sinh(i)) / st;
    },
    rt = (t, e) => ((t + 180) / 360) * Math.pow(2, e),
    dt = (t, e) => {
      const i = t * st;
      return (
        ((1 - Math.log(Math.tan(i) + 1 / Math.cos(i)) / Math.PI) / 2) *
        Math.pow(2, e)
      );
    };
  // ---- Map tiles: CARTO basemap, or OpenStreetMap when there is no key
  function ct(t, e, i, n) {
    const a = nt
      ? `https://basemaps.cartocdn.com/rastertiles/${t}/${e}/${i}/${n}${Y > 1 ? "@2x" : ""}.png?key=${encodeURIComponent(it)}`
      : `https://tile.openstreetmap.org/${e}/${i}/${n}.png`;
    let s = at.cache.get(a);
    if (
      !s &&
      ((s = { img: new Image(), ok: !1 }),
      (s.img.onload = () => {
        ((s.ok = !0), at.loads++);
      }),
      (s.img.onerror = () => {
        (at.errors++,
          !at.warned &&
            at.errors > 6 &&
            0 === at.loads &&
            ((at.warned = !0),
            Rt(
              "The street map couldn't load here. It works in the downloaded file.",
              7e3,
            )));
      }),
      (s.img.src = a),
      at.cache.set(a, s),
      at.cache.size > 600)
    ) {
      const t = at.cache.keys().next().value;
      at.cache.delete(t);
    }
    return s;
  }
  const ht = () => r(2.4 * q.s, 1.6, 5.5),
    ut = [],
    mt = (t) => ut.push(t),
    pt = {
      cam: q,
      state: j,
      lines: u,
      modes: c,
      snaps: w,
      snapT: x,
      F: 4,
      findSnap: S,
      fmtDelay: C,
      fmtClock: H,
      fmtHM: $,
      sx: tt,
      sy: et,
      dotR: ht,
      wrap: D,
      flyTo: G,
      focusVehicle(t) {
        j.sel = t;
        const e = V(t);
        e && G(e.x, e.y, Math.max(q.s, 4 * q.fit));
      },
    },
    ft = (t, e) =>
      `<span class="pill" style="background:${(c[t] || c.bus).light}">${e || "?"}</span>`,
    kt = (t) => (c[t] || { label: t }).label,
    gt = (t) => t > -60 && t < 180;
  const bt = ["bus", "tram", "metro", "train", "ferry"],
    vt = [...u].sort(
      (t, e) =>
        bt.indexOf(t.mode) - bt.indexOf(e.mode) ||
        t.name.localeCompare(e.name, "en", { numeric: !0 }),
    ),
    yt = {
      rows: new Map(),
      next: 0,
      rounds: 0,
      reset() {
        (this.rows.clear(), (this.next = 0), (this.rounds = 0));
      },
      tick() {
        if (!b) return;
        if ((this.next || (this.next = y + 20), y < this.next)) return;
        ((this.next = y + 120), this.rounds++);
        const t = new Map();
        for (let e = 0; e < b; e++) {
          const i = g[e];
          if (!i || !i.alive || i.lay || i.li < 0) continue;
          const n = t.get(i.li) || [0, 0];
          (n[0]++, gt(i.delay) && n[1]++, t.set(i.li, n));
        }
        for (const [e, [i, n]] of t) {
          if (i < 2) continue;
          const t = n / i,
            a = t >= 0.8 ? "W" : t >= 0.6 ? "D" : "L",
            s = this.rows.get(e) || {
              li: e,
              p: 0,
              pts: 0,
              pctSum: 0,
              form: [],
            };
          (s.p++,
            (s.pts += "W" === a ? 3 : "D" === a ? 1 : 0),
            (s.pctSum += t),
            s.form.push(a),
            s.form.length > 5 && s.form.shift(),
            this.rows.set(e, s));
        }
      },
      table() {
        return [...this.rows.values()]
          .filter((t) => t.p >= Math.min(3, this.rounds))
          .sort(
            (t, e) =>
              e.pts / e.p - t.pts / t.p ||
              e.pctSum / e.p - t.pctSum / t.p ||
              e.p - t.p,
          );
      },
    };
  function Mt(t) {
    const e = new Map();
    for (const i of t.veh) {
      if (i.lay || i.li < 0) continue;
      const t = u[i.li];
      if (i.s < 8 || i.s > t.len - 8) continue;
      const n = 2 * i.li + (i.dir > 0 ? 1 : 0);
      (e.has(n) || e.set(n, []), e.get(n).push(i));
    }
    const i = [];
    for (const t of e.values()) {
      t.sort((t, e) => t.s - e.s);
      for (let e = 0; e < t.length - 1; e++) {
        const n = t[e + 1].s - t[e].s;
        if (n < 10) {
          const a = t[e].dir > 0 ? t[e + 1] : t[e],
            s = a === t[e] ? t[e + 1] : t[e];
          i.push({ lead: a, tail: s, gap: n, li: a.li });
        }
      }
    }
    return i.sort((t, e) => t.gap - e.gap);
  }
  (mt({
    // ---- View: Control room
    id: "control",
    name: "Control room",
    group: "Data",
    panel: !0,
    wide: !0,
    skin: {
      sea: "#0a0f15",
      route: "rgba(140,170,200,0.14)",
      tiles: "dark_all",
      tileAlpha: 0.9,
      osmFilter:
        "invert(1) hue-rotate(180deg) brightness(0.7) contrast(0.9) saturate(0.5)",
      css: {
        bg: "#0a0f15",
        panel: "#0e141b",
        text: "#cfd8e1",
        muted: "#7d8d9c",
        line: "#1c2732",
        accent: "#3fa9ff",
        chip: "#141d27",
      },
    },
    hiLine: -1,
    hiUntil: 0,
    len: null,
    mount(t) {
      ((t.innerHTML =
        '<div class="ph">Control room</div><div class="psub" id="crSum">Waiting for vehicles.</div>\n    <div id="selbox"></div>\n    <h3>Network clock</h3><div class="note">Each spoke is one line, grouped by mode. Longer means more vehicles running. Colour is its average delay. Tap a spoke to find the line.</div>\n    <div class="clockwrap"><canvas id="clockCv" class="clockcv" aria-label="Network clock: one spoke per line"></canvas><div class="clocktip" id="clockTip"></div></div>\n    <div class="legend"><span><i style="background:#3fb68b"></i>on time</span><span><i style="background:#f2b134"></i>2+ min late</span><span><i style="background:#ff5a5f"></i>5+ min late</span></div>\n    <h3>Delay ridgelines</h3><div class="note">How delays are spread in each mode right now. A tall peak at "on time" is good. A long tail to the right means some vehicles are badly late.</div>\n    <canvas id="ridgeCv" class="ridgecv" aria-label="Ridgeline chart of delays by mode"></canvas>\n    <h3>Punctuality league</h3><div class="note">Every 2 minutes each line plays a round. 80% or more of its vehicles on time is a win (3 pts), 60 to 80% a draw (1), less is a loss. Ranked by points per round (PPR), so lines that start later aren\'t punished.</div>\n    <div id="league"></div>'),
        (this.len = new Float32Array(vt.length)));
      const e = t.querySelector("#clockCv"),
        i = t.querySelector("#clockTip"),
        n = (t) => {
          const i = e.getBoundingClientRect(),
            n = t.clientX - i.left - i.width / 2,
            a = t.clientY - i.top - i.height / 2,
            s = Math.hypot(n, a);
          if (s < 0.16 * i.width || s > 0.5 * i.width) return -1;
          let l = Math.atan2(a, n) + Math.PI / 2;
          return (
            l < 0 && (l += 2 * Math.PI),
            Math.floor((l / (2 * Math.PI)) * vt.length) % vt.length
          );
        };
      ((e.onmousemove = (t) => {
        const a = n(t);
        if (a < 0) return ((i.style.display = "none"), void (this.hover = -1));
        this.hover = a;
        const s = vt[a],
          l = this.stats && this.stats.get(s.i);
        ((i.innerHTML = `${ft(s.mode, s.name)}<b>${kt(s.mode)} ${s.name}</b><br><span class="m">${l ? `${l.n} running · average ${C(l.avg)}` : "none running now"}</span>`),
          (i.style.display = "block"));
        const o = e.getBoundingClientRect();
        ((i.style.left =
          Math.min(t.clientX - o.left + 12, o.width - 180) + "px"),
          (i.style.top = t.clientY - o.top + 12 + "px"));
      }),
        (e.onmouseleave = () => {
          ((i.style.display = "none"), (this.hover = -1));
        }),
        (e.onclick = (t) => {
          const e = n(t);
          if (e < 0) return;
          const i = vt[e];
          ((this.hiLine = i.i), (this.hiUntil = performance.now() + 6e3));
          let a = 1e9,
            s = 1e9,
            l = -1e9,
            o = -1e9;
          (i.pts.forEach((t) => {
            ((a = Math.min(a, t[0])),
              (s = Math.min(s, t[1])),
              (l = Math.max(l, t[0])),
              (o = Math.max(o, t[1])));
          }),
            G(
              (a + l) / 2,
              (s + o) / 2,
              Math.min(J / (l - a + 80), _ / (o - s + 80)),
            ));
        }),
        (t.onclick = (t) => {
          const e = t.target.closest("[data-l]");
          if (e) {
            const t = u[+e.dataset.l];
            ((this.hiLine = t.i), (this.hiUntil = performance.now() + 6e3));
            const i = t.pts[Math.floor(t.pts.length / 2)];
            G(i[0], i[1], 2.5 * q.fit);
          }
        }));
    },
    routeStyle(t) {
      return t.i === this.hiLine && performance.now() < this.hiUntil
        ? { c: "#ffffff", w: 3.5 }
        : null;
    },
    update(t) {
      const e = (t) => document.getElementById(t);
      if (!e("crSum")) return;
      const i = new Map();
      let n = 0,
        a = 0,
        s = 0;
      const l = {};
      bt.forEach((t) => (l[t] = []));
      for (const e of t.veh)
        if (
          !e.lay &&
          (n++,
          (s += e.delay),
          gt(e.delay) && a++,
          (l[e.mode] || (l[e.mode] = [])).push(e.delay),
          e.li >= 0)
        ) {
          const t = i.get(e.li) || { n: 0, sum: 0 };
          (t.n++, (t.sum += e.delay), i.set(e.li, t));
        }
      for (const t of i.values()) t.avg = t.sum / t.n;
      this.stats = i;
      const o = n ? s / n : 0,
        r = o < 0 ? "-" : "+",
        c = Math.abs(o);
      ((e("crSum").textContent = n
        ? `${n.toLocaleString("en-GB")} vehicles running. ${Math.round((a / n) * 100)}% on time, average delay ${r}${Math.floor(c / 60)}:${d(Math.floor(c % 60))}.`
        : "Waiting for vehicles."),
        this.drawClock(t, n ? a / n : 0),
        this.drawRidges(l),
        this.drawLeague());
      const h = j.sel,
        m = null == h ? null : V(h);
      e("selbox").innerHTML = m
        ? `<div class="sel">${ft(m.mode, m.name)}<b>${kt(m.mode)} ${m.label}</b><div class="m" style="margin-top:4px">${m.lay ? "At terminus" : C(m.delay)}${m.li >= 0 ? " · " + (u[m.li].desc || "") : ""}</div></div>`
        : "";
    },
    drawClock(t, e) {
      const i = document.getElementById("clockCv");
      if (!i) return;
      const n = i.clientWidth,
        a = n;
      i.width !== Math.round(n * Y) &&
        ((i.width = Math.round(n * Y)), (i.height = Math.round(a * Y)));
      const s = i.getContext("2d");
      (s.setTransform(Y, 0, 0, Y, 0, 0), s.clearRect(0, 0, n, a));
      const l = n / 2,
        o = a / 2,
        r = 0.47 * n,
        d = 0.17 * n,
        h = vt.length;
      let u = 1;
      for (const t of this.stats.values()) u = Math.max(u, t.n);
      let m = 0;
      ((s.lineWidth = 3),
        (s.font = "10px IBM Plex Mono, monospace"),
        (s.textAlign = "center"));
      for (const t of bt) {
        const e = vt.filter((e) => e.mode === t).length;
        if (!e) continue;
        const i = (m / h) * 2 * Math.PI - Math.PI / 2,
          n = ((m + e) / h) * 2 * Math.PI - Math.PI / 2;
        if (
          ((s.strokeStyle = c[t].light),
          s.beginPath(),
          s.arc(l, o, r + 4, i + 0.01, n - 0.01),
          s.stroke(),
          e / h > 0.04)
        ) {
          const e = (i + n) / 2;
          ((s.fillStyle = "#8796a5"),
            s.fillText(
              c[t].label.toUpperCase(),
              l + Math.cos(e) * (r - 12) * 0 + Math.cos(e) * (r + 14),
              o + Math.sin(e) * (r + 14) + 3,
            ));
        }
        m += e;
      }
      ((s.lineCap = "round"),
        vt.forEach((t, e) => {
          const i = this.stats.get(t.i),
            a = i ? Math.sqrt(i.n / u) : 0;
          this.len[e] += 0.35 * (a - this.len[e]);
          const c = ((e + 0.5) / h) * 2 * Math.PI - Math.PI / 2,
            m = d + 4 + (r - d - 8) * this.len[e];
          ((s.strokeStyle = i
            ? (function (t) {
                const e = t / 60,
                  i = [
                    [0, [63, 182, 139]],
                    [2, [242, 177, 52]],
                    [5, [255, 90, 95]],
                  ];
                if (e <= 0) return "rgb(63,182,139)";
                for (let t = 1; t < i.length; t++)
                  if (e <= i[t][0]) {
                    const [n, a] = i[t - 1],
                      [s, l] = i[t],
                      o = (e - n) / (s - n);
                    return `rgb(${a.map((t, e) => Math.round(t + (l[e] - t) * o)).join(",")})`;
                  }
                return "rgb(255,90,95)";
              })(i.avg)
            : "#1f2a35"),
            (s.globalAlpha = this.hover === e ? 1 : i ? 0.9 : 0.6),
            (s.lineWidth =
              this.hover === e ? 4 : Math.max(1.2, Math.min(3, (n / h) * 1.3))),
            s.beginPath(),
            s.moveTo(l + Math.cos(c) * d, o + Math.sin(c) * d),
            s.lineTo(
              l + Math.cos(c) * (i ? m : d + 4),
              o + Math.sin(c) * (i ? m : d + 4),
            ),
            s.stroke());
        }),
        (s.globalAlpha = 1),
        (s.strokeStyle = "#2c3946"),
        (s.lineWidth = 1),
        s.beginPath(),
        s.arc(l, o, d - 4, 0, 6.283),
        s.stroke(),
        (s.fillStyle = "#f3f6f8"),
        (s.font = `300 ${Math.round(0.075 * n)}px Fraunces, serif`),
        s.fillText($(t.t), l, o + 2),
        (s.fillStyle = "#8796a5"),
        (s.font = "10px IBM Plex Mono, monospace"),
        s.fillText(`${Math.round(100 * e)}% on time`, l, o + 18));
    },
    drawRidges(t) {
      const e = document.getElementById("ridgeCv");
      if (!e) return;
      const i = e.clientWidth,
        n = e.clientHeight;
      (e.width === Math.round(i * Y) && e.height === Math.round(n * Y)) ||
        ((e.width = Math.round(i * Y)), (e.height = Math.round(n * Y)));
      const a = e.getContext("2d");
      (a.setTransform(Y, 0, 0, Y, 0, 0), a.clearRect(0, 0, i, n));
      const s = (t) => 46 + ((t - -3) / 15) * (i - 46 - 8),
        l = bt.filter((e) => t[e] && t[e].length >= 3),
        o = (n - 30) / (Math.max(1, l.length) + 1.1),
        d = 1.6 * o;
      ((a.fillStyle = "rgba(63,182,139,0.08)"),
        a.fillRect(s(-1), 4, s(3) - s(-1), n - 26),
        (a.font = "10px IBM Plex Mono, monospace"),
        (a.fillStyle = "#3fb68b"),
        (a.textAlign = "center"),
        a.fillText("on time", s(1), n - 8),
        (a.fillStyle = "#8796a5"),
        (a.textAlign = "left"),
        a.fillText("early", 46, n - 8),
        (a.textAlign = "right"),
        a.fillText("12+ min late", i - 8, n - 8),
        l.forEach((e, i) => {
          const n = t[e].map((t) => r(t / 60, -3, 12)),
            l = 1.1 * o + (i + 1) * o - 0.1 * o,
            h = [];
          let u = 0;
          for (let t = -3; t <= 12; t += 0.15) {
            let e = 0;
            for (const i of n) e += Math.exp(-0.5 * ((t - i) / 0.6) ** 2);
            (h.push([t, e]), (u = Math.max(u, e)));
          }
          (a.beginPath(),
            a.moveTo(s(-3), l),
            h.forEach(([t, e]) => a.lineTo(s(t), l - (e / u) * d)),
            a.lineTo(s(12), l),
            a.closePath(),
            (a.fillStyle = "#0e141b"),
            a.fill(),
            (a.strokeStyle = c[e].light),
            (a.lineWidth = 1.6),
            a.stroke(),
            (a.fillStyle = "#a7b4c0"),
            (a.textAlign = "left"),
            (a.font = "11px IBM Plex Sans, sans-serif"),
            a.fillText(c[e].label, 0, l - 2),
            (a.fillStyle = "#6c7c8c"),
            (a.font = "9px IBM Plex Mono, monospace"),
            a.fillText(String(n.length), 0, l + 10));
        }));
    },
    drawLeague() {
      const t = document.getElementById("league");
      if (!t) return;
      const e = yt.table();
      if (!e.length)
        return void (t.innerHTML =
          '<div class="note">The first round is played a few seconds after vehicles appear.</div>');
      const i = (t, e, i) => {
          const n = u[t.li];
          return `<tr class="${i ? "rel" : ""}" data-l="${n.i}"><td class="pos">${e}</td><td>${ft(n.mode, n.name)}</td><td>${t.p}</td><td>${Math.round((t.pctSum / t.p) * 100)}%</td><td class="pts">${(t.pts / t.p).toFixed(2)}</td><td><span class="form">${t.form.map((t) => `<i class="f${t}" title="${"W" === t ? "Win" : "D" === t ? "Draw" : "Loss"}"></i>`).join("")}</span></td></tr>`;
        },
        n = e
          .slice(0, 8)
          .map((t, e) => i(t, e + 1, !1))
          .join(""),
        a =
          e.length > 11
            ? `<tr class="gap"><td colspan="6">··· ${e.length - 11} more lines ···</td></tr>` +
              e
                .slice(-3)
                .map((t, n) => i(t, e.length - 2 + n, !0))
                .join("")
            : e
                .slice(8)
                .map((t, e) => i(t, 9 + e, !1))
                .join("");
      t.innerHTML = `<table class="league"><thead><tr><th>#</th><th>Line</th><th title="Rounds played">P</th><th>On time</th><th title="Points per round">PPR</th><th>Form</th></tr></thead><tbody>${n}${a}</tbody></table>\n      <div class="note" style="margin-top:6px">${yt.rounds} round${1 === yt.rounds ? "" : "s"} played. ${e.length > 11 ? "Bottom three in red: the relegation zone." : ""}</div>`;
    },
    draw(t, e) {
      const i = ht(),
        n = (i, n, a) => {
          t.beginPath();
          for (const i of e.veh) {
            if (!n(i)) continue;
            const e = tt(i.x),
              s = et(i.y);
            (t.moveTo(e + a, s), t.arc(e, s, a, 0, 6.283));
          }
          ((t.fillStyle = i), t.fill());
        };
      (n("#33404d", (t) => t.lay, 0.75 * i),
        n("#3fb68b", (t) => !t.lay && t.delay < 120, i),
        n("#f2b134", (t) => !t.lay && t.delay >= 120 && t.delay < 300, i),
        n("#ff5a5f", (t) => !t.lay && t.delay >= 300, 1.15 * i));
    },
  }),
    mt({
      id: "bunching",
      name: "Bunching",
      group: "Data",
      panel: !0,
      hidden: !0,
      skin: {
        sea: "#0c0a12",
        route: "rgba(200,170,230,0.12)",
        tiles: "dark_all",
        tileAlpha: 0.8,
        osmFilter:
          "invert(1) hue-rotate(180deg) brightness(0.7) contrast(0.9) saturate(0.5)",
        css: {
          bg: "#0c0a12",
          panel: "#110e17",
          text: "#ddd5e6",
          muted: "#7d7189",
          line: "#241f2e",
          accent: "#ff4fd8",
          chip: "#1a1622",
        },
      },
      mount(t) {
        ((t.innerHTML =
          '<div class="ph">Bunching</div><div class="psub">Two vehicles on the same line and direction, within 200 m of each other. The one in front picks up more passengers, slows down, and the one behind catches up.</div>\n    <div class="kpis"><div class="kpi"><div class="v" id="b1" style="color:#ff4fd8">0</div><div class="k">Bunched pairs now</div></div>\n    <div class="kpi"><div class="v" id="b2">0</div><div class="k">Lines affected</div></div></div>\n    <h3>Closest pairs</h3><div class="rows" id="pairs"></div><h3>Worst lines</h3><div class="rows" id="blines"></div>'),
          (t.onclick = (t) => {
            const e = t.target.closest("[data-v]");
            e && pt.focusVehicle(+e.dataset.v);
          }));
      },
      update(t) {
        const e = (t) => document.getElementById(t);
        if (!e("b1")) return;
        const i = Mt(t),
          n = new Map();
        (i.forEach((t) => n.set(t.li, (n.get(t.li) || 0) + 1)),
          (e("b1").textContent = i.length),
          (e("b2").textContent = n.size),
          (e("pairs").innerHTML =
            i
              .slice(0, 12)
              .map((t) => {
                const e = u[t.li];
                return `<div class="row" data-v="${t.lead.i}"><span>${ft(e.mode, e.name)}</span><span>${t.lead.label} + ${t.tail.label}</span><span class="r">${Math.round(20 * t.gap)} m</span></div>`;
              })
              .join("") || '<div class="note">No bunching right now.</div>'));
        const a = [...n.entries()].sort((t, e) => e[1] - t[1]).slice(0, 6),
          s = a.length ? a[0][1] : 1;
        e("blines").innerHTML = a
          .map(
            ([t, e]) =>
              `<div class="row"><span>${ft(u[t].mode, u[t].name)}</span><div class="bar"><i style="width:${(e / s) * 100}%;background:#ff4fd8"></i></div><span class="r">${e}</span></div>`,
          )
          .join("");
      },
      draw(t, e) {
        const i = ht();
        t.beginPath();
        for (const n of e.veh) {
          const e = tt(n.x),
            a = et(n.y);
          (t.moveTo(e + 0.7 * i, a), t.arc(e, a, 0.7 * i, 0, 6.283));
        }
        ((t.fillStyle = "rgba(160,150,180,0.32)"), t.fill());
        const n = Mt(e);
        ((t.strokeStyle = "#ff4fd8"),
          (t.lineWidth = 2),
          (t.shadowColor = "#ff4fd8"),
          (t.shadowBlur = 10),
          t.beginPath());
        for (const e of n)
          (t.moveTo(tt(e.lead.x), et(e.lead.y)),
            t.lineTo(tt(e.tail.x), et(e.tail.y)));
        (t.stroke(), t.beginPath());
        for (const e of n)
          for (const n of [e.lead, e.tail]) {
            const e = tt(n.x),
              a = et(n.y);
            (t.moveTo(e + i + 3, a), t.arc(e, a, i + 3, 0, 6.283));
          }
        ((t.lineWidth = 1.5), t.stroke(), (t.shadowBlur = 0), t.beginPath());
        for (const e of n)
          for (const n of [e.lead, e.tail]) {
            const e = tt(n.x),
              a = et(n.y);
            (t.moveTo(e + i, a), t.arc(e, a, i, 0, 6.283));
          }
        ((t.fillStyle = "#ffd1f4"), t.fill());
      },
    }),
    mt({
      id: "timeline",
      name: "Line timeline",
      group: "Data",
      panel: !0,
      hidden: !0,
      li: null,
      skin: {
        sea: "#e6ecef",
        route: "rgba(0,0,0,0.10)",
        tiles: "light_all",
        tileAlpha: 0.85,
        osmFilter: "saturate(0.35)",
        css: {
          bg: "#f1efe9",
          panel: "#fbfaf7",
          text: "#1b1f24",
          muted: "#7a7f86",
          line: "#e2ded5",
          accent: "#007ac9",
          chip: "#f1eee7",
        },
      },
      mount(t) {
        if (null == this.li) {
          const t = u.find((t) => "tram" === t.mode && "4" === t.name);
          this.li = t ? t.i : 0;
        }
        const e = u
          .map(
            (t) =>
              `<option value="${t.i}">${kt(t.mode)} ${t.name}${t.desc ? " · " + t.desc : ""}</option>`,
          )
          .join("");
        t.innerHTML = `<div class="ph">Line timeline</div><div class="psub">One line over the last 30 minutes. Each stroke is one vehicle. Steep means moving, flat means stopped. Strokes that touch are bunching.</div>\n    <select id="tsel">${e}</select><canvas class="chart" id="tchart"></canvas>\n    <div class="kpis" style="margin-top:12px"><div class="kpi"><div class="v" id="t1">0</div><div class="k">Vehicles on line</div></div><div class="kpi"><div class="v" id="t2">0</div><div class="k">Bunched pairs</div></div></div>\n    <div class="note" id="tnote">Tap any vehicle on the map to switch to its line.</div>`;
        const i = document.getElementById("tsel");
        ((i.value = this.li),
          (i.onchange = () => {
            ((this.li = +i.value), this.focusLine(), this.update(N));
          }));
      },
      focusLine() {
        const t = u[this.li];
        let e = 1e9,
          i = 1e9,
          n = -1e9,
          a = -1e9;
        (t.pts.forEach((t) => {
          ((e = Math.min(e, t[0])),
            (i = Math.min(i, t[1])),
            (n = Math.max(n, t[0])),
            (a = Math.max(a, t[1])));
        }),
          G(
            (e + n) / 2,
            (i + a) / 2,
            Math.min(J / (n - e + 80), _ / (a - i + 80)),
          ));
      },
      click(t) {
        const e = V(t);
        if (!e || e.li < 0) return;
        this.li = e.li;
        const i = document.getElementById("tsel");
        (i && (i.value = this.li), this.update(N));
      },
      routeStyle(t) {
        return t.i === this.li ? { c: c[t.mode].light, w: 4 } : null;
      },
      update(t) {
        const e = document.getElementById("tchart");
        if (!e) return;
        const i = e.clientWidth,
          n = e.clientHeight;
        ((e.width = i * Y), (e.height = n * Y));
        const a = e.getContext("2d");
        (a.setTransform(Y, 0, 0, Y, 0, 0), a.clearRect(0, 0, i, n));
        const s = u[this.li],
          l = t.t,
          o = l - 1800,
          r = (t) => 34 + ((t - o) / 1800) * (i - 34 - 10),
          d = (t) => 12 + (1 - t / s.len) * (n - 12 - 24);
        ((a.font = "10px IBM Plex Mono, monospace"),
          (a.fillStyle = "#8a8f96"),
          (a.strokeStyle = "#ebe7de"),
          (a.lineWidth = 1));
        for (let t = 300 * Math.ceil(o / 300); t <= l; t += 300) {
          const e = r(t);
          (a.beginPath(),
            a.moveTo(e, 12),
            a.lineTo(e, n - 24),
            a.stroke(),
            a.fillText($(t), e - 14, n - 8));
        }
        (a.save(),
          a.translate(12, n / 2),
          a.rotate(-Math.PI / 2),
          a.fillText("distance along route", -52, 0),
          a.restore());
        const h = t.veh.filter((t) => t.li === this.li),
          m = t.snapIdx,
          p = Math.max(0, S(o));
        ((a.strokeStyle = c[s.mode].light),
          (a.lineWidth = 1.5),
          (a.lineJoin = "round"));
        for (const e of h) {
          const i = 4 * e.i;
          a.beginPath();
          let n = !1;
          for (let t = p; t <= m && t >= 0; t++) {
            const e = w[t];
            if (
              e.traced ||
              i >= e.length ||
              Number.isNaN(e[i]) ||
              0 === e[i + 2]
            ) {
              n = !1;
              continue;
            }
            const s = Math.abs(e[i + 2]) - 1,
              l = r(x[t]),
              o = d(s);
            n ? a.lineTo(l, o) : (a.moveTo(l, o), (n = !0));
          }
          (t.live && n && a.lineTo(r(t.t), d(e.s)), a.stroke());
        }
        const f = Mt(t).filter((t) => t.li === this.li);
        ((a.fillStyle = "#ff4fd8"),
          f.forEach((e) => {
            (a.beginPath(),
              a.arc(r(t.t), d((e.lead.s + e.tail.s) / 2), 4, 0, 6.283),
              a.fill());
          }),
          (document.getElementById("t1").textContent = h.length),
          (document.getElementById("t2").textContent = f.length));
        const k = x.length ? y - Math.max(x[0], K) : 0;
        document.getElementById("tnote").textContent =
          "live" === j.source && k < 1500
            ? `Live history builds up while the page is open (${Math.round(k / 60)} min so far). Tap any vehicle to switch to its line.`
            : "Tap any vehicle on the map to switch to its line.";
      },
      draw(t, e) {
        const i = ht();
        t.beginPath();
        for (const n of e.veh) {
          if (n.li === this.li) continue;
          const e = tt(n.x),
            a = et(n.y);
          (t.moveTo(e + 0.6 * i, a), t.arc(e, a, 0.6 * i, 0, 6.283));
        }
        ((t.fillStyle = "rgba(60,70,80,0.18)"), t.fill());
        const n = u[this.li],
          a = 1.6 * i;
        t.beginPath();
        for (const i of e.veh) {
          if (i.li !== this.li) continue;
          const e = tt(i.x),
            n = et(i.y);
          (t.moveTo(e + a, n), t.arc(e, n, a, 0, 6.283));
        }
        ((t.fillStyle = c[n.mode].light),
          t.fill(),
          (t.strokeStyle = "#fff"),
          (t.lineWidth = 1.5),
          t.stroke());
      },
    }),
    mt({
      id: "trails",
      name: "Light trails",
      group: "Fun",
      panel: !1,
      skin: {
        sea: "#040406",
        route: "rgba(255,255,255,0.035)",
        tiles: "dark_all",
        tileAlpha: 0.6,
        osmFilter:
          "invert(1) hue-rotate(180deg) brightness(0.7) contrast(0.9) saturate(0.5)",
        css: {
          bg: "#040406",
          panel: "#08080b",
          text: "#e9e4da",
          muted: "#6e6a63",
          line: "#18181d",
          accent: "#e9e4da",
          chip: "#111115",
        },
      },
      mount() {
        ((this.cap = document.createElement("div")),
          (this.cap.className = "caption"),
          (this.cap.innerHTML =
            '<div class="t">Helsinki, moving</div><div class="s" id="capS"></div>'),
          D.appendChild(this.cap),
          (this.off = document.createElement("canvas")),
          (this.key = ""));
      },
      unmount() {
        this.cap && this.cap.remove();
      },
      update(t) {
        const e = document.getElementById("capS");
        e &&
          (e.textContent =
            ("live" === j.source
              ? "Live, every vehicle, last 8 minutes"
              : "Every vehicle, last 8 minutes") +
            " · " +
            H(t.t));
      },
      render(t) {
        const e = this.off;
        (e.width === W.width && e.height === W.height) ||
          ((e.width = W.width), (e.height = W.height));
        const i = e.getContext("2d");
        if (
          (i.setTransform(1, 0, 0, 1, 0, 0),
          i.clearRect(0, 0, e.width, e.height),
          i.setTransform(Y, 0, 0, Y, 0, 0),
          t.snapIdx < 1)
        )
          return;
        ((i.globalCompositeOperation = "lighter"),
          (i.lineCap = "round"),
          (i.lineWidth = r(1.1 * q.s, 0.8, 2.4)));
        const n = t.snapIdx,
          a = Math.max(1, S(t.t - 480)),
          s = Math.max(1, n - a + 1),
          l = [];
        for (let t = 0; t < b; t++) l[t] = g[t] ? g[t].mode : null;
        for (const t of h)
          for (let e = 0; e < 8; e++) {
            const o = a + Math.floor((s * e) / 8),
              r = a + Math.floor((s * (e + 1)) / 8);
            i.beginPath();
            for (let e = Math.max(o, 1); e < r && e <= n; e++) {
              const n = w[e - 1],
                a = w[e],
                s = Math.min(n.length, a.length) / 4;
              for (let e = 0; e < s; e++) {
                if (l[e] !== t) continue;
                const s = 4 * e,
                  o = n[s],
                  r = a[s];
                if (Number.isNaN(o) || Number.isNaN(r)) continue;
                const d = r - o,
                  c = a[s + 1] - n[s + 1];
                d * d + c * c > 900 ||
                  (0 === d && 0 === c) ||
                  (i.moveTo(tt(o), et(n[s + 1])),
                  i.lineTo(tt(r), et(a[s + 1])));
              }
            }
            const d = 0.06 + 0.55 * Math.pow((e + 1) / 8, 2);
            ((i.strokeStyle = `rgba(${c[t].trail},${d.toFixed(3)})`),
              i.stroke());
          }
        const o = this.g1 || (this.g1 = document.createElement("canvas")),
          d = this.g2 || (this.g2 = document.createElement("canvas"));
        ((o.width = Math.max(1, e.width >> 2)),
          (o.height = Math.max(1, e.height >> 2)),
          (d.width = Math.max(1, e.width >> 3)),
          (d.height = Math.max(1, e.height >> 3)));
        const u = o.getContext("2d"),
          m = d.getContext("2d");
        ((u.imageSmoothingQuality = "high"),
          u.drawImage(e, 0, 0, o.width, o.height),
          (m.imageSmoothingQuality = "high"),
          m.drawImage(o, 0, 0, d.width, d.height));
      },
      draw(t, e) {
        const i =
          e.snapIdx +
          "|" +
          (x[e.snapIdx] || 0) +
          "|" +
          q.s.toFixed(4) +
          "|" +
          q.x.toFixed(1) +
          "|" +
          q.y.toFixed(1) +
          "|" +
          W.width +
          "|" +
          W.height;
        (i !== this.key && ((this.key = i), this.render(e)),
          t.setTransform(1, 0, 0, 1, 0, 0),
          (t.globalCompositeOperation = "lighter"),
          (t.imageSmoothingEnabled = !0),
          (t.imageSmoothingQuality = "high"),
          this.g2 &&
            this.g2.width > 1 &&
            ((t.globalAlpha = 0.75),
            t.drawImage(this.g2, 0, 0, W.width, W.height),
            (t.globalAlpha = 0.5),
            t.drawImage(this.g1, 0, 0, W.width, W.height),
            (t.globalAlpha = 1)),
          t.drawImage(this.off, 0, 0),
          t.setTransform(Y, 0, 0, Y, 0, 0));
        const n = w[e.snapIdx],
          a = r(1.3 * q.s, 1, 3);
        for (const i of h) {
          const s = c[i].head;
          if (n) {
            t.beginPath();
            for (const a of e.veh) {
              if (a.mode !== i) continue;
              const e = 4 * a.i;
              if (e >= n.length || Number.isNaN(n[e])) continue;
              const s = a.x - n[e],
                l = a.y - n[e + 1];
              s * s + l * l < 900 &&
                (t.moveTo(tt(n[e]), et(n[e + 1])), t.lineTo(tt(a.x), et(a.y)));
            }
            ((t.strokeStyle = s + "66"),
              (t.lineWidth = r(1.1 * q.s, 0.8, 2.4)),
              t.stroke());
          }
          t.beginPath();
          for (const n of e.veh) {
            if (n.mode !== i) continue;
            const e = tt(n.x),
              s = et(n.y);
            (t.moveTo(e + a, s), t.arc(e, s, a, 0, 6.283));
          }
          ((t.fillStyle = s), t.fill());
        }
        t.globalCompositeOperation = "source-over";
      },
    }));
  const wt = s(24.9414, 60.171);
  mt({
    // ---- View: Pulse
    id: "pulse",
    name: "Pulse",
    group: "Fun",
    panel: !1,
    skin: {
      sea: "#070408",
      route: "rgba(0,0,0,0)",
      tiles: "dark_all",
      tileAlpha: 0.35,
      osmFilter: "invert(1) hue-rotate(180deg) brightness(0.5) saturate(0.3)",
      css: {
        bg: "#070408",
        panel: "#0c070b",
        text: "#f3dfe2",
        muted: "#8a6a70",
        line: "#24151b",
        accent: "#ff4d6d",
        chip: "#150b10",
      },
    },
    phase: 0,
    bpm: 60,
    heat: null,
    ecg: [],
    last: 0,
    mount() {
      (this.segD ||
        (this.segD = u.map((t) => {
          const e = [];
          for (let i = 1; i < t.pts.length; i++) {
            const n = (t.pts[i][0] + t.pts[i - 1][0]) / 2,
              a = (t.pts[i][1] + t.pts[i - 1][1]) / 2;
            e.push(Math.hypot(n - wt[0], a - wt[1]));
          }
          return e;
        })),
        (this.heat = new Float32Array(u.length)),
        (this.warm = !1),
        (this.cap = document.createElement("div")),
        (this.cap.className = "caption pulsecap"),
        (this.cap.innerHTML =
          '<div class="k">Helsinki’s heart rate</div><div class="t"><span id="bpm">60</span><small> bpm</small></div><div class="s" id="bpmWhy"></div><canvas id="ecg" width="520" height="90"></canvas><div class="s" id="pulseS"></div>'),
        D.appendChild(this.cap),
        (this.ecgEl = this.cap.querySelector("#ecg")),
        (this.key = document.createElement("div")),
        (this.key.className = "pkey"),
        (this.key.innerHTML =
          '<button class="pk-toggle" aria-label="How to read this">?</button>\n      <div class="pk-body"><div class="pk-h">How to read Pulse<button class="pk-x" aria-label="Close">×</button></div>\n      <p class="pk-intro">Helsinki’s public transport drawn as a living body. Everything here comes from the vehicles on the move right now.</p>\n      <div class="pk-row"><i class="sw heart"></i><div><b>Heartbeat</b>Each beat starts at Central Station and ripples out along the network. The busier the city, the faster it beats: a resting rate of 40, plus 1 bpm for every 30 vehicles moving.</div></div>\n      <div class="pk-row"><i class="sw artery"></i><div><b>Arteries</b>Every line is a route. The more vehicles on it right now, the thicker and paler it glows. Hover a route to see which line it is.</div></div>\n      <div class="pk-row"><i class="sw cell"></i><div><b>Cells</b>White dots are vehicles moving along their route.</div></div>\n      <div class="pk-row"><i class="sw clot"></i><div><b>Clots</b>Dark red throbbing dots are vehicles running 5 or more minutes late.</div></div>\n      <p class="pk-foot">The ECG strip under the heart rate traces each beat as it happens.</p></div>'),
        D.appendChild(this.key));
      let t = !1;
      try {
        t = "1" === localStorage.getItem("htl_pulse_key");
      } catch (t) {}
      (this.key.classList.toggle("open", !t),
        (this.key.querySelector(".pk-toggle").onclick = () =>
          this.key.classList.add("open")),
        (this.key.querySelector(".pk-x").onclick = () => {
          this.key.classList.remove("open");
          try {
            localStorage.setItem("htl_pulse_key", "1");
          } catch (t) {}
        }),
        (this.ecg = []),
        (this.last = performance.now()),
        (this.off = document.createElement("canvas")));
    },
    unmount() {
      (this.cap && this.cap.remove(), this.key && this.key.remove());
    },
    update(t) {
      let e = 0;
      const i = new Float32Array(u.length);
      for (const n of t.veh) n.lay || (e++, n.li >= 0 && (i[n.li] += 1));
      for (let t = 0; t < i.length; t++)
        this.heat[t] = 0.7 * this.heat[t] + 0.3 * i[t];
      const n = r(40 + e / 30, 42, 120);
      (this.warm || ((this.bpm = n), (this.warm = !0)),
        (this.bpm = 0.8 * this.bpm + 0.2 * n));
      const a = document.getElementById("bpm");
      a && (a.textContent = Math.round(n));
      const s = document.getElementById("bpmWhy");
      s &&
        (s.textContent = `Resting 40 + ${Math.max(0, Math.round(n) - 40)} for ${e.toLocaleString("en-GB")} vehicles moving (1 per 30)`);
      const l = t.veh.filter((t) => !t.lay && t.delay >= 300).length,
        o = document.getElementById("pulseS");
      o &&
        (o.textContent = `${l} clot${1 === l ? "" : "s"} (5+ min late) · ${H(t.t)}`);
    },
    env: (t) =>
      Math.exp(-Math.pow((t - 0.03) / 0.035, 2)) +
      0.55 * Math.exp(-Math.pow((t - 0.21) / 0.04, 2)),
    draw(t, e) {
      const i = performance.now(),
        n = Math.min(0.1, (i - this.last) / 1e3);
      ((this.last = i), (this.phase += (n * this.bpm) / 60));
      // Reduced motion: hold the glow steady and skip the ripple; the ECG still traces the beat.
      const a = this.phase % 1,
        beat = this.env(a),
        s = reduceMotion.matches ? 0.3 : beat,
        l = 900 * a,
        o = this.off;
      (o.width === W.width && o.height === W.height) ||
        ((o.width = W.width), (o.height = W.height));
      const d = o.getContext("2d");
      (d.setTransform(1, 0, 0, 1, 0, 0),
        d.clearRect(0, 0, o.width, o.height),
        d.setTransform(Y * q.s, 0, 0, Y * q.s, Y * q.x, Y * q.y),
        (d.lineCap = "round"),
        (d.lineJoin = "round"),
        (d.globalCompositeOperation = "lighter"));
      const c = this.heat || [];
      for (const t of u) {
        const e = c[t.i] || 0,
          i = Math.min(1, Math.sqrt(e) / 6);
        (d.beginPath(), d.moveTo(t.pts[0][0], t.pts[0][1]));
        for (let e = 1; e < t.pts.length; e++)
          d.lineTo(t.pts[e][0], t.pts[e][1]);
        const n = 255,
          a = Math.round(40 + 150 * i),
          l = Math.round(70 + 140 * i);
        ((d.strokeStyle = `rgba(${n},${a},${l},${(0.1 + 0.35 * i) * (0.85 + 0.3 * s)})`),
          (d.lineWidth = ((0.6 + 2.6 * i) * (1 + 0.18 * s)) / q.s),
          d.stroke());
      }
      const h = [[], [], [], []];
      for (const t of u) {
        const e = this.segD[t.i];
        for (let i = 1; i < t.pts.length; i++) {
          const n = reduceMotion.matches
            ? 0
            : Math.exp(-Math.pow((e[i - 1] - l) / 45, 2)) * (1 - 0.8 * a);
          n < 0.12 ||
            h[Math.min(3, Math.floor(4 * n))].push(t.pts[i - 1], t.pts[i]);
        }
      }
      for (let t = 0; t < 4; t++) {
        const e = h[t];
        if (e.length) {
          d.beginPath();
          for (let t = 0; t < e.length; t += 2)
            (d.moveTo(e[t][0], e[t][1]), d.lineTo(e[t + 1][0], e[t + 1][1]));
          ((d.strokeStyle = `rgba(255,200,210,${0.15 + 0.22 * t})`),
            (d.lineWidth = (1.4 + 0.7 * t) / q.s),
            d.stroke());
        }
      }
      const m = this.g1 || (this.g1 = document.createElement("canvas")),
        p = this.g2 || (this.g2 = document.createElement("canvas"));
      ((m.width = Math.max(1, o.width >> 2)),
        (m.height = Math.max(1, o.height >> 2)),
        (p.width = Math.max(1, o.width >> 3)),
        (p.height = Math.max(1, o.height >> 3)),
        m.getContext("2d").drawImage(o, 0, 0, m.width, m.height),
        p.getContext("2d").drawImage(m, 0, 0, p.width, p.height),
        t.setTransform(1, 0, 0, 1, 0, 0),
        (t.globalCompositeOperation = "lighter"),
        (t.globalAlpha = 0.8 + 0.4 * s),
        t.drawImage(p, 0, 0, W.width, W.height),
        (t.globalAlpha = 0.6),
        t.drawImage(m, 0, 0, W.width, W.height),
        (t.globalAlpha = 1),
        t.drawImage(o, 0, 0),
        t.setTransform(Y, 0, 0, Y, 0, 0));
      const f = tt(wt[0]),
        k = et(wt[1]),
        g = (6 + 10 * s) * r(q.s / q.fit, 0.8, 2.5),
        b = t.createRadialGradient(f, k, 0, f, k, 4 * g);
      (b.addColorStop(0, `rgba(255,90,110,${0.5 + 0.5 * s})`),
        b.addColorStop(1, "rgba(255,40,70,0)"),
        (t.fillStyle = b),
        t.beginPath(),
        t.arc(f, k, 4 * g, 0, 6.283),
        t.fill());
      const v = r(1.4 * q.s, 1, 3.2);
      t.beginPath();
      for (const i of e.veh) {
        if (i.lay || i.delay >= 300) continue;
        const e = tt(i.x),
          n = et(i.y);
        (t.moveTo(e + v, n), t.arc(e, n, v, 0, 6.283));
      }
      ((t.fillStyle = "rgba(255,225,230,0.9)"),
        t.fill(),
        (t.globalCompositeOperation = "source-over"));
      const y = 2.2 * v * (1 + 0.25 * s);
      t.beginPath();
      for (const i of e.veh) {
        if (i.lay || i.delay < 300) continue;
        const e = tt(i.x),
          n = et(i.y);
        (t.moveTo(e + y, n), t.arc(e, n, y, 0, 6.283));
      }
      ((t.fillStyle = "#7a0019"),
        t.fill(),
        (t.strokeStyle = "rgba(255,77,109,0.9)"),
        (t.lineWidth = 1.2),
        t.stroke(),
        this.ecg.push(beat),
        this.ecg.length > 260 && this.ecg.shift());
      const M = this.ecgEl && this.ecgEl.getContext("2d");
      if (M) {
        const t = this.ecgEl.width,
          e = this.ecgEl.height;
        (M.clearRect(0, 0, t, e),
          M.beginPath(),
          this.ecg.forEach((i, n) => {
            const a = (n / 259) * t,
              s = 0.75 * e - i * e * 0.6;
            n ? M.lineTo(a, s) : M.moveTo(a, s);
          }),
          (M.strokeStyle = "#ff4d6d"),
          (M.lineWidth = 2.2),
          (M.shadowColor = "#ff4d6d"),
          (M.shadowBlur = 8),
          M.stroke(),
          (M.shadowBlur = 0));
      }
    },
  });
  // ---- View tabs and URL hash
  const xt = document.getElementById("tabs"),
    Tt = document.getElementById("panel"),
    Kt = document.getElementById("main");
  let Lt = null,
    St = 0,
    Pt = "";
  function It(t) {
    const e = ut.find((e) => e.id === t && !e.hidden) || ut[0];
    if (Lt === e) return;
    (Lt && Lt.unmount && Lt.unmount(pt), (Lt = e), (j.sel = null));
    const i = e.skin.css;
    for (const t in i)
      document.documentElement.style.setProperty("--" + t, i[t]);
    (Kt.classList.toggle("full", !e.panel || (void 0 !== Yt && Yt.on)),
      Kt.classList.toggle("wide", !!e.wide),
      (Tt.innerHTML = ""),
      (Tt.onclick = null),
      e.mount && e.mount(Tt, pt),
      xt
        .querySelectorAll(".tab")
        .forEach((t) => {
          const on = t.dataset.id === e.id;
          (t.classList.toggle("on", on),
            on
              ? t.setAttribute("aria-current", "page")
              : t.removeAttribute("aria-current"));
        }),
      requestAnimationFrame(() => {
        (U(), e.focusLine && e.focusLine());
      }),
      (St = 0));
  }
  (ut
    .filter((t) => !t.hidden)
    .forEach((t) => {
      (t.group !== Pt &&
        ((Pt = t.group),
        xt.insertAdjacentHTML("beforeend", `<span class="grp">${Pt}</span>`)),
        xt.insertAdjacentHTML(
          "beforeend",
          `<button class="tab" data-id="${t.id}">${t.name}</button>`,
        ));
    }),
    (xt.onclick = (t) => {
      const e = t.target.closest(".tab");
      e && (location.hash = e.dataset.id);
    }),
    window.addEventListener("hashchange", () => It(location.hash.slice(1))));
  // ---- Live or simulated source switch
  const Et = document.getElementById("srcBtn"),
    Ht = document.getElementById("srcTxt"),
    $t = document.getElementById("toast"),
    Ct = document.getElementById("speeds");
  function Rt(t, e) {
    (($t.textContent = t),
      ($t.style.display = "block"),
      clearTimeout(Rt.t),
      (Rt.t = setTimeout(() => ($t.style.display = "none"), e || 5e3)));
  }
  function Bt(t) {
    (A.stop(),
      (j.source = "sim"),
      (j.live = !0),
      R.start(),
      (Ct.style.display = ""),
      (Et.className = "src"),
      (Ht.textContent = "Simulated"),
      t && Rt(t + ". Showing the simulation instead.", 7e3),
      (St = 0));
  }
  function At() {
    ((j.source = "live"),
      (j.live = !0),
      (Ct.style.display = "none"),
      (Et.className = "src wait"),
      (Ht.textContent = "Connecting to HSL"),
      A.start((t) => Bt(t)),
      (St = 0));
  }
  Et.onclick = () => {
    "live" === j.source ? Bt() : At();
  };
  // PAU-11: pause the live feed while the tab is hidden, resume when it is back.
  document.addEventListener("visibilitychange", () => {
    const c = A.client;
    if (!c || "live" !== j.source) return;
    document.hidden
      ? c.unsubscribe(HFP_TOPIC)
      : (c.subscribe(HFP_TOPIC), (A.lastMsg = Date.now()));
  });
  const jt = document.getElementById("tip");
  let Ft = null;
  function Nt(t, e, i) {
    let n = -1,
      a = i * i;
    for (const i of N.veh) {
      const s = tt(i.x) - t,
        l = et(i.y) - e,
        o = s * s + l * l;
      o < a && ((a = o), (n = i.i));
    }
    return n;
  }
  (W.addEventListener("pointerdown", (t) => {
    (void 0 !== Yt && Yt.on && Xt(!1),
      (Ft = { x: t.clientX, y: t.clientY, moved: 0 }),
      W.setPointerCapture(t.pointerId),
      W.classList.add("drag"),
      (z = null));
  }),
    W.addEventListener("pointermove", (t) => {
      const e = W.getBoundingClientRect(),
        i = t.clientX - e.left,
        n = t.clientY - e.top;
      if (Ft) {
        const e = t.clientX - Ft.x,
          i = t.clientY - Ft.y;
        return (
          (q.x += e),
          (q.y += i),
          (Ft.moved += Math.abs(e) + Math.abs(i)),
          (Ft.x = t.clientX),
          (Ft.y = t.clientY),
          void (jt.style.display = "none")
        );
      }
      const a = Nt(i, n, 10);
      if (a < 0 && "pulse" === Lt.id) {
        const t = (function (t, e, i) {
          const n = (t - q.x) / q.s,
            a = (e - q.y) / q.s,
            s = i / q.s;
          let l = null,
            o = s * s;
          for (const t of u) {
            const e = t.pts;
            for (let i = 1; i < e.length; i++) {
              const s = e[i - 1][0],
                d = e[i - 1][1],
                c = e[i][0] - s,
                h = e[i][1] - d,
                u = r(((n - s) * c + (a - d) * h) / (c * c + h * h || 1), 0, 1),
                m = s + c * u - n,
                p = d + h * u - a,
                f = m * m + p * p;
              f < o && ((o = f), (l = t));
            }
          }
          return l;
        })(i, n, 8);
        if (t) {
          const e = N.veh.filter((e) => e.li === t.i && !e.lay).length;
          return (
            (jt.innerHTML = `<b>${kt(t.mode)} ${t.name}</b>${t.desc ? ` <span class="m">${t.desc}</span>` : ""}<br>${e} vehicle${1 === e ? "" : "s"} on it now`),
            (jt.style.display = "block"),
            (jt.style.left = Math.min(i + 14, J - 260) + "px"),
            void (jt.style.top = Math.max(n - 10, 4) + "px")
          );
        }
      }
      if (a < 0) return void (jt.style.display = "none");
      const s = V(a);
      var l;
      s &&
        ((jt.innerHTML = `<b>${kt(s.mode)} ${s.name}</b> <span class="m">${s.label}</span><br><span class="${s.lay ? "" : ((l = s.delay), l >= 300 ? "bad" : l >= 120 ? "warn" : "ok")}">${s.lay ? "At terminus" : C(s.delay)}</span>`),
        (jt.style.display = "block"),
        (jt.style.left = Math.min(i + 14, J - 150) + "px"),
        (jt.style.top = Math.max(n - 10, 4) + "px"));
    }),
    W.addEventListener("pointerup", (t) => {
      if ((W.classList.remove("drag"), Ft && Ft.moved < 5)) {
        const e = W.getBoundingClientRect(),
          i = Nt(t.clientX - e.left, t.clientY - e.top, 12);
        (i >= 0 ? (Lt.click ? Lt.click(i, pt) : (j.sel = i)) : (j.sel = null),
          (St = 0));
      }
      Ft = null;
    }),
    W.addEventListener("pointerleave", () => {
      jt.style.display = "none";
    }),
    W.addEventListener(
      "wheel",
      (t) => {
        t.preventDefault();
        const e = W.getBoundingClientRect();
        Q(t.clientX - e.left, t.clientY - e.top, Math.exp(0.0015 * -t.deltaY));
      },
      { passive: !1 },
    ),
    (document.getElementById("zin").onclick = () => Q(J / 2, _ / 2, 1.5)),
    (document.getElementById("zout").onclick = () => Q(J / 2, _ / 2, 1 / 1.5)),
    (document.getElementById("zfit").onclick = X),
    (document.getElementById("howBtn").onclick = () =>
      document.getElementById("drawer").classList.add("on")),
    (document.getElementById("closeHow").onclick = () =>
      document.getElementById("drawer").classList.remove("on")),
    (document.getElementById("drawer").onclick = (t) => {
      "drawer" === t.target.id && t.target.classList.remove("on");
    }));
  const Vt = document.getElementById("zmap"),
    Wt = document.getElementById("attr");
  function Ot() {
    Vt.classList.toggle("on", at.on);
    const t =
      '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> contributors' +
      (nt
        ? ' · <a href="https://carto.com/attribution/" target="_blank" rel="noopener">© CARTO</a>'
        : "");
    ((Wt.innerHTML =
      (at.on ? t + "<br>" : "") + "Routes and positions: HSL open data"),
      (Wt.style.pointerEvents = at.on ? "auto" : "none"));
    try {
      localStorage.setItem("htl_basemap", at.on ? "1" : "0");
    } catch (t) {}
  }
  ((Vt.onclick = () => {
    ((at.on = !at.on), Ot());
  }),
    Ot());
  const Dt = document.getElementById("scrub"),
    qt = document.getElementById("live"),
    Jt = document.getElementById("clock"),
    _t = () => Math.max(x.length ? x[0] : y, K);
  (Dt.addEventListener("input", () => {
    const t = +Dt.value;
    if (t >= 998 || !w.length) j.live = !0;
    else {
      j.live = !1;
      const e = _t();
      j.cursorT = e + ((y - e) * t) / 1e3;
    }
    St = 0;
  }),
    (qt.onclick = () => {
      ((j.live = !0), (St = 0));
    }),
    (Ct.onclick = (t) => {
      const e = t.target.closest("button");
      e &&
        ((j.speed = +e.dataset.s),
        Ct.querySelectorAll("button").forEach((t) => {
          (t.classList.toggle("on", t === e),
            t.setAttribute("aria-pressed", t === e));
        }));
    }));
  // ---- Tour mode
  const Yt = { on: !1, next: 0, follow: null, kind: 0, el: null },
    zt = document.getElementById("ztour");
  function Ut(t, e) {
    (Yt.el ||
      ((Yt.el = document.createElement("div")),
      (Yt.el.id = "tourcap"),
      D.appendChild(Yt.el)),
      Yt.el.classList.remove("in"),
      Yt.el.offsetWidth,
      (Yt.el.innerHTML = `<div class="t">${t}</div><div class="s">${e}</div>`),
      Yt.el.classList.add("in"));
  }
  function Xt(t) {
    ((Yt.on = t),
      document.body.classList.toggle("touring", t),
      zt.classList.toggle("on", t),
      Kt.classList.toggle("full", t || !Lt.panel),
      requestAnimationFrame(U),
      t
        ? ((Yt.follow = null), (Yt.next = performance.now() + 250))
        : ((Yt.follow = null),
          Yt.el && (Yt.el.remove(), (Yt.el = null)),
          setTimeout(X, 60)));
  }
  ((zt.onclick = () => Xt(!Yt.on)),
    document.addEventListener("keydown", (t) => {
      "Escape" === t.key && Yt.on && Xt(!1);
    }));
  // ---- Start-up and the main render loop
  let Gt = performance.now();
  (It(location.hash.slice(1) || "control"),
    U(),
    "undefined" == typeof WebSocket
      ? Bt("Live connections are not available here")
      : At(),
    requestAnimationFrame(function t(n) {
      const a = Math.min(0.1, (n - Gt) / 1e3);
      if (((Gt = n), "sim" === j.source ? R.tick(a) : A.tick(n), z)) {
        // Reduced motion: camera moves are instant cuts instead of flights.
        const t = reduceMotion.matches ? 1 : r((n - z.t0) / 650, 0, 1),
          e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        ((q.s = z.from.s + (z.to.s - z.from.s) * e),
          (q.x = z.from.x + (z.to.x - z.from.x) * e),
          (q.y = z.from.y + (z.to.y - z.from.y) * e),
          t >= 1 && (z = null));
      }
      if (
        ((function () {
          const t = N.veh;
          if (((t.length = 0), j.live || !w.length)) {
            ((N.t = y), (N.live = !0), (N.snapIdx = w.length - 1));
            for (let e = 0; e < b; e++) {
              const i = g[e];
              i && i.alive && t.push(i);
            }
          } else {
            j.cursorT = Math.max(j.cursorT, x[0], K);
            const e = S(j.cursorT),
              i = w[e];
            ((N.t = x[e]), (N.live = !1), (N.snapIdx = e));
            const n = i.length / 4;
            for (let e = 0; e < n; e++) {
              const n = 4 * e;
              if (Number.isNaN(i[n])) continue;
              const a = g[e];
              if (!a) continue;
              const s = F[e] || (F[e] = {}),
                l = i[n + 2];
              ((s.i = e),
                (s.name = a.name),
                (s.mode = a.mode),
                (s.label = a.label),
                (s.li = l ? a.li : -1),
                (s.x = i[n]),
                (s.y = i[n + 1]),
                (s.dir = l < 0 ? -1 : 1),
                (s.s = l ? Math.abs(l) - 1 : 0),
                (s.delay = i[n + 3]),
                (s.lay = !1),
                t.push(s));
            }
          }
        })(),
        (function (t) {
          if (Yt.on && N.veh.length) {
            if (t >= Yt.next) {
              Yt.next = t + 9e3;
              const n = ["late", "bunch", "wide", "rail", "late", "tram"];
              let a = 0;
              for (; a++ < 6;) {
                const t = n[Yt.kind++ % n.length];
                if ("wide" === t) {
                  ((Yt.follow = null), G(e / 2, 0.58 * i, 1.15 * q.fit));
                  const t = N.veh.filter((t) => !t.lay).length;
                  Ut(
                    "Helsinki, right now",
                    `${t.toLocaleString("en-GB")} vehicles moving · ${H(N.t)}`,
                  );
                  break;
                }
                let a = null,
                  s = "",
                  l = "";
                if ("late" === t) {
                  const t = N.veh.filter(
                    (t) => !t.lay && t.delay >= 180 && t.li >= 0,
                  );
                  if (!t.length) continue;
                  (t.sort((t, e) => e.delay - t.delay),
                    (a = t[Math.floor(Math.random() * Math.min(5, t.length))]),
                    (s = `${kt(a.mode)} ${a.name}, ${Math.round(a.delay / 60)} min late`),
                    (l = u[a.li].desc || ""));
                }
                if ("bunch" === t) {
                  const t = Mt(N).filter(
                    (t) =>
                      ("bus" === t.lead.mode || "tram" === t.lead.mode) &&
                      t.gap >= 1.5,
                  );
                  if (!t.length) continue;
                  const e =
                    t[Math.floor(Math.random() * Math.min(3, t.length))];
                  ((a = e.lead),
                    (s = `Two ${e.lead.name}s, ${10 * Math.round((20 * e.gap) / 10)} m apart`),
                    (l = "Bunching: the one behind has caught up"));
                }
                if ("rail" === t || "tram" === t) {
                  const e =
                      "tram" === t
                        ? "tram"
                        : Math.random() < 0.5
                          ? "metro"
                          : "train",
                    i = N.veh.filter(
                      (t) => t.mode === e && !t.lay && t.li >= 0,
                    );
                  if (!i.length) continue;
                  ((a = i[Math.floor(Math.random() * i.length)]),
                    (s = `${kt(a.mode)} ${a.name}`),
                    (l =
                      (u[a.li].desc || "") +
                      (a.delay >= 60 ? ` · ${C(a.delay)}` : " · on time")));
                }
                if (a) {
                  ((Yt.follow = a.i),
                    G(a.x, a.y, q.fit * ("bunch" === t ? 7 : 5)),
                    Ut(s, l));
                  break;
                }
              }
            }
            // Reduced motion: the camera stays put instead of following a vehicle.
            if (null != Yt.follow && !z && !reduceMotion.matches) {
              const t = V(Yt.follow);
              t &&
                ((q.x += 0.04 * (J / 2 - t.x * q.s - q.x)),
                (q.y += 0.04 * (_ / 2 - t.y * q.s - q.y)));
            }
          }
        })(n),
        Z(Lt),
        Lt.draw(O, N, pt),
        null != j.sel && "trails" !== Lt.id)
      ) {
        const t = V(j.sel);
        t &&
          (O.beginPath(),
          O.arc(tt(t.x), et(t.y), ht() + 6, 0, 6.283),
          (O.strokeStyle = getComputedStyle(
            document.documentElement,
          ).getPropertyValue("--accent")),
          (O.lineWidth = 2),
          O.stroke());
      }
      if (
        (n - St > 450 &&
          ((St = n),
          Lt.update && Lt.update(N, pt),
          (function () {
            if ("live" === j.source && A.gotFirst) {
              // PAU-6: notice a feed that has gone quiet.
              const quiet = Date.now() - (A.lastMsg || Date.now());
              if (quiet > 6e4)
                return void Bt("Lost the live HSL feed");
              if (quiet > 15e3)
                return void (
                  (Et.className = "src wait"),
                  (Ht.textContent = "Reconnecting to HSL")
                );
              Et.className = "src live";
              let t = 0;
              for (let e = 0; e < b; e++) g[e] && g[e].alive && t++;
              Ht.textContent =
                "Live · " + t.toLocaleString("en-GB") + " vehicles";
            }
          })()),
        qt.classList.toggle("on", j.live),
        qt.setAttribute("aria-pressed", j.live),
        j.live || !w.length)
      )
        Dt.value = 1e3;
      else {
        const t = _t();
        Dt.value = Math.round(((j.cursorT - t) / Math.max(1, y - t)) * 1e3);
      }
      ((Jt.textContent = (j.live ? "" : "↺ ") + H(N.t)),
        requestAnimationFrame(t));
    }));
})();
