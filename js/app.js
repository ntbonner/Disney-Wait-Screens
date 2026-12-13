/* Resort wait sign — TV web app.
   Static files only. Wait times: ThemeParks.wiki. Fireworks video: YouTube's player.
   Remote: arrows 37–40 (and Android DPAD 19–22), OK 13/23, Back 8/27/4.
   Fireworks channels live in data/fireworks-channels.json.
   CHANNELS below is the fallback if that file cannot be read. */
(function () {
  "use strict";

  /* Sorcerer Radio public HTTPS streams (their own player publishes these).
     Loop'd is park area music. Atmospheres is park atmosphere beds.
     Verified 2026-12-13: both return audio/mpeg over HTTPS, and Loop'd
     now-playing XML allows cross-origin reads. */
  var STATIONS = [
    { id: "loopd", name: "Loop'd", detail: "Disney park area music", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R4852369_SC", mount: "SP_R4852369" },
    { id: "atmospheres", name: "Atmospheres", detail: "Park atmosphere", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R3956612_SC", mount: "SP_R3956612" },
    { id: "sorcerer", name: "Sorcerer Radio", detail: "Disney music channel", url: "https://samcloud.spacial.com/api/listen?sid=67046&m=sc&rid=155533&t=ssl", mount: "SAM05AAC015" }
  ];
  var CHANNELS = [
    { id: "UCAjpFyA7FCRoGOuj5i4kq9g", name: "ResortTV1" },
    { id: "UCuQTzvsd_G7BxzISFgB-hxA", name: "Tony o Tower" },
    { id: "UCvweVVA1L3rFHGhXfDDP6oQ", name: "GloriaSwansong" },
    { id: "UCMZD47KpFn2u-jlJEzk8KmQ", name: "Oldmandisney" },
    { id: "UCFVMYZTVSjiJ8MeE3O-igkg", name: "Fun to be Free" }
  ];
  var channelCatalog = CHANNELS.map(function (c) { return { id: c.id, name: c.name }; });
  var channelsReady = Promise.resolve();

  var PARKS = {
    mk:    { id: "75ea578a-adc8-4116-a54d-dccb60765ef9", name: "Magic Kingdom", short: "Magic Kingdom", a: "#5b8cff", b: "#b06bff" },
    epcot: { id: "47f90d2c-e191-4239-a466-5892ef59a88b", name: "EPCOT", short: "EPCOT", a: "#22d3c5", b: "#4f8dff" },
    hs:    { id: "288747d1-8b4f-4a64-867e-ea7c9b27bad8", name: "Hollywood Studios", short: "Hollywood Studios", a: "#ff4d8d", b: "#ff9a2e" },
    ak:    { id: "1c84a229-8862-4648-9c71-378ddd2c7693", name: "Animal Kingdom", short: "Animal Kingdom", a: "#4ade80", b: "#f5b82e" }
  };
  var PARK_ORDER = ["mk", "epcot", "hs", "ak"];
  var ALIAS = { magickingdom: "mk", magic: "mk", hollywoodstudios: "hs", hollywood: "hs", dhs: "hs", animalkingdom: "ak", animal: "ak", dak: "ak" };
  var ZONES = {
    eastern:  { std: -5, s: "EST", d: "EDT" },
    central:  { std: -6, s: "CST", d: "CDT" },
    mountain: { std: -7, s: "MST", d: "MDT" },
    pacific:  { std: -8, s: "PST", d: "PDT" }
  };
  var ZALIAS = { "america/new_york": "eastern", et: "eastern", est: "eastern", "america/chicago": "central", ct: "central", cst: "central", "america/denver": "mountain", mt: "mountain", "america/los_angeles": "pacific", pt: "pacific" };
  var HEA_ID = "22b78ed9-a692-47cb-b6a4-6d1224ff67e3";
  var MINNIE_ID = "bb28947d-a747-44f0-ac71-1fa8188f4cee";
  var MK_ID = "75ea578a-adc8-4116-a54d-dccb60765ef9";
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var STORE_KEY = "wsign_settings";
  var PLAN_TYPES = [
    { id: "park", label: "Park Day", icon: "🏰", color: "#5b8cff" },
    { id: "restaurant", label: "Restaurant", icon: "🍽️", color: "#ff9a2e" },
    { id: "resort", label: "Resort Day", icon: "🏨", color: "#22d3c5" },
    { id: "food", label: "Food Plan", icon: "🍦", color: "#b06bff" },
    { id: "ll", label: "Lightning Lane", icon: "⚡", color: "#ffd978" },
    { id: "other", label: "Other", icon: "✨", color: "#d6dcff" }
  ];
  var CACHE_KEY = "wsign_cache";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"'`\u2018\u2019\u201C\u201D]/g, function (c) {
      return {
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
        "`": "&#96;", "\u2018": "&#8216;", "\u2019": "&#8217;",
        "\u201C": "&#8220;", "\u201D": "&#8221;"
      }[c];
    });
  }
  function guard(label, fn) {
    try { return fn(); }
    catch (err) {
      try { console.error(label, err); } catch (e) {}
      return err;
    }
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function params() {
    var out = {}, s = location.search.replace(/^\?/, "");
    if (!s) return out;
    s.split("&").forEach(function (part) {
      if (!part) return;
      var kv = part.split("=");
      var k = dec(kv[0]);
      var v = kv.length > 1 ? dec(kv.slice(1).join("=")) : "";
      out[k] = v;
    });
    return out;
  }
  function dec(s) { try { return decodeURIComponent(s.replace(/\+/g, " ")); } catch (e) { return s; } }
  function has(q, n) { return Object.prototype.hasOwnProperty.call(q, n); }

  var Q = params();
  function flag(v, def) { return v === undefined || v === "" ? def : v !== "0"; }

  function parseParks(text) {
    var keys = [];
    String(text || "").split(",").forEach(function (s) {
      s = s.replace(/^\s+|\s+$/g, "").toLowerCase();
      s = ALIAS[s] || s;
      if (PARKS[s] && keys.indexOf(s) < 0) keys.push(s);
    });
    return keys;
  }

  function loadStored() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "null") || {}; }
    catch (e) { return {}; }
  }
  function writeStored(obj) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(obj)); return true; }
    catch (e) { return false; }
  }
  function patchStored(partial) {
    var cur = loadStored();
    Object.keys(partial).forEach(function (k) { cur[k] = partial[k]; });
    return writeStored(cur);
  }

  function buildConfig() {
    var stored = loadStored();
    var zk = (Q.tz || "eastern").toLowerCase();
    zk = ZALIAS[zk] || zk;
    if (!ZONES[zk]) zk = "eastern";
    var parks = (stored.parks && stored.parks.length) ? stored.parks.filter(function (k) { return PARKS[k]; }) : PARK_ORDER.slice();
    if (has(Q, "parks")) parks = parseParks(Q.parks);
    if (!parks.length) parks = PARK_ORDER.slice();
    var rotate = parseFloat(stored.rotate);
    if (isNaN(rotate)) rotate = 25;
    if (has(Q, "rotate")) rotate = parseFloat(Q.rotate);
    if (isNaN(rotate)) rotate = 25;
    var autoscroll = typeof stored.autoscroll === "boolean" ? stored.autoscroll : true;
    if (has(Q, "autoscroll")) autoscroll = flag(Q.autoscroll, true);
    else if (has(Q, "scroll")) autoscroll = flag(Q.scroll, true);
    var fwauto = typeof stored.fwauto === "boolean" ? stored.fwauto : true;
    if (has(Q, "fwauto")) fwauto = flag(Q.fwauto, true);
    var name = stored.name || "";
    if (has(Q, "name")) name = Q.name;
    else if (has(Q, "family")) name = Q.family;
    var trip = stored.trip || "";
    if (has(Q, "trip")) trip = Q.trip;
    var hidebar = stored.hidebar === true;
    if (has(Q, "hidebar")) hidebar = Q.hidebar === "1" || Q.hidebar === "true";
    var music = stored.music === "radio" || stored.music === "youtube" ? stored.music : "off";
    if (has(Q, "music")) {
      var mv = String(Q.music || "").toLowerCase();
      music = mv === "radio" || mv === "youtube" ? mv : "off";
    }
    var musicStation = STATIONS.some(function (s) { return s.id === stored.musicStation; }) ? stored.musicStation : "loopd";
    var musicUrl = stored.musicUrl || "";
    if (has(Q, "musicurl")) musicUrl = Q.musicurl;
    var musicyt = String(stored.musicyt || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
    if (has(Q, "musicyt")) musicyt = String(Q.musicyt || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
    var vol = parseFloat(stored.vol);
    if (isNaN(vol)) vol = 40;
    if (has(Q, "vol")) vol = parseFloat(Q.vol);
    if (isNaN(vol)) vol = 40;
    var resort = stored.resort || "contemporary";
    if (has(Q, "resort")) resort = String(Q.resort || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
    var matchMusic = stored.matchMusic !== false && stored.resortMusic !== false;
    if (has(Q, "matchmusic")) matchMusic = Q.matchmusic !== "0";
    else if (has(Q, "resortmusic")) matchMusic = Q.resortmusic !== "0";
    var refreshMin = parseFloat(Q.refresh);
    if (isNaN(refreshMin)) refreshMin = 5;
    var cols = parseFloat(Q.cols);
    var channels = null;
    if (has(Q, "channels")) {
      channels = Q.channels.split(",").map(function (s) { return s.trim(); }).filter(function (s) { return /^UC[\w-]{10,}$/.test(s); });
      if (!channels.length) channels = null;
    }
    return {
      name: String(name || "").replace(/^\s+|\s+$/g, "").slice(0, 40),
      trip: /^\d{4}-\d{2}-\d{2}$/.test(trip) ? trip : "",
      hidebar: hidebar,
      music: music,
      musicPref: stored.musicPref === "youtube" ? "youtube" : (stored.musicPref === "radio" ? "radio" : (music === "youtube" ? "youtube" : "radio")),
      musicStation: musicStation,
      musicUrl: musicUrl,
      musicyt: musicyt,
      vol: clamp(vol, 0, 100),
      musicStarted: stored.musicStarted === true,
      resort: resort,
      planItems: collectPlanItems(stored, Q, trip),
      ll: Q.ll === "1",
      matchMusic: matchMusic,
      parks: parks,
      rotate: clamp(rotate, 10, 300),
      autoscroll: autoscroll,
      fwauto: fwauto,
      refreshMs: clamp(refreshMin, 1, 120) * 60000,
      sort: (Q.sort || "wait").toLowerCase() === "name" ? "name" : "wait",
      showClosed: Q.closed !== "0",
      nowait: Q.nowait === "1",
      meets: Q.meets === "1",
      cols: isNaN(cols) ? 3 : clamp(Math.round(cols), 2, 4),
      colsFixed: has(Q, "cols"),
      h24: Q.clock === "24",
      zoneKey: zk,
      title: has(Q, "title") ? Q.title : "Walt Disney World · Live Wait Times",
      fx: Q.fx !== "0",
      api: (Q.api || "https://api.themeparks.wiki/v1").replace(/\/+$/, ""),
      yt: (Q.yt || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 20),
      ytkey: Q.ytkey || "",
      demo: Q.demo || "",
      channels: channels
    };
  }

  var cfg = buildConfig();
  var ZONE = ZONES[cfg.zoneKey];
  cfg.planItems.forEach(function (p) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date)) p.date = cfg.trip || todayStr();
  });
  if (!Array.isArray(loadStored().planItems)) patchStored({ planItems: cfg.planItems, plans: "", dining: "" });
  (function rememberUrl() {
    var patch = {};
    if (has(Q, "name") || has(Q, "family")) patch.name = cfg.name;
    if (has(Q, "trip")) patch.trip = cfg.trip;
    if (has(Q, "hidebar")) patch.hidebar = cfg.hidebar;
    if (has(Q, "music")) patch.music = cfg.music;
    if (has(Q, "musicurl")) patch.musicUrl = cfg.musicUrl;
    if (has(Q, "musicyt")) patch.musicyt = cfg.musicyt;
    if (has(Q, "vol")) patch.vol = cfg.vol;
    if (has(Q, "resort")) patch.resort = cfg.resort;
    if (has(Q, "plans") || has(Q, "dining")) {
      patch.planItems = cfg.planItems;
      patch.plans = "";
      patch.dining = "";
    }
    if (has(Q, "matchmusic") || has(Q, "resortmusic")) patch.matchMusic = cfg.matchMusic;
    if (Object.keys(patch).length) patchStored(patch);
  })();
  function vacationLead(name) {
    var n = String(name || "").replace(/^\s+|\s+$/g, "");
    if (!n) return "Your Vacation Begins In...";
    return "Vacation for " + n + " begins in...";
  }

  function nthSunday(y, month, n) {
    var dow = new Date(Date.UTC(y, month, 1)).getUTCDay();
    return 1 + ((7 - dow) % 7) + 7 * (n - 1);
  }
  function isDST(ms) {
    var y = new Date(ms + ZONE.std * 3600000).getUTCFullYear();
    var start = Date.UTC(y, 2, nthSunday(y, 2, 2), 2 - ZONE.std);
    var end = Date.UTC(y, 10, nthSunday(y, 10, 1), 2 - (ZONE.std + 1));
    return ms >= start && ms < end;
  }
  function local(ms) { return new Date(ms + (ZONE.std + (isDST(ms) ? 1 : 0)) * 3600000); }
  function zoneAbbr(ms) { return isDST(ms === undefined ? Date.now() : ms) ? ZONE.d : ZONE.s; }
  function timeParts(ms) {
    var d = local(ms), h = d.getUTCHours(), m = d.getUTCMinutes();
    if (cfg.h24) return { t: pad(h) + ":" + pad(m), ap: "" };
    return { t: (h % 12 || 12) + ":" + pad(m), ap: h < 12 ? "AM" : "PM" };
  }
  function tmPlain(ms) { var p = timeParts(ms); return p.ap ? p.t + "\u00a0" + p.ap : p.t; }
  function todayStr() {
    var d = local(Date.now());
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  function dateLabel(ms) {
    var d = local(ms);
    return DAYS[d.getUTCDay()] + ", " + MONTHS[d.getUTCMonth()] + " " + d.getUTCDate();
  }
  function dateKey(ms) {
    var d = local(ms);
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  function longDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return DAYS[dt.getUTCDay()] + ", " + MONTHS[dt.getUTCMonth()] + " " + dt.getUTCDate() + ", " + dt.getUTCFullYear();
  }
  function daysUntil(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return null;
    var a = Date.parse(todayStr() + "T00:00:00Z");
    var b = Date.parse(iso + "T00:00:00Z");
    return Math.round((b - a) / 86400000);
  }
  function parseISO(s) {
    var t = Date.parse(s);
    return isNaN(t) ? NaN : t;
  }

  function getJSON(url) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 20000);
    return fetch(url, { signal: ctrl.signal }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).finally(function () { clearTimeout(timer); });
  }

  /* ---------- runtime state ---------- */
  var keys = cfg.parks.slice();
  var data = {};
  var sched = {};
  var lastOK = 0, failCount = 0, refreshTimer = null;
  var pi = 0, page = 0, slideStart = Date.now(), slideDur = cfg.rotate * 1000;
  var userPaused = false;
  var mode = "board";
  var spotName = "";
  var screen = "home";
  var lastScreen = "home";
  var overlayOpen = false;
  var dismissedStart = null;
  var autoSessionStart = 0;
  var fwAutoUntil = 0;
  var fwReturn = "parks";
  var shows = [];
  var audioCtx = null;
  var skyRAF = 0;
  var sparks = [];
  var draftRotate = cfg.rotate;

  var demoShow = null;
  if (cfg.demo === "showtime") {
    demoShow = { id: "demo", name: "Happily Ever After", start: Date.now() + 10 * 60 * 1000 };
  }

  try {
    var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (cached && cached.data && Date.now() - cached.t < 3600000) {
      data = cached.data;
      sched = cached.sched || {};
      lastOK = cached.t;
    }
  } catch (e) {}

  function saveCache() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: lastOK, data: data, sched: sched })); } catch (e) {}
  }

  function applyChannelFile(j) {
    var rows = (j && j.channels) || [];
    var next = [];
    rows.forEach(function (row) {
      if (!row || typeof row.channelId !== "string") return;
      var id = row.channelId.trim();
      if (!/^UC[\w-]{22}$/.test(id)) return;
      var name = String(row.name || id).trim();
      next.push({ id: id, name: name || id });
    });
    if (!next.length) return;
    channelCatalog = next;
    var screenEl = $("screen-fireworks");
    if (screenEl) screenEl.setAttribute("data-fw-channels", String(next.length));
  }

  function channelList() {
    var source = channelCatalog;
    if (!cfg.channels) return source.slice();
    return cfg.channels.map(function (id) {
      var known = source.filter(function (c) { return c.id === id; })[0];
      return known || { id: id, name: id };
    });
  }

  /* ---------- fetching ---------- */
  function loadLive(key) {
    return getJSON(cfg.api + "/entity/" + PARKS[key].id + "/live").then(function (j) {
      var rows = [], ll = [], eateries = [];
      (j.liveData || []).forEach(function (e) {
        var q = e.queue || {};
        if (e.entityType === "RESTAURANT") eateries.push({ n: e.name, s: e.status || "" });
        if (q.RETURN_TIME || q.PAID_RETURN_TIME) {
          ll.push({ n: e.name, kind: e.entityType, ride: e.status || "", mp: q.RETURN_TIME || null, sp: q.PAID_RETURN_TIME || null });
        }
        var sq = q.STANDBY;
        var w = (sq && sq.waitTime !== null && sq.waitTime !== undefined) ? sq.waitTime : null;
        var isAttr = e.entityType === "ATTRACTION";
        var isMeet = cfg.meets && e.entityType === "SHOW" && w !== null;
        if (!isAttr && !isMeet) return;
        if (!cfg.nowait && e.status === "OPERATING" && w === null) return;
        rows.push({ n: e.name, s: e.status || "CLOSED", w: w, m: isMeet });
      });
      data[key] = { rows: rows, ll: ll, eateries: eateries, fetched: Date.now() };
      return true;
    }).catch(function () { return false; });
  }

  function loadSched(key) {
    var today = todayStr(), s = sched[key];
    if (s && s.date === today && Date.now() - s.fetched < 1800000) return Promise.resolve();
    return getJSON(cfg.api + "/entity/" + PARKS[key].id + "/schedule").then(function (j) {
      var items = [];
      (j.schedule || []).forEach(function (it) {
        if (it.date === today) items.push({ type: it.type, d: it.description || "", o: it.openingTime, c: it.closingTime });
      });
      sched[key] = { date: today, fetched: Date.now(), items: items };
    }).catch(function () {});
  }

  function considerShow(e, bucket) {
    if (!e || !e.name) return;
    if (e.entityType && e.entityType !== "SHOW") return;
    if (!/fireworks|happily ever after/i.test(e.name)) return;
    (e.showtimes || []).forEach(function (st) {
      var start = parseISO(st.startTime);
      if (isNaN(start)) return;
      bucket.push({ id: e.id, name: e.name, start: start });
    });
  }

  function loadShows() {
    if (demoShow) return Promise.resolve();
    return Promise.all([
      getJSON(cfg.api + "/entity/" + HEA_ID + "/live").catch(function () { return null; }),
      getJSON(cfg.api + "/entity/" + MINNIE_ID + "/live").catch(function () { return null; }),
      getJSON(cfg.api + "/entity/" + MK_ID + "/live").catch(function () { return null; })
    ]).then(function (parts) {
      var bucket = [];
      parts.forEach(function (entity) {
        if (!entity) return;
        considerShow(entity, bucket);
        (entity.liveData || []).forEach(function (e) { considerShow(e, bucket); });
      });
      var seen = {};
      shows = [];
      bucket.forEach(function (s) {
        var k = s.name + "@" + s.start;
        if (seen[k]) return;
        seen[k] = true;
        if (dateKey(s.start) === todayStr()) shows.push(s);
      });
      shows.sort(function (a, b) { return a.start - b.start; });
    });
  }

  var menus = null;
  var DEST_ID = "e957da41-3552-4cf6-b636-5babc5cbc4e5";
  var DINE_URL = {
    mk: "https://disneyworld.disney.go.com/dining/magic-kingdom/",
    epcot: "https://disneyworld.disney.go.com/dining/epcot/",
    hs: "https://disneyworld.disney.go.com/dining/hollywood-studios/",
    ak: "https://disneyworld.disney.go.com/dining/animal-kingdom/"
  };
  function loadMenus() {
    if (menus && Date.now() - menus.fetched < 6 * 3600000) return Promise.resolve();
    return getJSON(cfg.api + "/entity/" + DEST_ID + "/children").then(function (j) {
      var byId = {};
      Object.keys(PARKS).forEach(function (k) { byId[PARKS[k].id] = k; });
      var lists = {};
      Object.keys(PARKS).forEach(function (k) { lists[k] = []; });
      (j.children || []).forEach(function (c) {
        if (c.entityType !== "RESTAURANT") return;
        var k = byId[c.parentId];
        if (k) lists[k].push({ n: c.name, id: c.id });
      });
      menus = { lists: lists, fetched: Date.now() };
    }).catch(function () {});
  }

  function refreshAll() {
    clearTimeout(refreshTimer);
    var anyOK = false;
    Promise.all(keys.map(function (k) {
      return loadLive(k).then(function (ok) {
        if (ok) anyOK = true;
        return loadSched(k);
      });
    })).then(function () { return loadShows(); }).then(function () { return loadMenus(); }).then(function () {
      if (anyOK) { lastOK = Date.now(); failCount = 0; saveCache(); }
      else failCount++;
      var wait = anyOK ? cfg.refreshMs : Math.min(30000 * Math.pow(2, Math.max(0, failCount - 1)), 180000);
      refreshTimer = setTimeout(refreshAll, wait);
      renderDynamic();
    }).catch(function () {
      failCount++;
      refreshTimer = setTimeout(refreshAll, 30000);
    });
  }

  /* ---------- showtime phase ---------- */
  function currentShow() {
    if (demoShow) return { show: demoShow, phase: "soon" };
    var now = Date.now();
    var active = null, upcoming = null, past = null;
    shows.forEach(function (s) {
      if (now >= s.start && now < s.start + 25 * 60000) active = s;
      else if (s.start > now && !upcoming) upcoming = s;
      else if (s.start <= now) past = s;
    });
    if (active) return { show: active, phase: "live" };
    if (upcoming) return { show: upcoming, phase: (upcoming.start - now) <= 10 * 60000 ? "soon" : "later" };
    if (past) return { show: past, phase: "done" };
    return { show: null, phase: "none" };
  }

  function fireworksLine(info) {
    if (!info.show) return "No fireworks posted for tonight";
    var when = tmPlain(info.show.start);
    if (info.phase === "live") return info.show.name + " is on now";
    if (info.phase === "done") return "Fireworks tonight at " + when;
    return "Fireworks tonight at " + when;
  }

  function shortShowName(name) {
    if (/happily ever after/i.test(name)) return "Happily Ever After";
    if (/minnie/i.test(name) && /firework/i.test(name)) return "Minnie's Wonderful Christmastime Fireworks";
    return name;
  }

  /* ---------- board math ---------- */
  function rank(r) {
    if (r.s === "OPERATING") return 0;
    if (r.s === "DOWN") return 1;
    if (r.s === "REFURBISHMENT") return 2;
    return 3;
  }
  function buildRows(key) {
    var d = data[key];
    if (!d) return [];
    var rows = d.rows.filter(function (r) { return cfg.showClosed || r.s === "OPERATING" || r.s === "DOWN"; });
    rows.sort(function (a, b) {
      var ra = rank(a), rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (cfg.sort !== "name" && ra === 0) {
        var wa = a.w === null ? -1 : a.w, wb = b.w === null ? -1 : b.w;
        if (wa !== wb) return wb - wa;
      }
      return a.n < b.n ? -1 : a.n > b.n ? 1 : 0;
    });
    return rows;
  }
  function level(w) { return w < 20 ? "g" : w < 40 ? "y" : w < 60 ? "o" : "r"; }
  function colsFor(n) { return (!cfg.colsFixed && n <= 16) ? 2 : cfg.cols; }
  function rowsThatFit(gridH) {
    var gap = 6, minRh = 44;
    var h = gridH > 80 ? gridH : 520;
    return Math.max(5, Math.min(10, Math.floor((h + gap) / (minRh + gap))));
  }
  function pagesFor(key) {
    var grid = $("grid");
    var h = grid && grid.clientHeight > 80 ? grid.clientHeight : 520;
    var n = buildRows(key).length;
    return Math.max(1, Math.ceil(n / (rowsThatFit(h) * colsFor(n))) || 1);
  }
  function hoursInfo(key) {
    var s = sched[key], op = null, extra = [];
    if (s && s.date === todayStr()) s.items.forEach(function (x) {
      if (x.type === "OPERATING") op = x;
      else if (x.type === "TICKETED_EVENT" || x.type === "EXTRA_HOURS" || x.type === "INFO" || x.type === "PARADE" || x.type === "EVENT") extra.push(x);
    });
    return { op: op, extra: extra, known: !!(s && s.date === todayStr()) };
  }
  function statusOf(op) {
    if (!op) return { cls: "", label: "", text: "" };
    var now = Date.now(), o = parseISO(op.o), c = parseISO(op.c);
    var text = "Today " + tmPlain(o) + " – " + tmPlain(c);
    if (now >= o && now < c) return { cls: "st-open", label: "Open", text: text, o: o, c: c };
    if (now < o) return { cls: "st-pre", label: "Opens soon", text: text, o: o, c: c };
    return { cls: "st-closed", label: "Closed", text: text, o: o, c: c };
  }
  function parkSummary(key) {
    var d = data[key];
    if (!d) return { open: 0, all: 0, avg: null, top: null };
    var all = d.rows.filter(function (r) { return !r.m; });
    var open = all.filter(function (r) { return r.s === "OPERATING"; });
    var waits = open.filter(function (r) { return r.w !== null; });
    var avg = waits.length ? Math.round(waits.reduce(function (s, r) { return s + r.w; }, 0) / waits.length) : null;
    var top = waits.slice().sort(function (a, b) { return b.w - a.w; })[0] || null;
    return { open: open.length, all: all.length, down: all.filter(function (r) { return r.s === "DOWN"; }).length, avg: avg, top: top };
  }

  /* ---------- render shared chrome ---------- */
  function renderChrome() {
    var welcome = $("welcome"), sub = $("sublabel");
    if (cfg.name) {
      welcome.textContent = "Welcome, " + cfg.name;
      sub.textContent = cfg.title;
    } else {
      welcome.textContent = cfg.title;
      sub.textContent = "Live wait times";
    }
    var info = currentShow();
    var line = fireworksLine(info);
    $("fwline").textContent = (screen === "home" || screen === "parks") ? line : "";
    $("fwline").style.visibility = (screen === "home" || screen === "parks") ? "visible" : "hidden";
    var p = timeParts(Date.now());
    $("clock").innerHTML = esc(p.t) + (p.ap ? "<small>" + esc(p.ap) + "</small>" : "");
    $("date").textContent = dateLabel(Date.now()) + "  ·  " + zoneAbbr();
    updateBanner(info);
    maybeAutoSwitch(info);
  }

  function updateBanner(info) {
    var el = $("preshow");
    var showIt = cfg.fwauto && info.phase === "soon" && info.show && dismissedStart !== info.show.start && screen !== "fireworks" && screen !== "settings";
    if (!showIt) {
      el.classList.remove("open");
      el.hidden = true;
      return;
    }
    var mins = Math.max(1, Math.round((info.show.start - Date.now()) / 60000));
    $("preshow-text").textContent = shortShowName(info.show.name) + " starts in " + mins + " min. Press OK to watch.";
    if (el.hidden) {
      el.hidden = false;
      requestAnimationFrame(function () { el.classList.add("open"); });
    }
  }

  function dismissBanner() {
    var info = currentShow();
    if (info.show) dismissedStart = info.show.start;
    $("preshow").classList.remove("open");
    $("preshow").hidden = true;
  }

  function maybeAutoSwitch(info) {
    if (cfg.demo === "showtime") return;
    if (fwAutoUntil && Date.now() >= fwAutoUntil) {
      fwAutoUntil = 0;
      autoSessionStart = 0;
      if (screen === "fireworks") showScreen(fwReturn || "parks");
      return;
    }
    if (!cfg.fwauto || !info.show || info.phase !== "live") return;
    if (autoSessionStart === info.show.start) return;
    autoSessionStart = info.show.start;
    fwAutoUntil = info.show.start + 25 * 60000;
    fwReturn = (screen === "fireworks" || screen === "settings") ? "parks" : screen;
    dismissBanner();
    showScreen("fireworks");
  }

  function watchFireworks() {
    dismissBanner();
    showScreen("fireworks");
  }

  /* ---------- home / resort ---------- */
  function makeCard(key, withList) {
    var park = PARKS[key];
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "park-card";
    btn.tabIndex = 0;
    btn.setAttribute("data-park", key);
    var info = hoursInfo(key);
    var st = statusOf(info.op);
    var sum = parkSummary(key);
    var html = '<span class="bar" style="background:' + park.a + '"></span>';
    html += "<h3>" + esc(park.name) + "</h3>";
    if (st.label) html += '<span class="st ' + st.cls + '">' + esc(st.label) + "</span>";
    html += '<span class="hrs">' + esc(st.text || (info.known ? "Hours not posted for today" : "Loading hours…")) + "</span>";
    if (!withList && sum.all) {
      var meta = sum.open + " of " + sum.all + " open";
      if (sum.avg !== null) meta += " · avg " + sum.avg + " min";
      if (sum.top && sum.top.w > 0) meta += " · longest " + sum.top.n + " " + sum.top.w;
      html += '<span class="meta">' + esc(meta) + "</span>";
    }
    if (withList) {
      html += "<ul>";
      var extras = info.extra.slice(0, 6);
      if (!extras.length) html += "<li>No extra events posted.</li>";
      extras.forEach(function (x) {
        var t = (x.d || "Event") + " " + (x.o ? tmPlain(parseISO(x.o)) : "");
        if (x.c) t += "–" + tmPlain(parseISO(x.c));
        html += "<li>" + esc(t) + "</li>";
      });
      html += "</ul>";
    }
    btn.innerHTML = html;
    btn.addEventListener("click", function () {
      var idx = keys.indexOf(key);
      if (idx >= 0) { pi = idx; page = 0; }
      mode = "board";
      showScreen("parks");
    });
    return btn;
  }

  function renderHome() {
    guard("home", function () { renderHomeNow(); });
  }
  function renderHomeNow() {
    var info = currentShow();
    if (!info.show) $("home-show").textContent = "No fireworks posted for tonight";
    else if (info.phase === "live") $("home-show").textContent = shortShowName(info.show.name) + " is on now";
    else $("home-show").textContent = shortShowName(info.show.name);
    var trip = $("home-trip");
    var n = daysUntil(cfg.trip);
    if (n === null) trip.textContent = "Set a trip date to count down.";
    else if (n > 1) trip.textContent = n + " days to go.";
    else if (n === 1) trip.textContent = "1 day to go.";
    else if (n === 0) trip.textContent = "The trip starts today.";
    else trip.textContent = "You’re on the trip.";
    var box = $("home-cards");
    box.innerHTML = "";
    keys.forEach(function (k) { box.appendChild(makeCard(k, false)); });
    renderHomePlans();
  }

  var resortList = [];
  var schedTried = {};
  function currentResort() {
    var found = resortList.filter(function (r) { return r.id === cfg.resort; })[0];
    return found || resortList[0] || null;
  }
  function renderResort() {
    if (guard("resort", function () { renderResortNow(); })) {
      var title = $("resort-title");
      if (title) title.textContent = "This resort couldn't be drawn. The rest of the sign is fine.";
    }
  }
  function renderResortNow() {
    var focusLabel = document.activeElement && document.activeElement.closest && document.activeElement.closest("#resort-picker")
      ? document.activeElement.textContent : "";
    var picker = $("resort-picker");
    picker.innerHTML = "";
    if (!resortList.length) {
      $("resort-title").textContent = "Loading resorts…";
      $("resort-disclaimer").textContent = "";
      $("resort-live").innerHTML = "";
      $("resort-acts").innerHTML = "";
      $("resort-plans").innerHTML = "";
      return;
    }
    resortList.forEach(function (r) {
      var b = document.createElement("button");
      b.type = "button";
      b.tabIndex = 0;
      b.textContent = r.name.replace(/^Disney's /, "");
      b.setAttribute("aria-current", r.id === (currentResort() && currentResort().id) ? "true" : "false");
      b.addEventListener("click", function () {
        cfg.resort = r.id;
        patchStored({ resort: cfg.resort });
        renderResort();
        updateShare();
      });
      picker.appendChild(b);
    });
    var r = currentResort();
    $("resort-kicker").textContent = r.area || "";
    $("resort-kicker").style.color = r.accent || "#ffd978";
    $("resort-title").textContent = r.name;
    $("stage").classList.toggle("matched-music", !!(cfg.matchMusic && cfg.musicStarted && cfg.music !== "off" && cleanVideoId(r.musicyt)));
    $("resort-disclaimer").textContent = "Typical activities, check the My Disney Experience app for today's times.";
    var live = $("resort-live");
    live.innerHTML = "";
    var info = currentShow();
    var fwCard = document.createElement("div");
    fwCard.className = "live-card";
    fwCard.style.borderLeftColor = "#ffd978";
    fwCard.innerHTML = "<h3>Tonight</h3><p>" + esc(fireworksLine(info)) + "</p>";
    live.appendChild(fwCard);
    var tr = document.createElement("div");
    tr.className = "live-card";
    tr.style.borderLeftColor = r.accent || "#5b8cff";
    tr.innerHTML = "<h3>Getting to the parks</h3><p>" + esc(r.transport || "") + "</p>";
    live.appendChild(tr);
    (r.parks || []).forEach(function (k) {
      if (!PARKS[k]) return;
      var card = document.createElement("div");
      card.className = "live-card";
      card.style.borderLeftColor = PARKS[k].a;
      var hours = hoursInfo(k);
      var st = statusOf(hours.op);
      card.innerHTML = "<h3>" + esc(PARKS[k].name) + "</h3><p>" + esc(st.text || (hours.known ? "Hours not posted for today" : "Loading hours…")) + "</p>";
      live.appendChild(card);
      if (!hours.known && !schedTried[k]) {
        schedTried[k] = true;
        loadSched(k).then(function () { if (screen === "resort") renderResort(); });
      }
    });
    var resBox = $("resort-res");
    resBox.innerHTML = "";
    var mine = sortedPlans().filter(function (item) { return planMatchesResort(item, r); });
    var upcoming = nextPlan(mine);
    if (!upcoming) {
      var none = document.createElement("li");
      none.textContent = "No plans saved for this resort.";
      resBox.appendChild(none);
    } else {
      var li = document.createElement("li");
      li.className = "res-item next";
      li.appendChild(document.createTextNode(planSummary(upcoming) + " · "));
      var sm = document.createElement("span");
      sm.setAttribute("data-countdown", String(planAt(upcoming) || ""));
      sm.textContent = countdownLabel(planAt(upcoming));
      li.appendChild(sm);
      resBox.appendChild(li);
    }
    var eats = $("resort-eats");
    eats.innerHTML = "";
    (r.restaurants || []).forEach(function (name) {
      var li = document.createElement("li");
      li.textContent = name;
      eats.appendChild(li);
    });
    drawQr($("resort-qr"), r.diningUrl || "https://disneyworld.disney.go.com/dining/");
    var plans = $("resort-plans");
    plans.textContent = "";
    if (!mine.length) {
      var empty = document.createElement("li");
      empty.textContent = "No plans for this resort yet. Add them in Settings.";
      plans.appendChild(empty);
    }
    mine.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = typeMeta(item.type).icon + " " + shortPlanDate(item.date) + " · " + formatPlanTime(item) + (item.note ? " · " + item.note : "") + (planPlace(item) && item.type !== "resort" ? " · " + planPlace(item) : "");
      plans.appendChild(li);
    });
    var acts = $("resort-acts");
    acts.innerHTML = "";
    (r.activities || []).forEach(function (a) {
      try {
        var li = document.createElement("li");
        li.textContent = a.name || "";
        var sm = document.createElement("small");
        sm.textContent = [a.when, a.where].filter(Boolean).join(" · ");
        li.appendChild(sm);
        acts.appendChild(li);
      } catch (e) {}
    });
    if (focusLabel) {
      var again = Array.prototype.filter.call(picker.querySelectorAll("button"), function (b) { return b.textContent === focusLabel; })[0];
      if (again) again.focus();
    }
    syncMusicSource();
  }

  function renderCountdown() {
    guard("countdown", function () { renderCountdownNow(); });
  }
  function renderCountdownNow() {
    $("count-name").textContent = vacationLead(cfg.name);
    var n = daysUntil(cfg.trip);
    var num = "Set a date";
    if (n === null) num = "Set a date";
    else if (n > 1) num = n + " Days!";
    else if (n === 1) num = "1 Day!";
    else if (n === 0) num = "Today!";
    else num = "You’re here!";
    $("count-num").textContent = num;
    $("count-date").textContent = cfg.trip ? longDate(cfg.trip) : "Add a trip date in Settings, or with ?trip=YYYY-MM-DD";
    renderTripPlans();
  }

  /* ---------- parks board ---------- */
  function rowHTML(r, x, y, w, rh) {
    var cls, wt, tagFs = Math.round(rh * .34);
    var tag = r.m ? '<span class="meet" style="font-size:' + Math.round(rh * .24) + 'px">MEET</span>' : "";
    if (r.s === "OPERATING") {
      if (r.w === null) { cls = "op"; wt = '<div class="wt tag" style="font-size:' + tagFs + 'px">OPEN</div>'; }
      else { cls = level(r.w); wt = '<div class="wt" style="font-size:' + Math.round(rh * .64) + 'px">' + r.w + '<i style="font-size:' + Math.round(rh * .3) + 'px">min</i></div>'; }
    } else if (r.s === "DOWN") { cls = "dn"; wt = '<div class="wt tag" style="font-size:' + tagFs + 'px">DOWN</div>'; }
    else if (r.s === "REFURBISHMENT") { cls = "rf"; wt = '<div class="wt tag" style="font-size:' + tagFs + 'px">REFURB</div>'; }
    else { cls = "cl"; wt = '<div class="wt tag" style="font-size:' + tagFs + 'px">CLOSED</div>'; }
    var nameW = w - 22 - 8 - Math.round(rh * 2.0);
    return '<div class="row ' + cls + '" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + rh + 'px">' +
      '<div class="nm" data-rh="' + rh + '" style="width:' + nameW + 'px;height:' + rh + 'px;line-height:' + rh + 'px;font-size:' + Math.round(rh * .42) + 'px">' + tag + esc(r.n) + "</div>" + wt + "</div>";
  }

  function renderHours(key) {
    var info = hoursInfo(key), st = statusOf(info.op);
    var state = $("state"), hrs = $("hours"), chips = $("chips");
    if (!info.op) {
      state.className = ""; state.textContent = ""; state.style.display = "none";
      hrs.textContent = info.known ? "Hours not posted for today" : "";
      chips.innerHTML = "";
      return;
    }
    state.style.display = "inline-block";
    state.className = st.cls;
    state.textContent = st.label === "Closed" ? "Closed for the day" : st.label;
    hrs.textContent = st.text;
    chips.innerHTML = info.extra.slice(0, 2).map(function (x) {
      return "<span>" + esc((x.d || "Event") + " " + tmPlain(parseISO(x.o)) + (x.c ? "–" + tmPlain(parseISO(x.c)) : "")) + "</span>";
    }).join("");
  }

  function ensurePicker() {
    var box = $("picker");
    var current = Array.prototype.map.call(box.querySelectorAll("button"), function (b) { return b.getAttribute("data-park"); }).join(",");
    if (current === keys.join(",")) return;
    box.innerHTML = "";
    keys.forEach(function (k, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.tabIndex = 0;
      b.setAttribute("data-park", k);
      b.textContent = PARKS[k].name;
      b.addEventListener("click", function () { selectPark(idx); });
      box.appendChild(b);
    });
  }

  function selectPark(index) {
    if (index === pi) { renderBoard(false); return; }
    doorsThen(function () {
      pi = index;
      page = 0;
      renderBoard(true);
    });
  }

  function reservationWhen(text) {
    var m = /(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i.exec(text || "");
    if (!m) return null;
    var h = +m[1], min = +(m[2] || 0), ap = (m[3] || "").toLowerCase().replace(/\./g, "");
    if (!ap && h > 23) return null;
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (!ap && h <= 23) { /* 24-hour or ambiguous; keep the hour */ }
    if (h > 23 || min > 59) return null;
    var d = local(Date.now());
    var offset = ZONE.std + (isDST(Date.now()) ? 1 : 0);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, min) - offset * 3600000;
  }
  function typeMeta(id) {
    return PLAN_TYPES.filter(function (t) { return t.id === id; })[0] || PLAN_TYPES[5];
  }
  function trimText(value, max) {
    return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "").slice(0, max || 80);
  }
  function normalizePlan(raw, fallbackDate) {
    if (!raw || typeof raw !== "object") return null;
    var type = raw.y || raw.type || "other";
    if (!PLAN_TYPES.some(function (t) { return t.id === type; })) type = "other";
    var date = raw.d || raw.date || "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = fallbackDate || "";
    var time = raw.t || raw.time || "";
    var allDay = raw.a === 1 || raw.a === true || raw.allDay === true;
    if (!/^\d{2}:\d{2}$/.test(time)) { time = ""; allDay = true; }
    if (allDay) time = "";
    var id = trimText(raw.i || raw.id || "", 24).replace(/[^A-Za-z0-9]/g, "");
    if (!id) id = "p" + Math.random().toString(36).slice(2, 10);
    return {
      id: id,
      date: date,
      time: time,
      allDay: allDay,
      type: type,
      where: trimText(raw.w != null ? raw.w : raw.where, 80),
      park: trimText(raw.p != null ? raw.p : raw.park, 40),
      note: trimText(raw.n != null ? raw.n : raw.note, 80)
    };
  }
  function packPlan(p) {
    return { i: p.id, d: p.date, t: p.allDay ? "" : p.time, a: p.allDay ? 1 : 0, y: p.type, w: p.where || "", p: p.park || "", n: p.note || "" };
  }
  function utf8ToB64url(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlToUtf8(str) {
    var b64 = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function decodePlansParam(raw) {
    if (!raw) return null;
    try {
      var data = JSON.parse(b64urlToUtf8(raw));
      if (!Array.isArray(data)) return null;
      return data.map(function (row) { return normalizePlan(row, ""); }).filter(Boolean);
    } catch (e) { return null; }
  }
  function encodePlansParam(list) {
    if (!list || !list.length) return "";
    return utf8ToB64url(JSON.stringify(list.map(packPlan)));
  }
  function looseTime(text) {
    var m = /(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i.exec(text || "");
    if (!m) return { time: "", allDay: true };
    var h = +m[1], min = +(m[2] || 0), ap = (m[3] || "").toLowerCase().replace(/\./g, "");
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (h > 23 || min > 59) return { time: "", allDay: true };
    return { time: pad(h) + ":" + pad(min), allDay: false };
  }
  function legacyTextPlans(text) {
    return String(text || "").split(/\||\n/).map(function (s) { return trimText(s, 80); }).filter(Boolean).map(function (line) {
      return normalizePlan({ type: "other", note: line, allDay: true, date: "" }, "");
    });
  }
  function legacyDining(text) {
    var alias = { magickingdom: "mk", magic: "mk", mk: "mk", epcot: "epcot", hollywoodstudios: "hs", hollywood: "hs", dhs: "hs", studios: "hs", animalkingdom: "ak", animal: "ak", dak: "ak", ak: "ak" };
    var out = [];
    String(text || "").split(/\n|;/).forEach(function (line) {
      var parts = line.split("|").map(function (s) { return trimText(s, 80); });
      if (!parts[0] && !parts[1]) return;
      var when = looseTime(parts[0] || "");
      var place = parts[2] || "";
      var flat = place.toLowerCase().replace(/[^a-z0-9]/g, "");
      var park = alias[flat] || "";
      out.push(normalizePlan({
        type: "restaurant",
        date: "",
        time: when.time,
        allDay: when.allDay,
        where: parts[1] || "",
        park: park || place,
        note: parts[1] ? "" : (parts[0] || "")
      }, ""));
    });
    return out;
  }
  function dedupePlans(list) {
    var seen = {}, out = [];
    list.forEach(function (p) {
      if (!p) return;
      var sig = p.id + "|" + p.date + "|" + p.time + "|" + p.type + "|" + p.where + "|" + p.note;
      if (seen[sig] || seen[p.id]) return;
      seen[sig] = true;
      seen[p.id] = true;
      out.push(p);
    });
    return out;
  }
  function collectPlanItems(stored, Q, trip) {
    var urlPlans = has(Q, "plans") ? decodePlansParam(Q.plans) : null;
    var urlLegacy = has(Q, "plans") && !urlPlans ? legacyTextPlans(String(Q.plans || "").replace(/\|/g, "\n")) : [];
    var urlDining = has(Q, "dining") ? legacyDining(String(Q.dining || "").replace(/;/g, "\n")) : [];
    var list;
    if (urlPlans || urlLegacy.length || urlDining.length) list = (urlPlans || urlLegacy).concat(urlDining);
    else if (Array.isArray(stored.planItems)) list = stored.planItems.map(function (row) { return normalizePlan(row, trip); }).filter(Boolean);
    else list = legacyTextPlans(stored.plans).concat(legacyDining(stored.dining));
    return dedupePlans(list.map(function (p) { return normalizePlan(p, trip); }).filter(Boolean));
  }
  function sortedPlans() {
    return (cfg.planItems || []).slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (!!a.allDay !== !!b.allDay) return a.allDay ? -1 : 1;
      return (a.time || "") < (b.time || "") ? -1 : (a.time || "") > (b.time || "") ? 1 : 0;
    });
  }
  function planAt(p) {
    if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(p.date || "")) return null;
    var bits = p.date.split("-");
    var h = 0, min = 0;
    if (!p.allDay && /^\d{2}:\d{2}$/.test(p.time || "")) {
      h = +p.time.slice(0, 2);
      min = +p.time.slice(3, 5);
    }
    var noon = Date.UTC(+bits[0], +bits[1] - 1, +bits[2], 12, 0);
    var offset = ZONE.std + (isDST(noon) ? 1 : 0);
    return Date.UTC(+bits[0], +bits[1] - 1, +bits[2], h, min) - offset * 3600000;
  }
  function planStillAhead(p) {
    var at = planAt(p);
    if (!at) return false;
    if (p.allDay) return at + 24 * 3600000 > Date.now();
    return at >= Date.now() - 20 * 60000;
  }
  function nextPlan(list) {
    var best = null;
    (list || sortedPlans()).forEach(function (p) {
      if (!planStillAhead(p)) return;
      if (!best || planAt(p) < planAt(best)) best = p;
    });
    return best;
  }
  function shortPlanDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
    var p = iso.split("-");
    var dt = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return DAYS[dt.getUTCDay()].slice(0, 3) + ", " + MONTHS[+p[1] - 1].slice(0, 3) + " " + (+p[2]);
  }
  function formatPlanTime(p) {
    if (!p || p.allDay || !/^\d{2}:\d{2}$/.test(p.time || "")) return "All day";
    var h = +p.time.slice(0, 2);
    var ap = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 || 12;
    return h12 + ":" + p.time.slice(3, 5) + " " + ap;
  }
  function planPlace(p) {
    if (!p) return "";
    if (PARKS[p.where]) return PARKS[p.where].name;
    var resort = (resortList || []).filter(function (r) { return r.id === p.where; })[0];
    if (resort) return resort.name.replace(/^Disney's /, "");
    return p.where || "";
  }
  function planSummary(p) {
    var meta = typeMeta(p.type);
    var place = planPlace(p);
    return shortPlanDate(p.date) + " · " + formatPlanTime(p) + " · " + meta.label + (place ? " · " + place : "") + (p.note ? " · " + p.note : "");
  }
  function planMatchesPark(p, key) {
    if (!p || !PARKS[key]) return false;
    if (p.type === "park" || p.type === "ll" || p.type === "food" || p.type === "other") return p.where === key || p.park === key;
    if (p.type === "restaurant") return p.park === key;
    return false;
  }
  function planMatchesResort(p, resort) {
    if (!p || !resort) return false;
    if (p.type === "resort" || p.type === "food" || p.type === "other") return p.where === resort.id || p.park === resort.id;
    if (p.type === "restaurant") return p.park === resort.id || (resort.restaurants || []).indexOf(p.where) >= 0;
    return false;
  }
  function renderHomePlans() {
    var box = $("home-plans");
    if (!box) return;
    var items = sortedPlans();
    var today = items.filter(function (p) { return p.date === todayStr(); });
    var next = nextPlan(items);
    box.textContent = "";
    if (!next && !today.length) { box.hidden = true; return; }
    box.hidden = false;
    if (next) {
      var line = document.createElement("div");
      line.className = "home-next";
      line.appendChild(document.createTextNode("Next: " + planSummary(next) + " "));
      var sm = document.createElement("span");
      sm.setAttribute("data-countdown", String(planAt(next) || ""));
      sm.textContent = countdownLabel(planAt(next));
      line.appendChild(sm);
      box.appendChild(line);
    }
    if (today.length) {
      var h = document.createElement("div");
      h.className = "home-today-k";
      h.textContent = "Today";
      box.appendChild(h);
      today.forEach(function (p) {
        var row = document.createElement("div");
        row.className = "home-today";
        row.textContent = typeMeta(p.type).icon + " " + formatPlanTime(p) + " · " + (planPlace(p) || typeMeta(p.type).label) + (p.note ? " · " + p.note : "");
        box.appendChild(row);
      });
    }
  }
  function renderTripPlans() {
    var box = $("trip-plans");
    if (!box) return;
    box.textContent = "";
    var items = sortedPlans();
    if (!items.length) return;
    var h = document.createElement("div");
    h.className = "trip-h";
    h.textContent = "Trip plans";
    box.appendChild(h);
    var last = "";
    items.forEach(function (p) {
      if (p.date !== last) {
        last = p.date;
        var day = document.createElement("div");
        day.className = "trip-day";
        day.textContent = shortPlanDate(p.date);
        box.appendChild(day);
      }
      var row = document.createElement("div");
      row.className = "trip-row";
      row.textContent = typeMeta(p.type).icon + " " + formatPlanTime(p) + " · " + typeMeta(p.type).label + (planPlace(p) ? " · " + planPlace(p) : "") + (p.note ? " · " + p.note : "");
      box.appendChild(row);
    });
  }
  function paintParkPlans() {
    var el = $("ours");
    if (!el) return;
    var list = sortedPlans().filter(function (p) { return planMatchesPark(p, keys[pi]); });
    el.textContent = "";
    if (!list.length) { el.hidden = true; return; }
    el.hidden = false;
    var next = nextPlan(list);
    list.forEach(function (p) {
      var row = document.createElement("div");
      row.className = "plan-line" + (next && next.id === p.id ? " next" : "");
      row.appendChild(document.createTextNode(typeMeta(p.type).icon + " " + shortPlanDate(p.date) + " · " + formatPlanTime(p) + " · " + (p.note || planPlace(p) || typeMeta(p.type).label)));
      if (next && next.id === p.id) {
        var sm = document.createElement("span");
        sm.setAttribute("data-countdown", String(planAt(p) || ""));
        sm.textContent = " " + countdownLabel(planAt(p));
        row.appendChild(sm);
      }
      el.appendChild(row);
    });
  }
  function placeMatches(place, key) {
    var raw = String(place || "").toLowerCase();
    var flat = raw.replace(/[^a-z0-9]/g, "");
    var alias = { magickingdom: "mk", magic: "mk", mk: "mk", epcot: "epcot", hollywoodstudios: "hs", hollywood: "hs", dhs: "hs", studios: "hs", animalkingdom: "ak", animal: "ak", dak: "ak", ak: "ak" };
    if (alias[flat] === key) return true;
    return raw.indexOf(PARKS[key].name.toLowerCase()) >= 0;
  }
  function resortMatches(place, resort) {
    if (!resort) return false;
    var raw = String(place || "").toLowerCase();
    var flat = raw.replace(/[^a-z0-9]/g, "");
    var id = resort.id.replace(/-/g, "");
    if (flat === id || raw === resort.id) return true;
    var name = resort.name.toLowerCase().replace(/^disney's\s+/, "");
    return raw.length > 3 && (name.indexOf(raw) >= 0 || raw.indexOf(name) >= 0);
  }
  function nextReservation(list) {
    var now = Date.now(), best = null;
    list.forEach(function (r) {
      if (r.at && r.at >= now - 20 * 60000 && (!best || r.at < best.at)) best = r;
    });
    return best;
  }
  function countdownLabel(at) {
    if (!at) return "";
    var ms = at - Date.now();
    if (ms < 0) return "started";
    var min = Math.round(ms / 60000);
    if (min < 60) return "in " + Math.max(1, min) + " min";
    var h = Math.floor(min / 60), m = min % 60;
    return "in " + h + " hr" + (h === 1 ? "" : "s") + (m ? " " + m + " min" : "");
  }
  function paintOurs() { paintParkPlans(); }
  function drawQr(el, text) {
    if (!el) return;
    el.innerHTML = "";
    try {
      if (typeof qrcode !== "function") return;
      var code = qrcode(0, "M");
      code.addData(text);
      code.make();
      el.innerHTML = code.createSvgTag(3, 2);
    } catch (e) {}
  }
  function llState(state) {
    var s = String(state || "").toUpperCase();
    if (s === "AVAILABLE") return { label: "Available", cls: "g" };
    if (s === "TEMPORARILY_FULL" || s === "TEMP_FULL" || s === "FULL") return { label: "Temporarily full", cls: "y" };
    if (s === "FINISHED") return { label: "Finished", cls: "cl" };
    return { label: state || "—", cls: "op" };
  }
  function llRank(state) {
    var s = String(state || "").toUpperCase();
    if (s === "AVAILABLE") return 0;
    if (s === "TEMPORARILY_FULL" || s === "TEMP_FULL" || s === "FULL") return 1;
    if (s === "FINISHED") return 3;
    return 2;
  }
  function llWindow(q) {
    if (!q || !q.returnStart) return "";
    var end = q.returnEnd ? "–" + tmPlain(parseISO(q.returnEnd)) : "";
    return tmPlain(parseISO(q.returnStart)) + end;
  }
  function llEntries(key) {
    var d = data[key];
    if (!d || !d.ll) return [];
    var out = [];
    d.ll.forEach(function (r) {
      if (r.mp) out.push({ n: r.n, product: "Multi Pass", q: r.mp });
      if (r.sp) out.push({ n: r.n, product: "Single Pass", q: r.sp });
    });
    out.sort(function (a, b) {
      var ra = llRank(a.q.state), rb = llRank(b.q.state);
      if (ra !== rb) return ra - rb;
      var as = a.q.returnStart ? parseISO(a.q.returnStart) : Infinity;
      var bs = b.q.returnStart ? parseISO(b.q.returnStart) : Infinity;
      if (as !== bs) return as - bs;
      return a.n < b.n ? -1 : a.n > b.n ? 1 : 0;
    });
    return out;
  }

  function renderBoard(resetTimer, attempt) {
    if (screen !== "parks") return;
    ensurePicker();
    var key = keys[pi], park = PARKS[key], grid = $("grid");
    $("stage").setAttribute("data-park", key);
    var parkLoop = parkMusic[key] && cleanVideoId(parkMusic[key].musicyt);
    $("stage").classList.toggle("matched-music", !!(cfg.matchMusic && cfg.musicStarted && cfg.music !== "off" && parkLoop));
    $("pbar").style.background = park.a;
    $("prog").style.background = "linear-gradient(to right," + park.a + "," + park.b + ")";
    $("glow").style.backgroundImage = "linear-gradient(to right," + park.a + ",rgba(0,0,0,0) 70%)";
    $("pnm").textContent = park.name;
    renderHours(key);
    Array.prototype.forEach.call($("picker").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-current", b.getAttribute("data-park") === key ? "true" : "false");
    });
    $("mode-board").setAttribute("aria-pressed", mode === "board" ? "true" : "false");
    $("mode-ll").setAttribute("aria-pressed", mode === "ll" ? "true" : "false");
    $("mode-dine").setAttribute("aria-pressed", mode === "dining" ? "true" : "false");
    $("mode-spot").setAttribute("aria-pressed", mode === "spot" ? "true" : "false");
    $("mode-pick").hidden = mode !== "spot";
    paintParkPlans();

    if (mode === "spot") {
      grid.style.display = "none";
      $("dining").hidden = true;
      $("strip").style.display = "none";
      $("empty").hidden = true;
      $("stale").hidden = true;
      $("ticket").hidden = false;
      renderTicket();
    } else if (mode === "dining") {
      grid.style.display = "none";
      $("ticket").hidden = true;
      $("strip").style.display = "none";
      $("empty").hidden = true;
      $("stale").hidden = true;
      $("dining").hidden = false;
      if (guard("dining", function () { paintDining(key); })) {
        $("dining-note").textContent = "Dining couldn't be drawn. The rest of the sign is fine.";
      }
    } else {
      $("ticket").hidden = true;
      $("dining").hidden = true;
      $("strip").style.display = "block";
      grid.style.display = "block";
      if (grid.clientHeight < 40 && (attempt || 0) < 6) {
        requestAnimationFrame(function () { renderBoard(resetTimer, (attempt || 0) + 1); });
        return;
      }
      if (mode === "ll") {
        if (guard("lightning", function () { paintLightning(key); })) {
          $("strip").textContent = "Lightning Lane couldn't be drawn. The rest of the sign is fine.";
        }
      } else if (guard("board", function () { paintGrid(key); })) {
        $("strip").textContent = "The wait board couldn't be drawn. The rest of the sign is fine.";
      }
    }
    var paused = !cfg.autoscroll || userPaused;
    $("upd").textContent = (lastOK ? "Updated " + tmPlain(lastOK) + " " + zoneAbbr() : "Waiting for data…") + (paused ? "  ·  Rotation paused" : "");
    if (resetTimer) slideDur = Math.max(8000, cfg.rotate * 1000 / pagesFor(key));
    if (resetTimer) slideStart = Date.now();
    syncMusicSource();
  }

  function paintGrid(key) {
    var rows = buildRows(key), grid = $("grid"), emptyEl = $("empty"), stale = $("stale"), d = data[key];
    var staleOn = lastOK && (Date.now() - lastOK > cfg.refreshMs * 2 + 60000);
    if (!d) {
      grid.style.display = "none";
      $("strip").textContent = "";
      stale.hidden = true;
      emptyEl.hidden = false;
      emptyEl.innerHTML = failCount > 0
        ? '<div class="spin"></div>Can’t reach the wait-time service right now<small>Check the Wi-Fi — retrying automatically (attempt ' + failCount + ")</small>"
        : '<div class="spin"></div>Loading live wait times…';
      return;
    }
    emptyEl.hidden = true;
    grid.style.display = "block";
    if (staleOn || (failCount > 0 && lastOK)) {
      stale.hidden = false;
      stale.textContent = "Connection problem — showing data from " + tmPlain(lastOK) + " " + zoneAbbr() + ". Retrying…";
    } else stale.hidden = true;

    var gridH = grid.clientHeight || 520;
    var gridW = grid.clientWidth || 1800;
    var cols = colsFor(rows.length);
    var GAP_X = 18, GAP_Y = 6;
    var maxRows = rowsThatFit(gridH);
    var per = maxRows * cols;
    var pages = Math.max(1, Math.ceil(rows.length / per) || 1);
    if (page >= pages) page = 0;
    var slice = rows.slice(page * per, page * per + per);
    var nrows = Math.max(1, Math.min(maxRows, Math.ceil(slice.length / cols) || 1));
    var rh = Math.floor((gridH - nrows * GAP_Y) / nrows);
    if (rh > 78) rh = 78;
    if (rh < 36) rh = 36;
    var colW = Math.floor((gridW - (cols - 1) * GAP_X) / cols);
    var usedRows = Math.min(nrows, Math.ceil(slice.length / cols) || 1);
    var offY = Math.max(0, Math.floor((gridH - usedRows * (rh + GAP_Y)) / 2));
    var html = "";
    for (var i = 0; i < slice.length; i++) {
      var col = Math.floor(i / nrows), r = i % nrows;
      html += rowHTML(slice[i], col * (colW + GAP_X), offY + r * (rh + GAP_Y), colW, rh);
    }
    grid.innerHTML = html;
    var rowEls = grid.getElementsByClassName("row");
    for (var k = 0; k < rowEls.length; k++) {
      var rowEl = rowEls[k], el = rowEl.getElementsByClassName("nm")[0], wtEl = rowEl.getElementsByClassName("wt")[0];
      var h0 = +el.getAttribute("data-rh");
      el.style.width = Math.max(80, colW - 8 - 16 - 14 - wtEl.offsetWidth - 12) + "px";
      if (el.scrollWidth > el.clientWidth + 1) el.style.fontSize = Math.round(h0 * .34) + "px";
      if (el.scrollWidth > el.clientWidth + 1) el.style.fontSize = Math.round(h0 * .28) + "px";
    }
    var sum = parkSummary(key);
    var h = "<b>" + sum.open + "</b> of " + sum.all + " attractions open";
    if (sum.down) h += '<span class="sep">|</span><span class="dn"><b>' + sum.down + "</b> temporarily down</span>";
    if (sum.avg !== null) h += '<span class="sep">|</span>Average wait <b>' + sum.avg + " min</b>";
    if (sum.top && sum.top.w > 0) h += '<span class="sep">|</span>Longest <b>' + esc(sum.top.n) + " " + sum.top.w + " min</b>";
    if (pages > 1) h += '<span class="sep">|</span>Page ' + (page + 1) + " of " + pages;
    $("strip").innerHTML = h;
  }

  function paintLightning(key) {
    var entries = llEntries(key), grid = $("grid"), emptyEl = $("empty");
    $("stale").hidden = true;
    if (!data[key]) {
      grid.style.display = "none";
      emptyEl.hidden = false;
      emptyEl.innerHTML = '<div class="spin"></div>Loading Lightning Lane…';
      $("strip").textContent = "";
      return;
    }
    emptyEl.hidden = true;
    grid.style.display = "block";
    var avail = entries.filter(function (e) { return String(e.q.state).toUpperCase() === "AVAILABLE"; }).length;
    $("strip").innerHTML = "<b>" + avail + "</b> return windows open · " + entries.length + " Lightning Lane listings · Multi Pass and Single Pass";
    var gridH = grid.clientHeight || 520;
    var gridW = grid.clientWidth || 1800;
    var cols = entries.length > 18 ? 2 : 1;
    var GAP_X = 18, GAP_Y = 6;
    var maxRows = rowsThatFit(gridH);
    var per = maxRows * cols;
    var pages = Math.max(1, Math.ceil(entries.length / per) || 1);
    if (page >= pages) page = 0;
    var slice = entries.slice(page * per, page * per + per);
    var nrows = Math.max(1, Math.min(maxRows, Math.ceil(slice.length / cols) || 1));
    var rh = Math.floor((gridH - nrows * GAP_Y) / nrows);
    if (rh > 72) rh = 72;
    if (rh < 40) rh = 40;
    var colW = Math.floor((gridW - (cols - 1) * GAP_X) / cols);
    var html = "";
    for (var i = 0; i < slice.length; i++) {
      var e = slice[i];
      var st = llState(e.q.state);
      var win = llWindow(e.q);
      var price = e.q.price && e.q.price.formatted ? e.q.price.formatted : "";
      var right = win || st.label;
      if (price) right = (win ? win + " · " : "") + price;
      if (!win) right = st.label + (price ? " · " + price : "");
      var col = Math.floor(i / nrows), r = i % nrows;
      html += '<div class="row ' + st.cls + '" style="left:' + (col * (colW + GAP_X)) + 'px;top:' + (r * (rh + GAP_Y)) + 'px;width:' + colW + 'px;height:' + rh + 'px">' +
        '<div class="nm" style="width:' + Math.floor(colW * 0.62) + 'px;height:' + rh + 'px;line-height:' + rh + 'px;font-size:' + Math.round(rh * 0.36) + 'px">' +
        esc(e.n) + ' <span class="ll-tag">' + esc(e.product) + '</span></div>' +
        '<div class="wt" style="font-size:' + Math.round(rh * 0.32) + 'px">' + esc(right) + '</div></div>';
    }
    grid.innerHTML = html || "";
    if (pages > 1) $("strip").innerHTML += " · Page " + (page + 1) + " of " + pages;
  }
  function paintDining(key) {
    var list = $("dining-list");
    var note = $("dining-note");
    note.textContent = "Live reservation availability isn't public. Scan to check times in My Disney Experience.";
    var liveMap = {};
    ((data[key] && data[key].eateries) || []).forEach(function (e) { liveMap[e.n] = e.s; });
    var names = (menus && menus.lists && menus.lists[key]) ? menus.lists[key].map(function (e) { return e.n; }) : Object.keys(liveMap);
    if (!names.length) names = Object.keys(liveMap);
    names = names.slice().sort(function (a, b) {
      var rank = function (n) { var s = liveMap[n]; return s === "OPERATING" ? 0 : s ? 1 : 2; };
      var ra = rank(a), rb = rank(b);
      if (ra !== rb) return ra - rb;
      return a < b ? -1 : a > b ? 1 : 0;
    });
    list.innerHTML = "";
    if (!names.length) {
      list.innerHTML = "<p>Restaurant list is still loading.</p>";
    }
    names.forEach(function (n) {
      try {
        var row = document.createElement("div");
        row.className = "dine-row";
        var label = document.createElement("span");
        label.textContent = n;
        row.appendChild(label);
        var raw = liveMap[n];
        if (raw) {
          var st = raw === "OPERATING" ? "Open" : raw === "CLOSED" ? "Closed" : String(raw);
          var badge = document.createElement("span");
          badge.className = "st " + (st === "Open" ? "st-open" : "st-closed");
          badge.textContent = st;
          row.appendChild(badge);
        }
        list.appendChild(row);
      } catch (e) {}
    });
    drawQr($("dining-qr"), DINE_URL[key] || "https://disneyworld.disney.go.com/dining/");
  }

  function renderTicket() {
    var rows = buildRows(keys[pi]);
    var ride = rows.filter(function (r) { return r.n === spotName; })[0] || rows[0];
    var ticket = $("ticket");
    ticket.innerHTML = "";
    if (!ride) {
      var p = document.createElement("p");
      p.textContent = "No rides to show yet.";
      ticket.appendChild(p);
      return;
    }
    spotName = ride.n;
    var park = PARKS[keys[pi]];
    var card = document.createElement("div");
    card.className = "ticket";
    card.style.boxShadow = "inset 0 8px 0 " + park.a + ", 0 18px 50px rgba(0,0,0,.35)";
    var eye = document.createElement("div");
    eye.className = "eyebrow";
    eye.textContent = park.name + "  ·  Standby";
    var h = document.createElement("h3");
    h.textContent = ride.n;
    var row = document.createElement("div");
    row.className = "flaps";
    if (ride.s === "OPERATING" && ride.w !== null) {
      var digits = String(Math.max(0, ride.w));
      if (digits.length < 2) digits = "0" + digits;
      digits.split("").forEach(function (ch) {
        var flap = document.createElement("div");
        flap.className = "flap";
        var span = document.createElement("span");
        span.textContent = ch;
        flap.appendChild(span);
        row.appendChild(flap);
      });
      var unit = document.createElement("div");
      unit.className = "unit";
      unit.textContent = "min";
      row.appendChild(unit);
    } else {
      var word = document.createElement("div");
      word.className = "wordplate";
      word.textContent = ride.s === "OPERATING" ? "OPEN" : ride.s === "DOWN" ? "DOWN" : ride.s === "REFURBISHMENT" ? "REFURB" : "CLOSED";
      row.appendChild(word);
    }
    var foot = document.createElement("div");
    foot.className = "foot";
    foot.textContent = lastOK ? "Updated " + tmPlain(lastOK) + " " + zoneAbbr() : "Waiting for the latest wait";
    card.appendChild(eye);
    card.appendChild(h);
    card.appendChild(row);
    card.appendChild(foot);
    ticket.appendChild(card);
  }

  function openRides() {
    var rows = buildRows(keys[pi]);
    var box = $("ride-pills");
    box.innerHTML = "";
    rows.forEach(function (r) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ridepill";
      b.tabIndex = 0;
      b.textContent = r.n + (r.w !== null ? "  " + r.w : "");
      b.addEventListener("click", function () {
        spotName = r.n;
        mode = "spot";
        closeOverlay();
        renderBoard(false);
      });
      box.appendChild(b);
    });
    if (!rows.length) {
      var p = document.createElement("p");
      p.textContent = "Ride list isn’t here yet.";
      box.appendChild(p);
    }
    $("overlay").hidden = false;
    overlayOpen = true;
    history.pushState({ signOverlay: "rides" }, "");
    var first = box.querySelector("button");
    if (first) first.focus();
  }

  function closeOverlay() {
    if (!overlayOpen) return;
    history.back();
  }

  window.addEventListener("popstate", function () {
    if (!overlayOpen) return;
    overlayOpen = false;
    $("overlay").hidden = true;
    var pick = $("mode-pick");
    if (pick && !pick.hidden) pick.focus();
    else {
      var spot = $("mode-spot");
      if (spot) spot.focus();
    }
  });

  /* ---------- doors + chime ---------- */
  function chime() {
    if (!cfg.fx) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      [523.25, 659.25, 783.99].forEach(function (freq, i) {
        var o = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        o.type = "sine";
        o.frequency.value = freq;
        var t0 = audioCtx.currentTime + i * 0.12;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(t0);
        o.stop(t0 + 0.4);
      });
    } catch (e) {}
  }

  var doorTimer = null;
  function doorsThen(fn) {
    if (!cfg.fx) { fn(); return; }
    var doors = $("doors");
    doors.classList.add("shut");
    chime();
    clearTimeout(doorTimer);
    doorTimer = setTimeout(function () {
      fn();
      doors.classList.remove("shut");
    }, 620);
  }

  function go(delta) {
    slideStart = Date.now();
    if (cfg.ll && mode === "ll") {
      var prevLl = pi;
      if (delta > 0) { pi = (pi + 1) % keys.length; page = 0; mode = "board"; }
      else { mode = "board"; page = Math.max(0, pagesFor(keys[pi]) - 1); }
      var applyLl = function () { renderBoard(true); };
      if (pi !== prevLl) doorsThen(applyLl);
      else applyLl();
      return;
    }
    var pages = pagesFor(keys[pi]);
    if (delta > 0 && cfg.ll && mode === "board" && page + 1 >= pages) {
      mode = "ll";
      renderBoard(true);
      return;
    }
    var prev = pi;
    if (delta > 0) {
      if (page + 1 < pages) page++;
      else { pi = (pi + 1) % keys.length; page = 0; }
    } else if (page > 0) page--;
    else {
      pi = (pi - 1 + keys.length) % keys.length;
      page = pagesFor(keys[pi]) - 1;
    }
    var apply = function () { renderBoard(true); };
    if (pi !== prev) doorsThen(apply);
    else if (cfg.fx) {
      $("grid").classList.add("fade");
      setTimeout(function () { apply(); $("grid").classList.remove("fade"); }, 280);
    } else apply();
  }

  function rotationPaused() {
    if (!cfg.autoscroll || userPaused) return true;
    if (screen !== "parks") return true;
    if (mode === "dining" || mode === "spot") return true;
    if (mode === "ll" && !cfg.ll) return true;
    if (mode !== "board" && mode !== "ll") return true;
    if (cfg.hidebar && !$("stage").classList.contains("hud-hide")) return true;
    if (overlayOpen) return true;
    if (!$("preshow").hidden) return true;
    return false;
  }

  /* ---------- countdown sky ---------- */
  function startSky() {
    stopSky();
    var c = $("sky");
    var w = c.clientWidth || 1840, h = c.clientHeight || 800;
    c.width = w;
    c.height = h;
    if (!cfg.fx) return;
    var ctx = c.getContext("2d");
    var lastBurst = 0;
    function frame(ts) {
      skyRAF = requestAnimationFrame(frame);
      ctx.clearRect(0, 0, w, h);
      if (ts - lastBurst > 650) {
        lastBurst = ts;
        var left = Math.random() < 0.5;
        burst(left ? w * (0.08 + Math.random() * 0.22) : w * (0.70 + Math.random() * 0.22), h * (0.06 + Math.random() * 0.42));
      }
      sparks = sparks.filter(function (p) { return p.life > 0; });
      sparks.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.018; p.life -= 1;
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    function burst(x, y) {
      var colors = ["#ffe08a", "#fff7d6", "#b9d6ff", "#ffd0e4", "#ffffff"];
      var color = colors[Math.floor(Math.random() * colors.length)];
      for (var i = 0; i < 80; i++) {
        var a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 4.2;
        sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 48 + Math.random() * 36, max: 84, r: 2.2 + Math.random() * 2.6, color: color });
      }
    }
    ctx.clearRect(0, 0, w, h);
    skyRAF = requestAnimationFrame(frame);
  }
  function stopSky() {
    if (skyRAF) cancelAnimationFrame(skyRAF);
    skyRAF = 0;
    sparks = [];
  }

  /* ---------- YouTube fireworks ----------
     The iframe is the only thing inside .slot. Badges, names, and buttons
     are siblings above it. Minimum player size is 760×428 (single view 1280×720). */
  var fw = {
    attempt: 0,
    attempt2: 0,
    player: null,
    player2: null,
    index: 0,
    candidates: null,
    mode: "idle",
    retryTimer: null,
    multi: false,
    sound: false,
    usingKey: false,
    searchTicket: 0,
    pendingSkip: 0
  };

  function setFwStatus(state) {
    fw.mode = state;
    $("screen-fireworks").setAttribute("data-fw-status", state);
  }

  function destroyPlayer(which) {
    var p = which === 2 ? fw.player2 : fw.player;
    if (p) {
      try { p.destroy(); } catch (e) {}
    }
    if (which === 2) fw.player2 = null;
    else fw.player = null;
  }

  var ytApiPromise = null;
  function ensureAPI() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error("timeout")); }, 12000);
      window.onYouTubeIframeAPIReady = function () { clearTimeout(timer); resolve(); };
      var s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = function () { clearTimeout(timer); reject(new Error("script")); };
      document.head.appendChild(s);
    });
    ytApiPromise.catch(function () { ytApiPromise = null; });
    return ytApiPromise;
  }

  function embedSrc(spec) {
    var origin = location.origin && location.origin !== "null" ? "&origin=" + encodeURIComponent(location.origin) : "";
    var common = "autoplay=1&mute=1&enablejsapi=1&playsinline=1&rel=0&modestbranding=1&controls=1" + origin;
    if (spec.videoId) return "https://www.youtube.com/embed/" + spec.videoId + "?" + common;
    return "https://www.youtube.com/embed/live_stream?channel=" + encodeURIComponent(spec.channelId) + "&" + common;
  }

  function mountPlayer(slotId, spec, my, which) {
    destroyPlayer(which);
    var slot = $(slotId);
    slot.innerHTML = "";
    var iframe = document.createElement("iframe");
    iframe.id = which === 2 ? "yt-frame-2" : "yt-frame-1";
    var multi = $("screen-fireworks").classList.contains("multi");
    var w = multi ? 760 : (which === 2 ? 760 : 1280);
    var h = multi ? 428 : (which === 2 ? 428 : 720);
    iframe.width = String(w);
    iframe.height = String(h);
    iframe.title = "YouTube live player";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.src = embedSrc(spec);
    slot.appendChild(iframe);
    var player;
    try {
      player = new YT.Player(iframe.id, {
      events: {
        onReady: function (ev) {
          if ((which === 2 ? fw.attempt2 : fw.attempt) !== my) return;
          try { ev.target.mute(); ev.target.playVideo(); } catch (e) {}
          if (fw.sound) {
            try { ev.target.unMute(); ev.target.setVolume(100); } catch (e2) {}
          }
        },
        onStateChange: function (ev) {
          if ((which === 2 ? fw.attempt2 : fw.attempt) !== my) return;
          if (ev.data === 1) {
            if (which === 2) markTile(2, true);
            else markPlaying(spec.label);
          }
        },
        onError: function (ev) {
          try { $("screen-fireworks").setAttribute("data-fw-error", String(ev && ev.data)); } catch (e) {}
          if (which === 2) {
            if (fw.attempt2 !== my) return;
            failTile2();
          } else if (fw.attempt === my) advance();
        }
      }
    });
    } catch (err) {
      if (which === 2) failTile2();
      else advance();
      return;
    }
    if (which === 2) fw.player2 = player;
    else fw.player = player;
    armWatch(player, my, which);
  }

  function armWatch(player, my, which) {
    setTimeout(function () {
      if ((which === 2 ? fw.attempt2 : fw.attempt) !== my) return;
      var st = -1;
      try { st = player.getPlayerState(); } catch (e) {}
      if (st === 1) {
        if (which === 2) markTile(2, true);
        return;
      }
      if (st === 3) {
        setTimeout(function () {
          if ((which === 2 ? fw.attempt2 : fw.attempt) !== my) return;
          var st2 = -1;
          try { st2 = player.getPlayerState(); } catch (e) {}
          if (st2 === 1) { if (which === 2) markTile(2, true); return; }
          if (which === 2) failTile2();
          else advance();
        }, 10000);
        return;
      }
      try { player.playVideo(); } catch (e) {}
      setTimeout(function () {
        if ((which === 2 ? fw.attempt2 : fw.attempt) !== my) return;
        var st3 = -1;
        try { st3 = player.getPlayerState(); } catch (e) {}
        if (st3 === 1) { if (which === 2) markTile(2, true); return; }
        if (which === 2) failTile2();
        else advance();
      }, 4000);
    }, 15000);
  }

  function tileMeta(n) {
    return document.querySelector("#fw-tile-" + n + " .fw-meta");
  }
  function markPlaying(label) {
    setFwStatus("playing");
    $("fw-card").hidden = true;
    $("fw-tiles").hidden = false;
    $("fw-controls").hidden = false;
    var meta = tileMeta(1);
    meta.querySelector(".live").hidden = false;
    meta.querySelector(".who").textContent = label || "";
    $("fw-unmute").textContent = fw.sound ? "Mute" : "Unmute";
  }
  function markTile(n, live) {
    var meta = tileMeta(n);
    meta.querySelector(".live").hidden = !live;
  }
  function failTile2() {
    destroyPlayer(2);
    $("fw-slot-2").innerHTML = "";
    var meta = tileMeta(2);
    meta.querySelector(".live").hidden = true;
    meta.querySelector(".who").textContent = "No second live view";
  }

  function showCard(message) {
    destroyPlayer(1);
    destroyPlayer(2);
    $("fw-slot-1").innerHTML = "";
    $("fw-slot-2").innerHTML = "";
    setFwStatus("none");
    $("fw-tiles").hidden = true;
    $("fw-controls").hidden = true;
    $("fw-card").hidden = false;
    var info = currentShow();
    $("fw-card-when").textContent = message || (info.show ? (shortShowName(info.show.name) + " is at " + tmPlain(info.show.start) + ".") : "No fireworks time is posted yet.");
    var retry = $("fw-retry");
    if (document.activeElement && $("screen-fireworks").contains(document.activeElement)) retry.focus();
  }

  function giveUp() {
    showCard();
    clearTimeout(fw.retryTimer);
    fw.retryTimer = setTimeout(function () {
      if (screen !== "fireworks") return;
      fw.index = 0;
      fw.candidates = null;
      beginSearch();
    }, 120000);
  }

  function advance() {
    if (fw.usingKey && !fw.candidates) {
      fw.pendingSkip++;
      return;
    }
    fw.index++;
    tryCurrent();
  }

  function rememberLive(found, ch, videoId, title, channelTitle) {
    if (!videoId || found.some(function (v) { return v.videoId === videoId; })) return;
    found.push({
      videoId: videoId,
      title: title || "",
      channel: ch.name || channelTitle || "Live stream",
      channelId: ch.id,
      preferred: /fireworks|happily ever after|magic kingdom/i.test(title || "")
    });
  }

  function lookupUploads(ch, found) {
    var playlist = "UU" + ch.id.slice(2);
    var url = "https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=6&playlistId=" +
      encodeURIComponent(playlist) + "&key=" + encodeURIComponent(cfg.ytkey);
    return getJSON(url).then(function (items) {
      var ids = (items.items || []).map(function (i) { return i.contentDetails && i.contentDetails.videoId; }).filter(Boolean);
      if (!ids.length) return;
      var vurl = "https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id=" +
        ids.join(",") + "&key=" + encodeURIComponent(cfg.ytkey);
      return getJSON(vurl).then(function (vids) {
        (vids.items || []).forEach(function (v) {
          var sn = v.snippet || {};
          var det = v.liveStreamingDetails;
          var live = sn.liveBroadcastContent === "live" || (det && det.actualStartTime && !det.actualEndTime);
          if (!live) return;
          rememberLive(found, ch, v.id, sn.title || "", sn.channelTitle);
        });
      });
    });
  }

  function lookupWithKey() {
    var found = [];
    var list = channelList();
    var chain = Promise.resolve();
    list.forEach(function (ch) {
      chain = chain.then(function () {
        if (found.length >= 6) return;
        var url = "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&eventType=live&maxResults=3&channelId=" +
          encodeURIComponent(ch.id) + "&key=" + encodeURIComponent(cfg.ytkey);
        return getJSON(url).then(function (res) {
          (res.items || []).forEach(function (item) {
            var id = item.id && item.id.videoId;
            var sn = item.snippet || {};
            if (sn.liveBroadcastContent && sn.liveBroadcastContent !== "live") return;
            rememberLive(found, ch, id, sn.title || "", sn.channelTitle);
          });
        }).catch(function () {
          return lookupUploads(ch, found).catch(function () {});
        });
      });
    });
    return chain.then(function () {
      var preferred = found.filter(function (v) { return v.preferred; });
      var rest = found.filter(function (v) { return !v.preferred; });
      return preferred.concat(rest);
    });
  }

  function beginSearch() {
    var ticket = ++fw.searchTicket;
    clearTimeout(fw.retryTimer);
    fw.index = 0;
    fw.candidates = null;
    fw.usingKey = false;
    fw.pendingSkip = 0;
    setFwStatus("trying");
    $("fw-card").hidden = true;
    $("fw-tiles").hidden = false;
    $("fw-controls").hidden = false;
    tileMeta(1).querySelector(".live").hidden = true;
    tileMeta(1).querySelector(".who").textContent = "Looking for a live fireworks view…";
    channelsReady.then(function () {
      if (ticket !== fw.searchTicket || screen !== "fireworks") return;
      beginSearchNow();
    });
  }

  function beginSearchNow() {
    if (cfg.yt) {
      fw.candidates = [{ videoId: cfg.yt, channel: "Chosen stream", title: "" }];
      tryCurrent();
      return;
    }
    if (cfg.ytkey) {
      fw.usingKey = true;
      lookupWithKey().then(function (list) {
        if (screen !== "fireworks") return;
        if (list && list.length) {
          fw.candidates = list.map(function (v) { return { videoId: v.videoId, channel: v.channel, channelId: v.channelId || "", title: v.title }; });
          fw.index = fw.pendingSkip || 0;
          fw.pendingSkip = 0;
          tryCurrent();
        } else {
          fw.usingKey = false;
          fw.candidates = null;
          fw.index = fw.pendingSkip || 0;
          fw.pendingSkip = 0;
          tryCurrent();
        }
      }).catch(function () {
        fw.usingKey = false;
        fw.index = fw.pendingSkip || 0;
        fw.pendingSkip = 0;
        tryCurrent();
      });
      return;
    }
    tryCurrent();
  }

  function tryCurrent() {
    var my = ++fw.attempt;
    destroyPlayer(1);
    var spec, label;
    if (fw.candidates) {
      if (fw.index >= fw.candidates.length) {
        if (cfg.yt) return giveUp();
        fw.candidates = null;
        fw.index = 0;
        return tryCurrent();
      }
      var c = fw.candidates[fw.index];
      spec = { videoId: c.videoId, channelId: c.channelId || "" };
      label = c.channel || c.title || "Live stream";
    } else {
      var list = channelList();
      if (fw.index >= list.length) return giveUp();
      var ch = list[fw.index];
      spec = { channelId: ch.id };
      label = ch.name;
    }
    $("screen-fireworks").setAttribute("data-fw-channel", spec.channelId || "");
    tileMeta(1).querySelector(".live").hidden = true;
    tileMeta(1).querySelector(".who").textContent = "Trying " + label + "…";
    $("screen-fireworks").setAttribute("data-fw-tries", String((+$("screen-fireworks").getAttribute("data-fw-tries") || 0) + 1));
    $("screen-fireworks").setAttribute("data-fw-last", label);
    ensureAPI().then(function () {
      if (my !== fw.attempt || screen !== "fireworks") return;
      mountPlayer("fw-slot-1", Object.assign({ label: label }, spec), my, 1);
      if (fw.multi) startSecond(label);
    }).catch(function () {
      if (my !== fw.attempt) return;
      showCard("The YouTube player didn’t load. Check the TV’s connection.");
    });
  }

  function startSecond(primaryLabel) {
    var list = channelList();
    var ch = null;
    var start = fw.index + 1;
    var i;
    for (i = 0; i < list.length; i++) {
      var cand = list[(start + i) % list.length];
      if (cand && cand.name !== primaryLabel) { ch = cand; break; }
    }
    if (!ch) return;
    var my = ++fw.attempt2;
    $("fw-tile-2").hidden = false;
    tileMeta(2).querySelector(".live").hidden = true;
    tileMeta(2).querySelector(".who").textContent = "Trying " + ch.name + "…";
    ensureAPI().then(function () {
      if (my !== fw.attempt2) return;
      mountPlayer("fw-slot-2", { channelId: ch.id, label: ch.name }, my, 2);
      tileMeta(2).querySelector(".who").textContent = ch.name;
    }).catch(function () { failTile2(); });
  }

  function applyMulti() {
    $("screen-fireworks").classList.toggle("multi", fw.multi);
    $("fw-multi").setAttribute("aria-pressed", fw.multi ? "true" : "false");
    $("fw-tile-2").hidden = !fw.multi;
    if (screen === "fireworks" && fw.mode !== "none") {
      fw.index = Math.max(0, fw.index);
      tryCurrent();
    }
  }

  function toggleSound(player, btn) {
    if (!player) return;
    fw.sound = !fw.sound;
    try {
      if (fw.sound) { player.unMute(); player.setVolume(100); player.playVideo(); }
      else player.mute();
    } catch (e) {}
    document.querySelectorAll("#fw-unmute, .fw-unmute-2").forEach(function (b) {
      b.textContent = fw.sound ? "Mute" : "Unmute";
    });
    if (btn) btn.focus();
  }

  function startFireworks() {
    if (fw.mode === "playing" || fw.mode === "trying") return;
    beginSearch();
  }
  function stopFireworks() {
    fw.attempt++;
    fw.attempt2++;
    clearTimeout(fw.retryTimer);
    destroyPlayer(1);
    destroyPlayer(2);
    setFwStatus("idle");
  }

  /* ---------- park music ---------- */
  var musicPlayer = null;
  var musicPoll = null;
  var musicHintOn = false;
  function stationById(id) {
    return STATIONS.filter(function (s) { return s.id === id; })[0] || STATIONS[0];
  }
  function activeStation() {
    if (cfg.musicUrl) return { id: "custom", name: "Custom stream", detail: "", url: cfg.musicUrl, mount: "" };
    return stationById(cfg.musicStation);
  }
  function setMusicVolume() {
    var audio = $("park-audio");
    audio.volume = cfg.vol / 100;
    if (musicPlayer && musicPlayer.setVolume) {
      try { musicPlayer.setVolume(cfg.vol); } catch (e) {}
    }
  }
  function musicChip(text) {
    var el = $("now-playing");
    if (!text || cfg.music === "off") { el.hidden = true; el.textContent = ""; return; }
    el.hidden = false;
    el.textContent = text;
  }
  var musicHintKind = "";
  var matchedLoopId = "";
  var musicMountingId = "";
  var parkMusic = {};
  function showMusicHint(on, kind) {
    musicHintOn = !!on;
    musicHintKind = on ? (kind || "start") : "";
    var el = $("music-hint");
    el.hidden = !on;
    el.textContent = musicHintKind === "match"
      ? (screen === "resort" ? "Press OK for resort music" : screen === "home" ? "Press OK for home music" : "Press OK for park music")
      : "Press OK to start music";
  }
  function updateMusicButtons() {
    var btn = $("nav-music");
    var on = cfg.music !== "off";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    var labels = { loopd: "Loop'd", atmospheres: "Atmospheres", sorcerer: "Sorcerer" };
    if (!on) btn.textContent = "Music";
    else if (matchedLoopId && screen === "home") btn.textContent = "Home";
    else if (matchedLoopId && screen === "resort") btn.textContent = "Resort";
    else if (matchedLoopId && screen === "parks") btn.textContent = "Park";
    else if (cfg.music === "youtube") btn.textContent = "YouTube";
    else btn.textContent = labels[cfg.musicStation] || "Radio";
  }
  function pollNowPlaying() {
    var st = activeStation();
    if (cfg.music !== "radio" || !st.mount) {
      musicChip(st.name);
      return;
    }
    fetch("https://np.tritondigital.com/public/nowplaying?mountName=" + encodeURIComponent(st.mount) + "&numberToFetch=1&eventType=track")
      .then(function (res) { return res.text(); })
      .then(function (xml) {
        if (matchedLoopId || cfg.music !== "radio") return;
        var title = /name="cue_title"><!\[CDATA\[(.*?)\]\]>/.exec(xml);
        var artist = /name="track_artist_name"><!\[CDATA\[(.*?)\]\]>/.exec(xml);
        var bits = [st.name];
        if (title && title[1]) bits.push(title[1]);
        if (artist && artist[1] && (!title || artist[1] !== title[1])) bits.push(artist[1]);
        if (cfg.music === "radio") musicChip(bits.join(" · "));
      })
      .catch(function () { if (cfg.music === "radio") musicChip(st.name); });
  }
  var musicLoop = null;
  var musicLoopTimer = 0;
  function destroyMusicYt() {
    clearInterval(musicLoopTimer);
    musicLoopTimer = 0;
    musicLoop = null;
    if (musicPlayer) {
      try { musicPlayer.destroy(); } catch (e) {}
      musicPlayer = null;
    }
    $("music-slot").innerHTML = "";
    $("music-yt").hidden = true;
  }
  function seekLoop(player, loop) {
    if (!player || !loop) return;
    try {
      player.seekTo(loop.start, true);
      player.playVideo();
    } catch (e) {}
  }
  function armMusicLoop(player, loop) {
    clearInterval(musicLoopTimer);
    musicLoop = loop;
    if (!loop) return;
    musicLoopTimer = setInterval(function () {
      if (!musicPlayer || !musicLoop || musicPlayer !== player) return;
      var time = -1;
      try { time = player.getCurrentTime(); } catch (e) { return; }
      if (time >= musicLoop.end - 0.35) seekLoop(player, musicLoop);
    }, 400);
  }
  function mountMusicYt(id, kind, loop) {
    kind = kind || "youtube";
    $("music-yt").hidden = false;
    if (!id) {
      destroyMusicYt();
      $("music-yt").hidden = true;
      musicChip("Add a YouTube video or playlist id (musicyt) to play park music.");
      return Promise.resolve();
    }
    return ensureAPI().then(function () {
      if (screen === "fireworks") return;
      if (kind === "youtube" && cfg.music !== "youtube") return;
      if (kind === "match" && matchedLoopId !== (loop && loop.key ? loop.key : id)) return;
      destroyMusicYt();
      $("music-yt").hidden = false;
      var holder = document.createElement("div");
      holder.id = "music-yt-player";
      $("music-slot").appendChild(holder);
      var playerVars = { autoplay: 1, controls: 1, rel: 0, playsinline: 1, modestbranding: 1 };
      if (loop && !/^PL/.test(id)) {
        playerVars.start = loop.start;
        playerVars.end = loop.end;
      }
      var opts = {
        width: "220",
        height: "220",
        playerVars: playerVars,
        events: {
          onReady: function (ev) {
            try {
              ev.target.setVolume(cfg.vol);
              if (loop) ev.target.seekTo(loop.start, true);
              ev.target.unMute();
              ev.target.playVideo();
            } catch (e) {}
            if (loop) armMusicLoop(ev.target, loop);
            setTimeout(function () {
              var muted = false;
              try { muted = !!(ev.target.isMuted && ev.target.isMuted()); } catch (e2) { muted = true; }
              if (kind === "match" && muted) showMusicHint(true, "match");
              else showMusicHint(false);
            }, 400);
          },
          onStateChange: function (ev) {
            if (!loop || ev.data !== 0) return;
            var time = -1;
            try { time = ev.target.getCurrentTime(); } catch (e) {}
            if (time < 0 || time < loop.start + 1 || time >= loop.end - 0.35) seekLoop(ev.target, loop);
          },
          onError: function (ev) {
            var code = ev && ev.data;
            if (code === 101 || code === 150 || code === 100 || code === 5) {
              musicChip(kind === "match"
                ? "This browser blocked that loop (YouTube " + code + ")."
                : "That YouTube music id didn’t play.");
              if (kind === "match") showMusicHint(true, "match");
            } else musicChip("That YouTube music id didn’t play.");
          }
        }
      };
      if (/^PL/.test(id)) {
        playerVars.listType = "playlist";
        playerVars.list = id;
      } else opts.videoId = id;
      musicPlayer = new YT.Player("music-yt-player", opts);
      if (kind === "youtube") musicChip("YouTube park music");
    }).catch(function () {
      musicChip("The YouTube player didn’t load.");
    });
  }
  function cleanVideoId(value) {
    return String(value || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  }
  function loopWindow(entry) {
    var start = parseInt(entry && entry.start, 10);
    if (isNaN(start) || start < 0) start = 30;
    var end = parseInt(entry && entry.end, 10);
    if (isNaN(end) || end <= start) end = start + 60;
    return { start: start, end: end };
  }
  function asLoop(id, label, entry) {
    var win = loopWindow(entry);
    return { id: id, label: label, start: win.start, end: win.end, key: id + "@" + win.start + "-" + win.end };
  }
  function matchedLoop() {
    if (!cfg.matchMusic || !cfg.musicStarted || cfg.music === "off" || screen === "fireworks") return null;
    if (screen === "home") {
      var home = parkMusic.home || {};
      var hid = cleanVideoId(home.musicyt);
      if (!hid) return null;
      return asLoop(hid, home.musicTitle || "Magic Kingdom", home);
    }
    if (screen === "resort") {
      var r = currentResort();
      var rid = r && cleanVideoId(r.musicyt);
      if (!rid) return null;
      var rlabel = r.musicTitle || (r.name.replace(/^Disney's /, "") + " area loop");
      return asLoop(rid, rlabel, r);
    }
    if (screen === "parks") {
      var info = parkMusic[keys[pi]] || {};
      var pid = cleanVideoId(info.musicyt);
      if (!pid) return null;
      return asLoop(pid, info.musicTitle || (PARKS[keys[pi]].name + " area loop"), info);
    }
    return null;
  }
  function syncMusicSource() {
    if (screen === "fireworks") { pauseParkMusic(); return; }
    var match = matchedLoop();
    $("stage").classList.toggle("matched-music", !!match);
    if (match) {
      if (matchedLoopId === match.key && (musicPlayer || musicMountingId === match.key)) {
        $("music-yt").hidden = false;
        if (musicPlayer && musicPlayer.playVideo) {
          try { musicPlayer.playVideo(); } catch (e) {}
        }
        updateMusicButtons();
        return;
      }
      matchedLoopId = match.key;
      musicMountingId = match.key;
      try { $("park-audio").pause(); } catch (e) {}
      clearInterval(musicPoll);
      musicChip(match.label);
      showMusicHint(false);
      mountMusicYt(match.id, "match", match);
      updateMusicButtons();
      return;
    }
    var leaving = !!matchedLoopId;
    matchedLoopId = "";
    musicMountingId = "";
    if (leaving) destroyMusicYt();
    if (cfg.music !== "off" && cfg.musicStarted) startMusic();
    else if (cfg.music === "off") stopMusicPlayback();
  }
  function startMusic() {
    showMusicHint(false);
    updateMusicButtons();
    if (screen === "fireworks") {
      musicChip("Music waits until you leave the fireworks.");
      return Promise.resolve();
    }
    if (cfg.music === "radio") {
      var audio = $("park-audio");
      var url = activeStation().url;
      if (!matchedLoopId && audio.getAttribute("src") === url && !audio.paused) {
        updateMusicButtons();
        return Promise.resolve();
      }
      destroyMusicYt();
      if (audio.getAttribute("src") !== url) audio.src = url;
      setMusicVolume();
      clearInterval(musicPoll);
      pollNowPlaying();
      musicPoll = setInterval(pollNowPlaying, 30000);
      return audio.play().then(function () { showMusicHint(false); }).catch(function () {
        showMusicHint(true);
        musicChip(activeStation().name);
      });
    }
    if (cfg.music === "youtube") {
      $("park-audio").pause();
      clearInterval(musicPoll);
      return mountMusicYt(cfg.musicyt, "youtube");
    }
    stopMusicPlayback();
    return Promise.resolve();
  }
  function stopMusicPlayback() {
    clearInterval(musicPoll);
    try { $("park-audio").pause(); } catch (e) {}
    destroyMusicYt();
    showMusicHint(false);
    musicChip("");
    updateMusicButtons();
  }
  function pauseParkMusic() {
    try { $("park-audio").pause(); } catch (e) {}
    if (musicPlayer && musicPlayer.pauseVideo) {
      try { musicPlayer.pauseVideo(); } catch (e) {}
    }
    $("music-yt").hidden = true;
  }
  function resumeParkMusic() {
    if (screen === "fireworks") return;
    syncMusicSource();
  }
  function cycleMusic() {
    var order = ["loopd", "atmospheres", "sorcerer"];
    if (cfg.music === "off" || cfg.music === "youtube" || cfg.musicUrl) {
      cfg.music = "radio";
      cfg.musicStation = "loopd";
      cfg.musicUrl = "";
      cfg.musicStarted = true;
    } else {
      var i = order.indexOf(cfg.musicStation);
      if (i < 0 || i === order.length - 1) {
        cfg.music = "off";
        cfg.musicStarted = false;
      } else {
        cfg.musicStation = order[i + 1];
        cfg.musicStarted = true;
      }
    }
    patchStored({
      music: cfg.music, musicStarted: cfg.musicStarted, musicStation: cfg.musicStation,
      musicUrl: cfg.musicUrl, musicPref: cfg.music === "off" ? cfg.musicPref : cfg.music
    });
    if (cfg.music === "off") stopMusicPlayback();
    else syncMusicSource();
    updateShare();
    if (screen === "settings") fillSettings();
  }
  var noiseToast = 0;
  function paintNoise() {
    var el = $("set-vol");
    if (el) el.textContent = cfg.vol + "%";
  }
  function showNoiseLevel() {
    var el = $("now-playing");
    var text = "Magic Noise Level " + cfg.vol + "%";
    el.hidden = false;
    el.textContent = text;
    clearTimeout(noiseToast);
    noiseToast = setTimeout(function () {
      if (el.textContent !== text) return;
      if (cfg.music === "off") { el.hidden = true; el.textContent = ""; return; }
      if (cfg.music === "radio" && !matchedLoopId) { pollNowPlaying(); return; }
      var match = matchedLoop();
      if (match) musicChip(match.label);
      else if (cfg.music === "youtube") musicChip("YouTube park music");
    }, 2500);
  }
  function nudgeVolume(delta) {
    cfg.vol = clamp(cfg.vol + delta, 0, 100);
    patchStored({ vol: cfg.vol });
    setMusicVolume();
    paintNoise();
    showNoiseLevel();
    updateShare();
  }

  /* ---------- plan editor ---------- */
  var planDraft = null;
  function blankDraft() {
    return { editingId: "", date: cfg.trip || todayStr(), hour: 9, minute: 0, ap: "AM", allDay: false, type: "park", group: 0, whereIndex: 0 };
  }
  function to24(hour, minute, ap) {
    var h = hour % 12;
    if (ap === "PM") h += 12;
    return pad(h) + ":" + pad(minute);
  }
  function from24(time) {
    var h = 9, m = 0, ap = "AM";
    if (/^\d{2}:\d{2}$/.test(time || "")) {
      h = +time.slice(0, 2);
      m = +time.slice(3, 5);
      ap = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      m = Math.round(m / 5) * 5;
      if (m === 60) m = 55;
    }
    return { hour: h, minute: m, ap: ap };
  }
  function shiftISO(iso, days) {
    var p = tripParts(/^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? iso : todayStr());
    var t = Date.UTC(p.y, p.m - 1, p.d) + days * 86400000;
    var d = new Date(t);
    var y = d.getUTCFullYear();
    if (y < 2024) y = 2024;
    if (y > 2040) y = 2040;
    return y + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  function restaurantGroups() {
    var groups = [];
    PARK_ORDER.forEach(function (k) {
      var names = ((menus && menus.lists && menus.lists[k]) || []).map(function (x) { return x.n; });
      groups.push({ id: k, kind: "park", label: PARKS[k].name, names: names });
    });
    (resortList || []).forEach(function (r) {
      groups.push({ id: r.id, kind: "resort", label: r.name.replace(/^Disney's /, ""), names: (r.restaurants || []).slice() });
    });
    groups.push({ id: "", kind: "custom", label: "Not listed", names: [] });
    return groups;
  }
  function whereChoices(type) {
    if (type === "park" || type === "ll") return PARK_ORDER.map(function (k) { return { where: k, park: k, label: PARKS[k].name }; });
    if (type === "resort") {
      var rows = (resortList || []).map(function (r) { return { where: r.id, park: r.id, label: r.name.replace(/^Disney's /, "") }; });
      return rows.length ? rows : [{ where: "", park: "", label: "Resorts are still loading" }];
    }
    var opts = [{ where: "", park: "", label: "No place" }];
    PARK_ORDER.forEach(function (k) { opts.push({ where: k, park: k, label: PARKS[k].name }); });
    (resortList || []).forEach(function (r) { opts.push({ where: r.id, park: r.id, label: r.name.replace(/^Disney's /, "") }); });
    return opts;
  }
  function currentRestaurantChoice() {
    var groups = restaurantGroups();
    var g = groups[planDraft.group] || groups[0];
    var names = g.names.concat(["Use the note"]);
    var name = names[planDraft.whereIndex] || names[0];
    if (!name || name === "Use the note") return { where: "", park: g.kind === "custom" ? "" : g.id, label: "Use the note", groupLabel: g.label };
    return { where: name, park: g.id, label: name, groupLabel: g.label };
  }
  function currentWhereChoice() {
    if (!planDraft) planDraft = blankDraft();
    if (planDraft.type === "restaurant") return currentRestaurantChoice();
    var list = whereChoices(planDraft.type);
    var item = list[planDraft.whereIndex] || list[0];
    return item;
  }
  function paintPlanEditor() {
    if (!planDraft) planDraft = blankDraft();
    var d = planDraft;
    $("plan-editor-label").textContent = d.editingId ? "Edit plan" : "Add a plan";
    $("plan-date").textContent = shortPlanDate(d.date);
    $("plan-date-input").value = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : "";
    $("plan-hour").textContent = String(d.hour);
    $("plan-minute").textContent = ":" + pad(d.minute);
    $("plan-ampm").textContent = d.ap;
    $("plan-allday").setAttribute("aria-pressed", d.allDay ? "true" : "false");
    $("plan-allday").textContent = d.allDay ? "All day on" : "All day";
    ["plan-hour", "plan-minute", "plan-ampm"].forEach(function (id) {
      $(id).classList.toggle("plan-time", true);
      $(id).classList.toggle("is-off", !!d.allDay);
    });
    var types = $("plan-types");
    types.textContent = "";
    PLAN_TYPES.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "plan-pill";
      b.tabIndex = 0;
      b.setAttribute("data-plan-type", t.id);
      b.setAttribute("aria-pressed", d.type === t.id ? "true" : "false");
      b.style.borderColor = t.color;
      b.style.color = d.type === t.id ? "#2b2100" : t.color;
      b.style.background = d.type === t.id ? t.color : "transparent";
      b.textContent = t.icon + " " + t.label;
      b.addEventListener("click", function () {
        planDraft.type = t.id;
        planDraft.whereIndex = 0;
        planDraft.group = 0;
        paintPlanEditor();
        var again = document.querySelector("[data-plan-type='" + t.id + "']");
        if (again) again.focus();
      });
      types.appendChild(b);
    });
    var groupBtn = $("plan-where-group");
    var whereBtn = $("plan-where");
    if (d.type === "restaurant") {
      var groups = restaurantGroups();
      if (d.group >= groups.length) d.group = 0;
      var g = groups[d.group];
      var names = g.names.concat(["Use the note"]);
      if (d.whereIndex >= names.length) d.whereIndex = 0;
      groupBtn.hidden = false;
      groupBtn.textContent = g.label;
      whereBtn.textContent = names[d.whereIndex];
    } else {
      groupBtn.hidden = true;
      var choices = whereChoices(d.type);
      if (d.whereIndex >= choices.length) d.whereIndex = 0;
      whereBtn.textContent = choices[d.whereIndex].label;
    }
    $("plan-add").textContent = d.editingId ? "Save plan" : "Add plan";
    $("plan-cancel").hidden = !d.editingId;
    var list = $("plan-list");
    var focusId = document.activeElement && document.activeElement.getAttribute && (document.activeElement.getAttribute("data-plan-edit") || document.activeElement.getAttribute("data-plan-del"));
    list.textContent = "";
    var items = sortedPlans();
    if (!items.length) {
      var empty = document.createElement("p");
      empty.id = "plan-empty";
      empty.textContent = "No plans yet.";
      list.appendChild(empty);
    }
    items.forEach(function (p) {
      var row = document.createElement("div");
      row.className = "plan-saved";
      row.style.borderLeftColor = typeMeta(p.type).color;
      var main = document.createElement("div");
      main.className = "plan-main";
      main.textContent = typeMeta(p.type).icon + " " + planSummary(p);
      row.appendChild(main);
      var edit = document.createElement("button");
      edit.type = "button";
      edit.tabIndex = 0;
      edit.setAttribute("data-plan-edit", p.id);
      edit.textContent = "Edit";
      var del = document.createElement("button");
      del.type = "button";
      del.tabIndex = 0;
      del.setAttribute("data-plan-del", p.id);
      del.textContent = "Delete";
      row.appendChild(edit);
      row.appendChild(del);
      list.appendChild(row);
    });
    if (focusId) {
      var again = list.querySelector("[data-plan-edit='" + focusId + "'], [data-plan-del='" + focusId + "']");
      if (again) again.focus();
    }
  }
  function stepPlanControl(which, delta) {
    if (!planDraft) planDraft = blankDraft();
    if (which === "date") planDraft.date = shiftISO(planDraft.date, delta);
    if (which === "hour") {
      var h = planDraft.hour + delta;
      if (h > 12) h = 1;
      if (h < 1) h = 12;
      planDraft.hour = h;
    }
    if (which === "minute") {
      var m = planDraft.minute + delta * 5;
      if (m > 55) m = 0;
      if (m < 0) m = 55;
      planDraft.minute = m;
    }
    if (which === "ampm") planDraft.ap = planDraft.ap === "AM" ? "PM" : "AM";
    if (which === "group") {
      var groups = restaurantGroups();
      planDraft.group = (planDraft.group + delta + groups.length) % groups.length;
      planDraft.whereIndex = 0;
    }
    if (which === "where") {
      var count = planDraft.type === "restaurant"
        ? ((restaurantGroups()[planDraft.group] || { names: [] }).names.concat(["Use the note"]).length)
        : whereChoices(planDraft.type).length;
      if (!count) count = 1;
      planDraft.whereIndex = (planDraft.whereIndex + delta + count) % count;
    }
    paintPlanEditor();
    var keep = { date: "plan-date", hour: "plan-hour", minute: "plan-minute", ampm: "plan-ampm", group: "plan-where-group", where: "plan-where" }[which];
    if (keep && $(keep)) $(keep).focus();
  }
  function loadPlanIntoDraft(id) {
    var p = (cfg.planItems || []).filter(function (item) { return item.id === id; })[0];
    if (!p) return;
    var clock = from24(p.time);
    planDraft = {
      editingId: p.id,
      date: p.date || cfg.trip || todayStr(),
      hour: clock.hour,
      minute: clock.minute,
      ap: clock.ap,
      allDay: !!p.allDay,
      type: p.type,
      group: 0,
      whereIndex: 0
    };
    if (p.type === "restaurant") {
      var groups = restaurantGroups();
      var found = false;
      groups.forEach(function (g, gi) {
        var ni = g.names.indexOf(p.where);
        if (!found && ni >= 0 && (g.id === p.park || !p.park)) {
          planDraft.group = gi;
          planDraft.whereIndex = ni;
          found = true;
        }
      });
      if (!found) {
        planDraft.group = groups.length - 1;
        planDraft.whereIndex = 0;
      }
    } else {
      var choices = whereChoices(p.type);
      var idx = 0;
      choices.forEach(function (c, i) { if (c.where === p.where) idx = i; });
      planDraft.whereIndex = idx;
    }
    if ($("plan-note")) $("plan-note").value = p.note || "";
    paintPlanEditor();
    $("plan-date").focus();
  }
  function savePlanFromForm() {
    if (!planDraft) planDraft = blankDraft();
    var loc = currentWhereChoice();
    var note = trimText($("plan-note").value, 80);
    var plan = normalizePlan({
      id: planDraft.editingId || ("p" + Date.now().toString(36)),
      date: planDraft.date,
      time: planDraft.allDay ? "" : to24(planDraft.hour, planDraft.minute, planDraft.ap),
      allDay: planDraft.allDay,
      type: planDraft.type,
      where: loc.where,
      park: loc.park,
      note: note
    }, planDraft.date);
    if (!plan) return;
    var next = (cfg.planItems || []).filter(function (item) { return item.id !== plan.id; });
    next.push(plan);
    cfg.planItems = next;
    var keepDate = planDraft.date;
    planDraft = blankDraft();
    planDraft.date = keepDate;
    if ($("plan-note")) $("plan-note").value = "";
    savePlans();
    if ($("plan-add")) $("plan-add").focus();
  }
  function deletePlan(id) {
    cfg.planItems = (cfg.planItems || []).filter(function (item) { return item.id !== id; });
    if (planDraft && planDraft.editingId === id) {
      planDraft = blankDraft();
      if ($("plan-note")) $("plan-note").value = "";
    }
    savePlans();
    if ($("plan-add")) $("plan-add").focus();
  }
  function savePlans() {
    patchStored({ planItems: cfg.planItems, plans: "", dining: "" });
    updateShare();
    renderHome();
    renderCountdown();
    if (screen === "parks") renderBoard(false);
    if (screen === "resort") renderResort();
    if (screen === "settings") paintPlanEditor();
  }

  /* ---------- settings ---------- */
  function tripParts(iso) {
    var src = /^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? iso : todayStr();
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(src);
    return { y: +m[1], m: +m[2], d: +m[3] };
  }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function paintTripParts() {
    if (!cfg.trip) {
      $("trip-m").textContent = "Mon";
      $("trip-d").textContent = "Day";
      $("trip-y").textContent = "Year";
      $("set-trip").value = "";
      return;
    }
    var p = tripParts(cfg.trip);
    $("trip-m").textContent = MONTHS[p.m - 1].slice(0, 3);
    $("trip-d").textContent = String(p.d);
    $("trip-y").textContent = String(p.y);
    $("set-trip").value = cfg.trip;
  }
  function setTripYMD(y, m, d) {
    var dim = daysInMonth(y, m);
    if (d > dim) d = dim;
    if (d < 1) d = 1;
    cfg.trip = y + "-" + pad(m) + "-" + pad(d);
    paintTripParts();
    commitIdentity(false);
  }
  function shiftTrip(part, delta) {
    var p = tripParts(cfg.trip || todayStr());
    if (!cfg.trip) cfg.trip = todayStr();
    if (part === "y") p.y = clamp(p.y + delta, 2024, 2040);
    if (part === "m") {
      p.m += delta;
      if (p.m < 1) { p.m = 12; p.y -= 1; }
      if (p.m > 12) { p.m = 1; p.y += 1; }
    }
    if (part === "d") p.d += delta;
    setTripYMD(p.y, p.m, p.d);
  }
  function commitIdentity(rewriteName) {
    if (rewriteName !== false && $("set-name")) {
      cfg.name = $("set-name").value.replace(/^\s+|\s+$/g, "").slice(0, 40);
    }
    patchStored({ name: cfg.name, trip: cfg.trip });
    renderChrome();
    renderHome();
    renderCountdown();
    if (screen === "resort") renderResort();
    updateShare();
    if ($("set-msg")) $("set-msg").textContent = "Saved on this TV.";
  }
  function shareUrl() {
    var u = new URL(location.href);
    u.hash = "";
    function setOrDel(key, val) {
      if (val) u.searchParams.set(key, val);
      else u.searchParams.delete(key);
    }
    setOrDel("name", cfg.name);
    u.searchParams.delete("family");
    setOrDel("trip", cfg.trip);
    setOrDel("resort", cfg.resort && cfg.resort !== "contemporary" ? cfg.resort : (cfg.resort === "contemporary" ? "contemporary" : ""));
    if (cfg.hidebar) u.searchParams.set("hidebar", "1");
    else u.searchParams.delete("hidebar");
    if (cfg.music !== "off") u.searchParams.set("music", cfg.music);
    else u.searchParams.delete("music");
    if (!cfg.matchMusic) u.searchParams.set("matchmusic", "0");
    else u.searchParams.delete("matchmusic");
    setOrDel("musicurl", cfg.musicUrl);
    setOrDel("musicyt", cfg.musicyt);
    if (cfg.vol !== 40) u.searchParams.set("vol", String(cfg.vol));
    else u.searchParams.delete("vol");
    u.searchParams.delete("demo");
    var packed = encodePlansParam(cfg.planItems || []);
    if (packed) u.searchParams.set("plans", packed);
    else u.searchParams.delete("plans");
    u.searchParams.delete("dining");
    if (cfg.ll) u.searchParams.set("ll", "1");
    else u.searchParams.delete("ll");
    // URLSearchParams encodes ', &, <, >, and quotes. Force the apostrophe
    // as well, including a curly one a TV keyboard may have typed.
    return u.toString().replace(/'/g, "%27").replace(/\u2019/g, "%E2%80%99");
  }
  function updateShare() {
    var el = $("share-url");
    var qr = $("share-qr");
    if (!el || !qr) return;
    var url = shareUrl();
    el.textContent = url;
    qr.innerHTML = "";
    try {
      if (typeof qrcode === "function") {
        var code = qrcode(0, "M");
        code.addData(url);
        code.make();
        qr.innerHTML = code.createSvgTag(4, 2);
      }
    } catch (e) {}
  }
  function fillSettings() {
    $("set-name").value = cfg.name;
    $("set-trip").value = cfg.trip;
    if (!planDraft) planDraft = blankDraft();
    paintPlanEditor();
    paintTripParts();
    draftRotate = cfg.rotate;
    $("set-rot").textContent = String(draftRotate);
    paintNoise();
    $("set-scroll").setAttribute("aria-pressed", cfg.autoscroll ? "true" : "false");
    $("set-scroll").textContent = cfg.autoscroll ? "Autoscroll on" : "Autoscroll off";
    $("set-fwauto").setAttribute("aria-pressed", cfg.fwauto ? "true" : "false");
    $("set-fwauto").textContent = cfg.fwauto ? "Fireworks auto-switch on" : "Fireworks auto-switch off";
    $("set-hidebar").setAttribute("aria-pressed", cfg.hidebar ? "true" : "false");
    $("set-hidebar").textContent = cfg.hidebar ? "Hide menu bar on" : "Hide menu bar off";
    $("set-matchmusic").setAttribute("aria-pressed", cfg.matchMusic ? "true" : "false");
    $("set-matchmusic").textContent = cfg.matchMusic ? "Match music to park/resort on" : "Match music to park/resort off";
    Array.prototype.forEach.call($("set-music").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-music") === cfg.music ? "true" : "false");
    });
    var stations = $("set-stations");
    stations.innerHTML = "";
    STATIONS.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.tabIndex = 0;
      b.textContent = s.name;
      b.setAttribute("aria-pressed", !cfg.musicUrl && cfg.musicStation === s.id ? "true" : "false");
      b.addEventListener("click", function () {
        cfg.musicStation = s.id;
        cfg.musicUrl = "";
        cfg.music = "radio";
        cfg.musicPref = "radio";
        patchStored({ musicStation: s.id, musicUrl: "", music: "radio", musicPref: "radio" });
        fillSettings();
        if (cfg.musicStarted) startMusic();
        else showMusicHint(true);
        updateShare();
      });
      stations.appendChild(b);
    });
    updateShare();
    var box = $("set-parks");
    box.innerHTML = "";
    PARK_ORDER.forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button";
      b.tabIndex = 0;
      b.setAttribute("data-park-toggle", k);
      b.textContent = PARKS[k].name;
      b.setAttribute("aria-pressed", keys.indexOf(k) >= 0 ? "true" : "false");
      b.addEventListener("click", function () {
        var on = b.getAttribute("aria-pressed") === "true";
        b.setAttribute("aria-pressed", on ? "false" : "true");
      });
      box.appendChild(b);
    });
    $("set-msg").textContent = "";
  }

  function saveSettings() {
    var parks = [];
    Array.prototype.forEach.call(document.querySelectorAll("[data-park-toggle]"), function (b) {
      if (b.getAttribute("aria-pressed") === "true") parks.push(b.getAttribute("data-park-toggle"));
    });
    if (!parks.length) {
      $("set-msg").textContent = "Keep at least one park.";
      return;
    }
    var trip = $("set-trip").value;
    if (trip && !/^\d{4}-\d{2}-\d{2}$/.test(trip)) trip = "";
    cfg.name = $("set-name").value.replace(/^\s+|\s+$/g, "").slice(0, 40);
    cfg.trip = trip;
    cfg.parks = parks;
    cfg.rotate = draftRotate;
    cfg.autoscroll = $("set-scroll").getAttribute("aria-pressed") === "true";
    cfg.fwauto = $("set-fwauto").getAttribute("aria-pressed") === "true";
    cfg.hidebar = $("set-hidebar").getAttribute("aria-pressed") === "true";
    cfg.matchMusic = $("set-matchmusic").getAttribute("aria-pressed") === "true";
    keys = parks.slice();
    if (pi >= keys.length) pi = 0;
    page = 0;
    var ok = patchStored({
      name: cfg.name, trip: cfg.trip, planItems: cfg.planItems, plans: "", dining: "", parks: cfg.parks, rotate: cfg.rotate,
      autoscroll: cfg.autoscroll, fwauto: cfg.fwauto, hidebar: cfg.hidebar,
      music: cfg.music, musicPref: cfg.musicPref, musicStation: cfg.musicStation, matchMusic: cfg.matchMusic,
      musicUrl: cfg.musicUrl, musicyt: cfg.musicyt, vol: cfg.vol, musicStarted: cfg.musicStarted,
      resort: cfg.resort
    });
    $("set-msg").textContent = ok ? "Saved on this TV." : "Couldn’t store settings on this device. Use URL parameters instead.";
    pokeHud();
    updateShare();
    $("picker").innerHTML = "";
    renderDynamic();
    refreshAll();
  }

  /* ---------- navigation ---------- */
  function barButtons() { return Array.prototype.slice.call($("bar").querySelectorAll("button")); }
  function barButton(name) {
    var buttons = document.querySelectorAll("#bar button");
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].getAttribute("data-screen") === name) return buttons[i];
    }
    return null;
  }
  function isVisible(el) {
    if (!el || el.disabled || el.hidden) return false;
    if (el.closest("[hidden]")) return false;
    var scr = el.closest(".screen");
    if (scr && !scr.classList.contains("active")) return false;
    return true;
  }
  function contentFocusables() {
    if (overlayOpen) return Array.prototype.filter.call($("overlay").querySelectorAll("button"), isVisible);
    var root = $("screen-" + screen);
    var items = Array.prototype.filter.call(root.querySelectorAll("button, input, select, textarea"), isVisible);
    if (!$("preshow").hidden && (screen === "home" || screen === "parks")) items.unshift($("watch-btn"));
    return items;
  }
  function focusFirstContent() {
    var items = contentFocusables();
    if (items[0]) items[0].focus();
    else if (barButton(screen)) barButton(screen).focus();
  }
  function spatial(cur, items, dir) {
    var r = cur.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var best = null, bestScore = Infinity;
    items.forEach(function (el) {
      if (el === cur) return;
      var b = el.getBoundingClientRect();
      var x = b.left + b.width / 2, y = b.top + b.height / 2;
      var dx = x - cx, dy = y - cy;
      if (dir === "left" && dx >= -8) return;
      if (dir === "right" && dx <= 8) return;
      if (dir === "up" && dy >= -8) return;
      if (dir === "down" && dy <= 8) return;
      var score = (dir === "left" || dir === "right") ? Math.abs(dx) + Math.abs(dy) * 4 : Math.abs(dy) + Math.abs(dx) * 4;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    return best;
  }
  function moveFocus(dir) {
    var cur = document.activeElement;
    var onBar = cur && cur.closest && cur.closest("#bar");
    if (!overlayOpen && onBar) {
      var btns = barButtons();
      var i = btns.indexOf(cur);
      if (i < 0) i = 0;
      if (dir === "left") btns[Math.max(0, i - 1)].focus();
      else if (dir === "right") btns[Math.min(btns.length - 1, i + 1)].focus();
      else if (dir === "up") focusFirstContent();
      return;
    }
    var items = contentFocusables();
    if (!items.length) {
      if (dir === "down" && barButton(screen)) barButton(screen).focus();
      return;
    }
    if (items.indexOf(cur) < 0) { items[0].focus(); return; }
    var next = spatial(cur, items, dir);
    if (next) { next.focus(); next.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    else if ((dir === "down" || dir === "up") && !overlayOpen && barButton(screen)) barButton(screen).focus();
  }

  function showScreen(name) {
    var wasFireworks = screen === "fireworks";
    if (screen !== name) {
      if (name === "settings") lastScreen = screen;
      else if (screen !== "settings") lastScreen = screen;
    }
    if (screen === "fireworks" && name !== "fireworks") stopFireworks();
    if (screen === "countdown" && name !== "countdown") stopSky();
    if (name !== "fireworks" && fwAutoUntil && name !== screen) {
      /* leaving during an automatic show cancels the forced return */
      if (screen === "fireworks") { fwAutoUntil = 0; autoSessionStart = 0; }
    }
    screen = name;
    document.querySelectorAll(".screen").forEach(function (s) {
      var on = s.id === "screen-" + name;
      s.classList.toggle("active", on);
      s.setAttribute("aria-hidden", on ? "false" : "true");
    });
    barButtons().forEach(function (b) {
      b.setAttribute("aria-current", b.getAttribute("data-screen") === name ? "page" : "false");
    });
    $("stage").setAttribute("data-screen", name);
    $("stage").classList.remove("matched-music");
    if (name === "settings") fillSettings();
    if (name === "parks") renderBoard(false);
    if (name === "countdown") startSky();
    if (name === "resort") renderResort();
    if (name === "fireworks") {
      pauseParkMusic();
      startFireworks();
    } else if (wasFireworks) resumeParkMusic();
    else syncMusicSource();
    renderChrome();
    focusFirstContent();
    pokeHud();
  }

  var hudTimer = null;
  function pokeHud() {
    $("stage").classList.remove("hud-hide");
    clearTimeout(hudTimer);
    if (!cfg.hidebar) return;
    hudTimer = setTimeout(function () {
      $("stage").classList.add("hud-hide");
      var cur = document.activeElement;
      if (cur && cur.closest && cur.closest("#bar")) focusFirstContent();
    }, 10000);
  }

  function onActivate() {
    var cur = document.activeElement;
    var info = currentShow();
    var bannerUp = !$("preshow").hidden && info.phase === "soon";
    if (bannerUp && cur && cur.closest && cur.closest("#bar") && cur.getAttribute("data-screen") === screen && (screen === "home" || screen === "parks")) {
      watchFireworks();
      return;
    }
    if (cur && typeof cur.click === "function" && cur !== document.body) cur.click();
  }

  function isEditing(el) {
    return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
  }

  function onKey(e) {
    var k = e.keyCode || e.which;
    var dir = null;
    if (k === 37 || k === 21) dir = "left";
    else if (k === 38 || k === 19) dir = "up";
    else if (k === 39 || k === 22) dir = "right";
    else if (k === 40 || k === 20) dir = "down";
    pokeHud();
    if ((dir === "left" || dir === "right") && e.target && e.target.getAttribute && e.target.getAttribute("data-step")) {
      e.preventDefault();
      e.stopPropagation();
      stepPlanControl(e.target.getAttribute("data-step"), dir === "right" ? 1 : -1);
      return;
    }
    if (isEditing(e.target)) {
      if (dir === "up" || dir === "down") {
        e.preventDefault();
        e.stopPropagation();
        moveFocus(dir);
        return;
      }
      if (dir === "left" || dir === "right") return;
      if (k === 23) {
        e.target.focus();
        return;
      }
      if (k === 13 && e.target.tagName !== "TEXTAREA") {
        e.preventDefault();
        if (e.target.id === "plan-note") { $("plan-add").focus(); return; }
        if (e.target.id === "plan-date-input") {
          if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
            if (!planDraft) planDraft = blankDraft();
            planDraft.date = e.target.value;
            paintPlanEditor();
          }
          $("plan-date").focus();
          return;
        }
        if (e.target.id === "set-trip" && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) cfg.trip = e.target.value;
        commitIdentity(true);
        return;
      }
      if (k === 8) return;
    }
    if (dir) {
      e.preventDefault();
      e.stopPropagation();
      moveFocus(dir);
      return;
    }
    if ((k === 13 || k === 23) && musicHintKind === "match" && !isEditing(e.target) && musicPlayer) {
      try {
        musicPlayer.unMute();
        musicPlayer.setVolume(cfg.vol);
        musicPlayer.playVideo();
        showMusicHint(false);
      } catch (err) {}
    }
    if (k === 13 || k === 23) {
      if (e.repeat) return;
      e.preventDefault();
      onActivate();
      return;
    }
    if (k === 8 && isEditing(e.target)) return;
    if (k === 8 || k === 27 || k === 4 || k === 111) {
      if (e.repeat) return;
      e.preventDefault();
      if (overlayOpen) { closeOverlay(); return; }
      if (!$("preshow").hidden) { dismissBanner(); return; }
      if (screen === "settings") { showScreen(lastScreen && lastScreen !== "settings" ? lastScreen : "home"); return; }
      if (screen !== "home") showScreen("home");
      return;
    }
    if (isEditing(e.target)) return;
    if (k === 85 || k === 179 || k === 126 || k === 127 || k === 86) {
      e.preventDefault();
      if (screen === "fireworks" && (k === 85 || k === 179)) { toggleSound(fw.player, $("fw-unmute")); return; }
      if (k === 126) userPaused = false;
      else if (k === 127 || k === 86) userPaused = true;
      else userPaused = !userPaused;
      renderBoard(false);
      return;
    }
    if ((k === 87 || k === 176) && screen === "parks" && mode === "board" && !overlayOpen) { e.preventDefault(); go(1); }
    if ((k === 88 || k === 177) && screen === "parks" && mode === "board" && !overlayOpen) { e.preventDefault(); go(-1); }
  }

  function renderDynamic() {
    renderChrome();
    renderHome();
    renderResort();
    renderCountdown();
    if (screen === "parks") renderBoard(false);
  }

  /* ---------- boot ---------- */
  function fit() {
    var w = window.innerWidth || document.documentElement.clientWidth;
    var h = window.innerHeight || document.documentElement.clientHeight;
    var s = Math.min(w / 1920, h / 1080);
    var st = $("stage").style;
    st.transform = "scale(" + s + ")";
    st.left = Math.round((w - 1920 * s) / 2) + "px";
    st.top = Math.round((h - 1080 * s) / 2) + "px";
  }

  function boot() {
    if (cfg.fx) document.body.classList.add("fx");
    history.replaceState({ sign: "base" }, "");
    var stars = "";
    var n = cfg.fx ? 48 : 28;
    for (var i = 0; i < n; i++) {
      var sz = (1 + Math.random() * 3).toFixed(1);
      var delay = "-" + (Math.random() * 4).toFixed(2) + "s";
      var dur = (3 + Math.random() * 4).toFixed(1) + "s";
      stars += '<div class="star" style="left:' + Math.floor(Math.random() * 1920) + "px;top:" + Math.floor(Math.random() * 700) + "px;width:" + sz + "px;height:" + sz +
        "px;animation-delay:" + delay + ";animation-duration:" + dur + '"></div>';
    }
    $("stars").innerHTML = stars;
    barButtons().forEach(function (b) {
      b.addEventListener("click", function () {
        var dest = b.getAttribute("data-screen");
        if (dest) showScreen(dest);
      });
    });
    $("nav-music").addEventListener("click", cycleMusic);
    $("vol-down").addEventListener("click", function () { nudgeVolume(-10); });
    $("vol-up").addEventListener("click", function () { nudgeVolume(10); });
    $("set-vol-minus").addEventListener("click", function () { nudgeVolume(-10); });
    $("set-vol-plus").addEventListener("click", function () { nudgeVolume(10); });
    $("set-name").addEventListener("input", function () {
      cfg.name = this.value.replace(/^\s+|\s+$/g, "").slice(0, 40);
      renderChrome();
      renderHome();
      renderCountdown();
    });
    $("set-name").addEventListener("change", function () { commitIdentity(true); });
    $("set-trip").addEventListener("change", function () {
      if (/^\d{4}-\d{2}-\d{2}$/.test(this.value)) {
        cfg.trip = this.value;
        paintTripParts();
        commitIdentity(false);
      }
    });
    $("plan-date-input").addEventListener("change", function () {
      if (/^\d{4}-\d{2}-\d{2}$/.test(this.value)) {
        if (!planDraft) planDraft = blankDraft();
        planDraft.date = this.value;
        paintPlanEditor();
      }
    });
    $("plan-allday").addEventListener("click", function () {
      if (!planDraft) planDraft = blankDraft();
      planDraft.allDay = !planDraft.allDay;
      paintPlanEditor();
      $("plan-allday").focus();
    });
    $("plan-add").addEventListener("click", savePlanFromForm);
    $("plan-cancel").addEventListener("click", function () {
      planDraft = blankDraft();
      $("plan-note").value = "";
      paintPlanEditor();
      $("plan-date").focus();
    });
    $("plan-list").addEventListener("click", function (ev) {
      var edit = ev.target && ev.target.getAttribute && ev.target.getAttribute("data-plan-edit");
      var del = ev.target && ev.target.getAttribute && ev.target.getAttribute("data-plan-del");
      if (edit) loadPlanIntoDraft(edit);
      if (del) deletePlan(del);
    });
    loadMenus().then(function () { if (screen === "settings") paintPlanEditor(); });
    $("mode-ll").addEventListener("click", function () { mode = "ll"; page = 0; renderBoard(true); });
    $("mode-dine").addEventListener("click", function () { mode = "dining"; renderBoard(false); });
    $("trip-m-minus").addEventListener("click", function () { shiftTrip("m", -1); });
    $("trip-m-plus").addEventListener("click", function () { shiftTrip("m", 1); });
    $("trip-d-minus").addEventListener("click", function () { shiftTrip("d", -1); });
    $("trip-d-plus").addEventListener("click", function () { shiftTrip("d", 1); });
    $("trip-y-minus").addEventListener("click", function () { shiftTrip("y", -1); });
    $("trip-y-plus").addEventListener("click", function () { shiftTrip("y", 1); });
    $("set-hidebar").addEventListener("click", function () {
      cfg.hidebar = $("set-hidebar").getAttribute("aria-pressed") !== "true";
      $("set-hidebar").setAttribute("aria-pressed", cfg.hidebar ? "true" : "false");
      $("set-hidebar").textContent = cfg.hidebar ? "Hide menu bar on" : "Hide menu bar off";
      patchStored({ hidebar: cfg.hidebar });
      pokeHud();
      updateShare();
    });
    $("set-matchmusic").addEventListener("click", function () {
      cfg.matchMusic = $("set-matchmusic").getAttribute("aria-pressed") !== "true";
      $("set-matchmusic").setAttribute("aria-pressed", cfg.matchMusic ? "true" : "false");
      $("set-matchmusic").textContent = cfg.matchMusic ? "Match music to park/resort on" : "Match music to park/resort off";
      patchStored({ matchMusic: cfg.matchMusic });
      matchedLoopId = "";
      syncMusicSource();
      updateShare();
    });
    Array.prototype.forEach.call($("set-music").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        cfg.music = b.getAttribute("data-music");
        if (cfg.music !== "off") {
          cfg.musicPref = cfg.music;
          cfg.musicStarted = true;
          startMusic();
        } else {
          cfg.musicStarted = false;
          stopMusicPlayback();
        }
        patchStored({ music: cfg.music, musicPref: cfg.musicPref, musicStarted: cfg.musicStarted });
        fillSettings();
        updateShare();
      });
    });
    $("watch-btn").addEventListener("click", watchFireworks);
    $("mode-board").addEventListener("click", function () { mode = "board"; renderBoard(false); });
    $("mode-spot").addEventListener("click", function () {
      mode = "spot";
      if (!spotName) {
        var rows = buildRows(keys[pi]);
        spotName = rows[0] ? rows[0].n : "";
      }
      renderBoard(false);
    });
    $("mode-pick").addEventListener("click", openRides);
    $("count-edit").addEventListener("click", function () { showScreen("settings"); });
    $("set-rot-minus").addEventListener("click", function () {
      draftRotate = clamp(draftRotate - 5, 10, 300);
      $("set-rot").textContent = String(draftRotate);
    });
    $("set-rot-plus").addEventListener("click", function () {
      draftRotate = clamp(draftRotate + 5, 10, 300);
      $("set-rot").textContent = String(draftRotate);
    });
    $("set-scroll").addEventListener("click", function () {
      var on = $("set-scroll").getAttribute("aria-pressed") !== "true";
      $("set-scroll").setAttribute("aria-pressed", on ? "true" : "false");
      $("set-scroll").textContent = on ? "Autoscroll on" : "Autoscroll off";
    });
    $("set-fwauto").addEventListener("click", function () {
      var on = $("set-fwauto").getAttribute("aria-pressed") !== "true";
      $("set-fwauto").setAttribute("aria-pressed", on ? "true" : "false");
      $("set-fwauto").textContent = on ? "Fireworks auto-switch on" : "Fireworks auto-switch off";
    });
    $("set-save").addEventListener("click", saveSettings);
    $("fw-unmute").addEventListener("click", function () { toggleSound(fw.player, $("fw-unmute")); });
    document.querySelector(".fw-unmute-2").addEventListener("click", function () { toggleSound(fw.player2, document.querySelector(".fw-unmute-2")); });
    $("fw-next").addEventListener("click", function () {
      if (fw.mode === "none") { fw.index = 0; fw.candidates = null; beginSearch(); return; }
      advance();
    });
    $("fw-next").setAttribute("aria-label", "Skip to the next live channel");
    $("fw-multi").addEventListener("click", function () { fw.multi = !fw.multi; applyMulti(); });
    $("fw-retry").addEventListener("click", function () { fw.index = 0; fw.candidates = null; beginSearch(); });

    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", fit);
    fit();
    renderDynamic();
    barButton("home").setAttribute("aria-current", "page");
    barButton("home").focus();
    pokeHud();
    updateMusicButtons();
    if (cfg.music !== "off") {
      if (cfg.musicStarted) syncMusicSource();
      else showMusicHint(true, "start");
    }
    channelsReady = fetch("data/fireworks-channels.json").then(function (res) {
      if (!res.ok) throw new Error("channels");
      return res.json();
    }).then(applyChannelFile).catch(function () {});
    fetch("data/parks.json").then(function (res) { return res.json(); }).then(function (j) {
      parkMusic = (j && j.parks) || {};
      if (screen === "parks" || screen === "home") syncMusicSource();
    }).catch(function () {});
    fetch("data/resorts.json").then(function (res) { return res.json(); }).then(function (j) {
      resortList = j.resorts || [];
      if (!currentResort() && resortList[0]) cfg.resort = resortList[0].id;
      if (screen === "resort") {
        renderResort();
        syncMusicSource();
      }
    }).catch(function () {
      $("resort-title").textContent = "Resort list didn’t load";
      $("resort-disclaimer").textContent = "data/resorts.json could not be read.";
    });
    refreshAll();
    setInterval(function () {
      renderChrome();
      if (screen === "countdown") renderCountdown();
      if (screen === "parks") {
        renderHours(keys[pi]);
        paintParkPlans();
      }
      document.querySelectorAll("[data-countdown]").forEach(function (el) {
        var at = +el.getAttribute("data-countdown");
        if (at) el.textContent = (el.parentNode && el.parentNode.classList && el.parentNode.classList.contains("home-next") ? "" : " ") + countdownLabel(at);
      });
    }, 1000);
    setInterval(function () {
      if (rotationPaused()) { slideStart += 250; }
      var el = Date.now() - slideStart;
      if (screen === "parks" && mode === "board") $("prog").style.width = Math.min(100, el / slideDur * 100) + "%";
      if (rotationPaused() || el < slideDur) return;
      if (keys.length === 1 && pagesFor(keys[0]) === 1) { slideStart = Date.now(); renderBoard(false); return; }
      go(1);
    }, 250);
    setInterval(function () {
      var d = local(Date.now());
      if (d.getUTCHours() === 4 && d.getUTCMinutes() === 0) location.reload();
    }, 60000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
