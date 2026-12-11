/* SortSmart UI — wires logic.js to the DOM. No dependencies, offline. */
(function () {
  'use strict';
  var L = window.SortSmartLogic;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- persisted impact ---------- */
  var KEY = 'sortsmart.v1';
  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || '{}');
      return {
        sortedIds: Array.isArray(s.sortedIds) ? s.sortedIds : [],
        weekKey: s.weekKey || L.weekKey(new Date()),
        weekCount: typeof s.weekCount === 'number' ? s.weekCount : 0,
        goal: s.goal > 0 ? s.goal : 20
      };
    } catch (e) { return { sortedIds: [], weekKey: L.weekKey(new Date()), weekCount: 0, goal: 20 }; }
  }
  var state = loadState();
  if (state.weekKey !== L.weekKey(new Date())) { state.weekKey = L.weekKey(new Date()); state.weekCount = 0; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
  function logSorted(itemId) {
    state.sortedIds.push(itemId);
    state.weekCount += 1;
    save(); renderImpact();
  }

  /* ---------- views ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  function showView(name) {
    tabs.forEach(function (t) {
      var active = t.getAttribute('data-view') === name;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    ['search', 'quiz', 'impact'].forEach(function (v) { $('view-' + v).hidden = v !== name; });
    if (name === 'impact') renderImpact();
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { showView(t.getAttribute('data-view')); }); });

  /* ---------- search + filters + detail ---------- */
  var activeBin = 'all';
  var selectedId = null;
  var filtersEl = $('filters');

  function renderFilters() {
    var counts = L.countByBin();
    var html = '<button type="button" class="chip' + (activeBin === 'all' ? ' is-active' : '') +
      '" data-bin="all" aria-pressed="' + (activeBin === 'all') + '"' +
      (activeBin === 'all' ? ' style="background:#17251b"' : '') + '>All bins · ' + L.ITEMS.length + '</button>';
    Object.keys(L.BINS).forEach(function (b) {
      var bin = L.BINS[b], active = activeBin === b;
      html += '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-bin="' + b +
        '" aria-pressed="' + active + '"' + (active ? ' style="background:' + bin.color + '"' : '') + '>' +
        bin.icon + ' ' + bin.label + ' · ' + counts[b] + '</button>';
    });
    filtersEl.innerHTML = html;
    Array.prototype.forEach.call(filtersEl.querySelectorAll('.chip'), function (chip) {
      chip.addEventListener('click', function () { activeBin = chip.getAttribute('data-bin'); renderFilters(); renderResults(); });
    });
  }

  function badge(item) {
    var bin = L.BINS[item.bin];
    return '<span class="badge" style="background:' + bin.color + '">' + bin.icon + ' ' + bin.label + '</span>';
  }

  function renderResults() {
    var q = $('search').value;
    var results = L.searchItems(q, activeBin);
    $('result-count').textContent = results.length + (results.length === 1 ? ' item' : ' items') +
      (q ? ' matching “' + q + '”' : '') + (activeBin !== 'all' ? ' in ' + L.BINS[activeBin].label : '');
    if (!results.length) {
      $('results').innerHTML = '<li class="empty">No match yet. Try a shorter word — e.g. “bottle”, “battery”, “box” — or clear the bin filter.</li>';
      return;
    }
    $('results').innerHTML = results.map(function (item) {
      return '<li><button type="button" class="item-card' + (item.id === selectedId ? ' is-selected' : '') +
        '" data-id="' + item.id + '" aria-label="' + esc(item.name) + ', goes to ' + L.BINS[item.bin].label + '">' +
        badge(item) +
        '<span class="item-name">' + esc(item.name) + '</span>' +
        '<span class="item-material">' + esc(item.material) + (item.co2e > 0 ? ' · saves ~' + L.formatCo2e(item.co2e) : '') + '</span>' +
        '</button></li>';
    }).join('');
    Array.prototype.forEach.call($('results').querySelectorAll('.item-card'), function (card) {
      card.addEventListener('click', function () { selectItem(card.getAttribute('data-id')); });
    });
  }

  function selectItem(id) {
    var item = L.getItemById(id);
    if (!item) return;
    selectedId = id;
    var bin = L.BINS[item.bin];
    $('detail').innerHTML =
      '<div class="bin-banner" style="background:' + bin.color + '"><span aria-hidden="true">' + bin.icon + '</span>' +
      '<span>Put it in: ' + bin.label + '</span></div>' +
      '<h2>' + esc(item.name) + '</h2>' +
      '<p class="muted">' + esc(bin.desc) + '</p>' +
      '<dl><dt>Material</dt><dd>' + esc(item.material) + '</dd>' +
      '<dt>Bin</dt><dd>' + bin.label + '</dd>' +
      '<dt>CO₂e saved*</dt><dd>' + (item.co2e > 0 ? '~' + L.formatCo2e(item.co2e) + ' vs landfill' : 'None — avoid / reduce this item') + '</dd></dl>' +
      '<p class="tip"><strong>Prep tip:</strong> ' + esc(item.tip) + '</p>' +
      '<button type="button" class="btn" id="log-sorted">I sorted this ✓</button>' +
      '<p class="muted small" id="log-note" aria-live="polite"></p>';
    $('log-sorted').addEventListener('click', function () {
      logSorted(item.id);
      $('log-note').textContent = 'Logged! See “My impact” — ' + state.sortedIds.length + ' item(s) sorted so far.';
    });
    renderResults();
  }

  $('search').addEventListener('input', renderResults);

  /* ---------- quiz ---------- */
  var quiz = null, quizLocked = false;
  function startQuiz(seed) {
    quiz = L.newQuizState(10, seed);
    quizLocked = false;
    renderQuiz();
  }
  function renderQuiz() {
    var body = $('quiz-body');
    $('quiz-score').textContent = 'Score ' + quiz.score;
    $('quiz-streak').textContent = '🔥 Streak ' + quiz.streak;
    $('quiz-bar').style.width = (quiz.answered / quiz.questions.length * 100) + '%';
    if (quiz.finished) {
      $('quiz-progress').textContent = 'Finished';
      var verdict = quiz.score >= 9 ? 'Sorting pro! 🏆' : quiz.score >= 7 ? 'Great sorting! 🌿' :
        quiz.score >= 5 ? 'Getting there — the tricky ones are hazardous & e-waste.' : 'Every expert started somewhere — search the items you missed.';
      body.innerHTML = '<p class="quiz-item">You scored ' + quiz.score + ' / ' + quiz.questions.length + '</p>' +
        '<p>' + verdict + '</p><p class="muted">Best streak: 🔥 ' + quiz.bestStreak +
        '. Correct answers were added to your impact counter.</p>' +
        '<div class="quiz-actions"><button type="button" class="btn" id="quiz-again">Play again</button>' +
        '<button type="button" class="btn ghost" id="quiz-impact">See my impact</button></div>';
      $('quiz-again').addEventListener('click', function () { startQuiz(); });
      $('quiz-impact').addEventListener('click', function () { showView('impact'); });
      return;
    }
    var q = quiz.questions[quiz.index];
    var item = L.getItemById(q.itemId);
    $('quiz-progress').textContent = 'Round ' + (quiz.index + 1) + '/' + quiz.questions.length;
    body.innerHTML =
      '<p class="muted">Which bin does this go in?</p>' +
      '<p class="quiz-item">' + esc(item.name) + '</p>' +
      '<p class="muted">Material: ' + esc(item.material) + '</p>' +
      '<div class="quiz-options" role="group" aria-label="Bin choices">' +
      q.options.map(function (b) {
        return '<button type="button" class="quiz-option" data-bin="' + b + '" aria-label="Choose ' + L.BINS[b].label + '">' +
          L.BINS[b].icon + ' ' + L.BINS[b].label + '</button>';
      }).join('') + '</div><div id="quiz-feedback"></div>';
    Array.prototype.forEach.call(body.querySelectorAll('.quiz-option'), function (btn) {
      btn.addEventListener('click', function () { answer(btn.getAttribute('data-bin'), btn); });
    });
  }
  function answer(chosen, btn) {
    if (quizLocked || quiz.finished) return;
    quizLocked = true;
    var currentItemId = quiz.questions[quiz.index].itemId;
    var out = L.answerQuiz(quiz, chosen);
    quiz = out.state;
    Array.prototype.forEach.call(document.querySelectorAll('.quiz-option'), function (b) {
      b.disabled = true;
      if (b.getAttribute('data-bin') === out.result.answer) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
    });
    if (out.result.correct) logSorted(currentItemId);
    $('quiz-score').textContent = 'Score ' + quiz.score;
    $('quiz-streak').textContent = '🔥 Streak ' + quiz.streak;
    $('quiz-bar').style.width = (quiz.answered / quiz.questions.length * 100) + '%';
    $('quiz-feedback').innerHTML =
      '<p class="feedback ' + (out.result.correct ? 'good' : 'bad') + '" role="status">' +
      (out.result.correct ? '✅ Correct! ' : '❌ Not quite. ') + esc(out.result.explanation) + '</p>' +
      '<div class="quiz-actions"><button type="button" class="btn" id="quiz-next">' +
      (quiz.finished ? 'See result' : 'Next item →') + '</button></div>';
    $('quiz-next').addEventListener('click', function () { quizLocked = false; renderQuiz(); });
    $('quiz-next').focus();
  }

  /* ---------- impact ---------- */
  function renderImpact() {
    var impact = L.impactFor(state.sortedIds);
    var goal = L.weeklyGoal(state.weekCount, state.goal);
    $('impact-count').textContent = impact.count;
    $('impact-co2e').textContent = L.formatCo2e(impact.co2e);
    $('impact-week').textContent = state.weekCount;
    $('ring-pct').textContent = goal.pct + '%';
    $('ring-fg').style.strokeDashoffset = String(326.7 * (1 - goal.pct / 100));
    $('goal-text').textContent = goal.complete
      ? '🎉 Weekly goal reached — ' + goal.done + ' of ' + goal.goal + ' items sorted!'
      : goal.done + ' of ' + goal.goal + ' items this week · ' + goal.remaining + ' to go';
    if (document.activeElement !== $('goal-input')) $('goal-input').value = state.goal;
  }
  $('goal-input').addEventListener('change', function () {
    var v = parseInt(this.value, 10);
    if (v > 0) { state.goal = Math.min(v, 500); save(); renderImpact(); }
  });
  $('impact-reset').addEventListener('click', function () {
    state.sortedIds = []; state.weekCount = 0; save(); renderImpact();
  });

  /* ---------- init + deep links (?view=quiz, ?q=battery, ?item=pizza-box) ---------- */
  var params = new URLSearchParams(window.location.search);
  renderFilters();
  renderResults();
  if (params.get('q')) $('search').value = params.get('q');
  var initial = params.get('item') && L.getItemById(params.get('item')) ? params.get('item')
    : (params.get('q') && L.searchItems(params.get('q'))[0] ? L.searchItems(params.get('q'))[0].id : 'pizza-box');
  selectItem(initial);
  if (params.get('bin') && L.BINS[params.get('bin')]) { activeBin = params.get('bin'); renderFilters(); renderResults(); }
  var seedParam = params.get('seed');
  startQuiz(seedParam ? parseInt(seedParam, 10) : undefined);
  renderImpact();
  var view = params.get('view');
  if (view === 'quiz' || view === 'impact' || view === 'search') showView(view);
})();
