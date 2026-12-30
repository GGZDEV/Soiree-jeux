// ES5 volontairement : cette page doit tourner sur les navigateurs de TV anciens.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var STORE = 'soiree-tv-code';
  var ws = null, code = null, retry = 1000, lastSeen = 0, replaced = false;
  var openedAt = Date.now();
  var unlocked = false, sound = 'arrêté', detail = '';
  var audio = new Audio(), stopTimer = null, clip = 0;

  function show(name) {
    ['lobby', 'game', 'message'].forEach(function (id) { $(id).hidden = id !== name; });
  }
  function message(text) { $('messageText').textContent = text; show('message'); }
  function remember(value) { try { localStorage.setItem(STORE, value); } catch (e) {} }
  function recall() { try { return localStorage.getItem(STORE); } catch (e) { return null; } }

  function request(method, url, done) {
    var xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.onload = function () { done(xhr.status, xhr.responseText); };
    xhr.onerror = function () { done(0, ''); };
    xhr.send();
  }

  function browserName() {
    var ua = navigator.userAgent, m = ua.match(/Chrome\/(\d+)/);
    return (/Web0S|webOS/i.test(ua) ? 'LG webOS, ' : '') + (m ? 'Chromium ' + m[1] : ua.slice(0, 80));
  }

  // --- Son ---
  function report() {
    send({ t: 'status', unlocked: unlocked, sound: sound, detail: detail, browser: browserName(), screen: window.innerWidth + ' × ' + window.innerHeight });
  }
  function setSound(value, why) {
    sound = value; detail = why || '';
    $('playing').hidden = value !== 'en lecture';
    report();
  }
  function stop() {
    clip++;
    clearTimeout(stopTimer);
    audio.pause();
    setSound('arrêté');
  }
  function play(url, start, duration) {
    clip++;
    var mine = clip, launched = false;
    clearTimeout(stopTimer);
    audio.pause();
    setSound('chargement');
    function failed(why) {
      if (mine !== clip) return;
      clearTimeout(stopTimer);
      setSound('erreur', why);
    }
    function launch() {
      if (launched || mine !== clip) return;
      launched = true;
      var p = audio.play();
      if (p && p['catch']) p['catch'](function (e) { failed(e.name === 'NotAllowedError' ? 'Son bloqué : appuie sur OK sur la TV' : e.name); });
    }
    audio.onerror = function () { failed('Fichier illisible (code ' + (audio.error ? audio.error.code : '?') + ')'); };
    audio.onloadedmetadata = function () {
      if (mine !== clip) return;
      if (start > 0 && start >= audio.duration) { failed('Le début dépasse la fin du morceau'); return; }
      if (start > 0) { audio.onseeked = launch; audio.currentTime = start; } else launch();
    };
    audio.onplaying = function () {
      if (mine !== clip) return;
      setSound('en lecture', 'départ réel à ' + audio.currentTime.toFixed(1) + ' s');
      clearTimeout(stopTimer);
      stopTimer = setTimeout(function () { if (mine === clip) stop(); }, duration * 1000);
    };
    audio.onended = function () { if (mine === clip) stop(); };
    audio.src = url;
    audio.load();
  }

  function unlock() {
    if (unlocked || $('lobby').hidden) return;
    var root = document.documentElement;
    var full = root.requestFullscreen || root.webkitRequestFullscreen;
    if (full) { try { var f = full.call(root); if (f && f['catch']) f['catch'](function () {}); } catch (e) {} }
    unlocked = true;
    $('unlock').hidden = true;
    $('ready').hidden = false;
    play('/api/sample', 0, 2);
  }
  $('unlock').onclick = unlock;
  document.addEventListener('keydown', function (e) { if (e.keyCode === 13) { e.preventDefault(); unlock(); } });

  // --- Affichage ---
  function drawCode() {
    $('code').innerHTML = '';
    code.split('').forEach(function (letter) {
      var tile = document.createElement('span');
      tile.textContent = letter;
      $('code').appendChild(tile);
    });
    var qr = qrcode(0, 'M');
    qr.addData(location.protocol + '//' + location.host + '/remote#' + code);
    qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
  }
  function render(state) {
    if (state.step === 'lobby') {
      show('lobby');
      if (!unlocked) $('unlock').focus();
      return;
    }
    show('game');
    $('question').textContent = state.question;
    $('answer').hidden = state.answer === null;
    $('answer').textContent = state.answer || '';
  }

  // --- Connexion ---
  function send(data) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(data)); }

  function connect() {
    var socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/rooms/' + code + '/ws?role=tv');
    ws = socket;
    lastSeen = Date.now();
    socket.onopen = function () { retry = 1000; $('offline').hidden = true; report(); };
    socket.onmessage = function (event) {
      lastSeen = Date.now();
      if (event.data === 'pong') return;
      var msg = JSON.parse(event.data);
      if (msg.t === 'state') render(msg);
      if (msg.t === 'play') play(msg.url, msg.start, msg.duration);
      if (msg.t === 'stop') stop();
      if (msg.t === 'ping') send({ t: 'ack', id: msg.id });
    };
    socket.onclose = function (event) {
      if (ws !== socket) return;
      ws = null;
      if (event.code === 4000) {
        replaced = true;
        stop();
        message('Cette partie est ouverte sur un autre écran.');
        return;
      }
      $('offline').hidden = false;
      setTimeout(open, retry);
      retry = Math.min(retry * 2, 10000);
    };
  }
  function create() {
    request('POST', '/api/rooms', function (status, body) {
      if (status !== 200) { message('Connexion impossible, nouvel essai…'); setTimeout(create, 3000); return; }
      code = JSON.parse(body).code;
      remember(code);
      drawCode();
      connect();
    });
  }
  function open() {
    code = code || recall();
    if (!code || !/^[A-Z2-9]{5}$/.test(code)) { create(); return; }
    request('GET', '/api/rooms/' + code, function (status) {
      if (status === 404) { code = null; create(); return; }
      if (status !== 200) { $('offline').hidden = false; setTimeout(open, 3000); return; }
      drawCode();
      connect();
    });
  }

  setInterval(function () {
    var minutes = Math.floor((Date.now() - openedAt) / 60000);
    $('info').textContent = browserName() + ' · ' + window.innerWidth + ' × ' + window.innerHeight + ' · ouvert depuis ' + minutes + ' min';
  }, 1000);
  setInterval(function () {
    if (replaced || !ws || ws.readyState !== 1) return;
    if (Date.now() - lastSeen > 45000) { // coupure silencieuse du wifi
      var dead = ws;
      ws = null;
      dead.close();
      $('offline').hidden = false;
      open();
      return;
    }
    ws.send('ping');
  }, 15000);

  open();
})();
