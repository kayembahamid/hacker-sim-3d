import { el, clear } from '../core/dom.js';
import { bus } from '../core/bus.js';
import { format } from '../core/clock.js';
import { icon } from './icons.js';
import { audio } from '../core/audio.js';
import { load, save } from '../core/storage.js';

// The frame round the room, laid out the way RansomLeak's player is: a story
// panel on the left, the room on the right.
//
//   story panel   brand, progress through the episode, the current moment in
//                 words, an insight, a log of the evening, and the objective
//                 with a hint on request
//   stage         the room, the player badge and clock, tools, captions, and
//                 a Back button whenever the camera is close up
//
// On a phone the story panel becomes a sheet under the room.
export class Shell {
  constructor({ root, product }) {
    this.product = product;
    this.root = root;
    root.classList.add('sim-app');
    root.dataset.product = product.id;

    this.buildSide();
    this.buildStage();
    root.append(this.side, this.stage);

    this.textSize = load('textSize', 'normal');
    this.applyTextSize();
    this.collapsed = load('sideCollapsed', false) && !window.matchMedia('(max-width: 999px), (max-height: 559px)').matches;
    this.applyCollapsed();
    this.guide = load('guide', true);
    this.renderGuideBtn();

    bus.on('clock:changed', ({ label }) => { this.clock.textContent = label; });
    bus.on('objective', ({ text }) => this.setObjective(text));
    bus.on('hint', ({ text }) => this.offerHint(text));
    bus.on('coach:step', (d) => this.showCoach(d));
    bus.on('scenario:complete', () => { this.clearCoach(); this.hideNext(); });
    bus.on('stage:complete', (d) => this.showNext(d));
    bus.on('stage:entered', () => this.hideNext());
    bus.on('camera:flightEnd', ({ pose }) => { this.coachArrived = pose !== 'overview'; this.renderCoach(); });
    bus.on('device:live', ({ id }) => this.setDeviceOpen(!!id, id));
    bus.on('scenario:start', (s) => this.setScenario(s));
    bus.on('intro:shown', (i) => { if (i && i.title) { this.stepTitle.textContent = i.title; this.stepBrief.textContent = i.lede || ''; } });
    bus.on('insight', ({ text, title }) => this.setInsight(text, title));
    bus.on('beat', (b) => this.addBeat(b));
    bus.on('progress', (p) => this.setProgress(p));
    bus.on('camera:flightEnd', ({ pose }) => this.setFocused(pose !== 'overview', pose));
    bus.on('camera:flightStart', ({ pose }) => { if (pose === 'overview') this.setFocused(false); });
    bus.on('audio:muted', ({ muted }) => this.renderSound(muted));
    bus.on('checklist', ({ items }) => { this.checkItems = items || null; this.renderChecklist(); });
    bus.on('world:changed', ({ state }) => { if (this.checkItems) this.renderChecklist(state); });
    bus.on('scenario:start', () => { this.checkItems = null; this.renderChecklist(); clear(this.banner); this.renderSteps(null); });
    bus.on('steps', (d) => this.renderSteps(d));
    bus.on('coach:autoride', ({ ms }) => this.countdown(ms));
    bus.on('overlay:opened', () => this.setDialog('.overlay'));
    bus.on('overlay:closed', () => this.setDialog(null));
    bus.on('menu:opened', () => this.setDialog('.menu-overlay'));
    bus.on('menu:closed', () => this.setDialog(null));
    this.watchClearance();
  }

  // ------------------------------------------------------ what is in front
  // Whatever is behind the title card, the debrief or an open dialog cannot be
  // reached by Tab or by a screen reader until it is in front again.
  setCover(cover) { this.cover = cover; this.renderInert(); }

  setDialog(selector) { this.dialog = selector; this.renderInert(); }

  renderInert() {
    const { dialog, cover } = this;
    this.side.inert = !!(dialog || cover);
    for (const node of this.stage.children) {
      node.inert = dialog ? !node.matches(dialog)
        : cover === 'title' ? !node.matches('.screen-root, .stage-top, .menu-overlay, .overlay, .loading')
          : cover === 'debrief' ? !node.matches('.screen-root, .menu-overlay, .overlay')
            : false;
    }
  }

  // How much of the stage the bars at the top and the bottom take, measured,
  // so a device never lies under them. The numbers go to the stylesheet too.
  clearance() {
    return { top: this.top.offsetHeight, bottom: this.bottom.offsetHeight };
  }

  // Where the guide's card is, in the stage, or null when it is put away.
  cardBox() {
    if (this.coach.hidden || !this.coach.offsetParent) return null;
    const stage = this.stage.getBoundingClientRect();
    const card = this.coach.getBoundingClientRect();
    return { left: card.left - stage.left, top: card.top - stage.top, w: card.width, h: card.height };
  }

  watchClearance() {
    if (!window.ResizeObserver) return;
    const seen = new ResizeObserver(() => {
      const { top, bottom } = this.clearance();
      const task = this.task.offsetParent ? this.task : null;
      const set = (name, value) => this.stage.style.setProperty(name, `${value}px`);
      set('--top-h', top); set('--bottom-h', bottom);
      set('--task-x', task ? task.offsetLeft : 0); set('--task-y', task ? task.offsetTop : top);
      set('--task-w', task ? task.offsetWidth : 0); set('--task-h', task ? task.offsetHeight : 0);
      if (this.onClearance) this.onClearance();
    });
    for (const node of [this.top, this.bottom, this.task, this.coach, this.stage]) seen.observe(node);
  }

  // No room to go back to on the 2D screens.
  setFlat() { this.root.classList.add('is-flat'); this.nameBack(null); }

  nameBack(text) {
    const name = text || (this.root.classList.contains('is-flat') ? 'Back to all screens' : 'Back to the room');
    if (this.backLabel.textContent !== name) this.backLabel.textContent = name;
  }

  // The steps of the scenario, ticked off as they are done, with the one to do
  // now blinking. A scenario with its own to do list shows that instead.
  renderSteps(d) {
    this.stepsData = d;
    const list = d && d.steps;
    const show = !!(list && list.length && !this.checkItems);
    this.stepsWrap.hidden = !show;
    if (!show) return;
    this.stepsCount.textContent = `${d.done} of ${d.total} done`;
    clear(this.stepList);
    list.forEach((st, i) => {
      this.stepList.append(el('li', { class: `is-${st.state}` }, [
        el('span', { class: 'sl-dot' }, [st.state === 'done' ? icon('check') : el('b', { text: String(i + 1) })]),
        el('span', { class: 'sl-text', text: st.label })
      ]));
    });
  }

  // A to do list for scenarios with several jobs in any order. Each item is
  // ticked by a world flag, so a rewind unticks it again.
  renderChecklist(state) {
    const items = this.checkItems;
    this.checklist.hidden = !items;
    if (!items) return;
    const flags = (state || this.lastState || {}).flags || {};
    if (state) this.lastState = state;
    clear(this.checklist);
    const now = items.findIndex((it) => !flags[it.flag]);
    items.forEach((it, i) => {
      const done = !!flags[it.flag];
      this.checklist.append(el('li', { class: done ? 'is-done' : i === now ? 'is-now' : '' }, [icon(done ? 'check' : 'target'), el('span', { text: it.label })]));
    });
    if (this.stepsWrap) this.stepsWrap.hidden = true;
  }

  // ---------------------------------------------------------------- side
  buildSide() {
    const p = this.product;
    this.pct = el('span', { class: 'sp-pct', text: '0%' });
    this.bar = el('i');
    this.dots = el('ol', { class: 'sp-dots', 'aria-hidden': 'true' });

    this.stepNum = el('span', { class: 'ss-num', text: '1' });
    this.stepKind = el('span', { class: 'ss-kind' });
    this.stepTitle = el('h2', { class: 'ss-title', text: p.title });
    this.stepBrief = el('p', { class: 'ss-brief', text: p.lede });
    this.insightTitle = el('span', { text: 'Insight' });
    this.insightText = el('p');
    this.insight = el('div', { class: 'ss-insight', hidden: true }, [
      el('div', { class: 'ssi-head' }, [icon('bulb'), this.insightTitle]), this.insightText
    ]);
    this.feed = el('ol', { class: 'feed-list' });
    this.checklist = el('ul', { class: 'ss-checklist', hidden: true, 'aria-label': 'Things to do' });
    this.stepsCount = el('span', { class: 'ssl-count' });
    this.stepList = el('ol', { class: 'ss-steps' });
    this.stepsWrap = el('div', { class: 'ss-stepwrap', hidden: true, 'aria-label': 'Steps in this lesson' }, [
      el('div', { class: 'ssl-head' }, [el('span', { text: 'Your steps' }), this.stepsCount]), this.stepList
    ]);

    this.objText = el('p', { class: 'so-text', text: 'Press start when you are ready.' });
    this.hintText = el('p', { class: 'so-hinttext', hidden: true });
    this.hintBtn = el('button', {
      class: 'so-hint', type: 'button', hidden: true,
      onclick: () => this.revealHint()
    }, [icon('bulb'), 'Show me a hint']);

    this.collapseBtn = el('button', {
      class: 'side-collapse', type: 'button', 'aria-label': 'Hide the story panel',
      onclick: () => { this.collapsed = !this.collapsed; save('sideCollapsed', this.collapsed); this.applyCollapsed(); }
    }, [icon('back')]);

    this.sheetBtn = el('button', {
      class: 'side-sheet-toggle', type: 'button', 'aria-expanded': 'false',
      onclick: () => this.toggleSheet()
    }, [el('span', { class: 'sst-grip' }), el('span', { class: 'sst-text', text: 'Story' })]);

    this.side = el('aside', { class: 'side', 'aria-label': 'Story' }, [
      this.sheetBtn,
      el('div', { class: 'side-head' }, [
        el('a', { class: 'side-brand', href: p.home || '#', target: '_blank', rel: 'noopener' }, [
          el('img', { src: `${import.meta.env.BASE_URL}${p.logo || 'logo.png'}`, alt: '', width: '32', height: '32' }),
          el('span', { class: 'sb-text' }, [el('b', { text: p.brand }), el('small', { text: p.episodeLabel })])
        ]),
        this.collapseBtn
      ]),
      el('div', { class: 'side-progress' }, [
        el('div', { class: 'sp-row' }, [el('span', { class: 'sp-label', text: 'Progress' }), this.pct]),
        el('div', { class: 'sp-bar', role: 'progressbar', 'aria-label': 'Progress through the episode' }, [this.bar]),
        this.dots
      ]),
      el('div', { class: 'side-body' }, [
        el('section', { class: 'side-step', 'aria-live': 'polite' }, [
          el('div', { class: 'ss-kicker' }, [this.stepNum, this.stepKind]),
          this.stepTitle, this.stepBrief, this.stepsWrap, this.checklist, this.insight
        ]),
        el('section', { class: 'side-feed' }, [el('h3', { text: p.feedTitle || 'Tonight so far' }), this.feed])
      ]),
      el('div', { class: 'side-objective', 'aria-live': 'polite' }, [
        el('div', { class: 'so-label' }, [icon('target'), el('span', { text: 'Your move' })]),
        this.objText, this.hintBtn, this.hintText
      ])
    ]);
  }

  toggleSheet(force) {
    const open = force ?? !this.side.classList.contains('is-open');
    this.side.classList.toggle('is-open', open);
    this.sheetBtn.setAttribute('aria-expanded', String(open));
  }

  applyCollapsed() {
    this.root.classList.toggle('side-collapsed', !!this.collapsed);
    window.dispatchEvent(new Event('resize'));
  }

  setScenario({ index, count, title, kind, brief, insight }) {
    this.stepNum.textContent = String(index ?? 1);
    this.stepKind.textContent = kind || '';
    this.stepKind.hidden = !kind;
    this.stepTitle.textContent = title || '';
    this.stepBrief.textContent = brief || '';
    this.setInsight(insight);
    this.side.querySelector('.side-body').scrollTop = 0;
  }

  setInsight(text, title = 'Insight') {
    this.insight.hidden = !text;
    this.insightTitle.textContent = title;
    this.insightText.textContent = text || '';
  }

  setObjective(text) {
    this.objText.textContent = text || '';
    this.taskText.textContent = text || '';
    this.task.hidden = !text;
    this.toggleTask(false);
    this.hintText.hidden = true;
    this.hintBtn.hidden = true;
    this.pendingHint = null;
    this.side.classList.remove('has-hint');
  }

  // A hint is offered, never forced: the player chooses to read it.
  offerHint(text) {
    this.pendingHint = text;
    this.hintBtn.hidden = !text;
    this.side.classList.toggle('has-hint', !!text);
  }

  revealHint() {
    if (!this.pendingHint) return;
    this.hintText.textContent = this.pendingHint;
    this.hintText.hidden = false;
    this.hintBtn.hidden = true;
    bus.emit('hint:revealed', { text: this.pendingHint });
  }

  addBeat({ time, text, tone = 'neutral' }) {
    if (!text) return;
    const item = el('li', { class: `beat beat-${tone}` }, [
      el('span', { class: 'beat-time', text: time || '' }), el('span', { class: 'beat-text', text })
    ]);
    this.feed.prepend(item);
    while (this.feed.children.length > 30) this.feed.lastChild.remove();
  }

  clearFeed() { clear(this.feed); }

  setProgress({ done = 0, total = 1, fraction }) {
    const f = fraction ?? done / Math.max(1, total);
    const pct = Math.round(Math.min(1, Math.max(0, f)) * 100);
    this.pct.textContent = `${pct}%`;
    this.bar.style.width = `${pct}%`;
    this.bar.parentElement.setAttribute('aria-valuenow', String(pct));
    clear(this.dots);
    for (let i = 0; i < total; i++) {
      this.dots.append(el('li', { class: i < done ? 'is-done' : i === done ? 'is-now' : '' }));
    }
  }

  // --------------------------------------------------------------- stage
  buildStage() {
    const p = this.product;
    this.clock = el('span', { class: 'who-clock', text: format(p.clock.start) });
    this.who = el('div', { class: 'who' }, [
      el('span', { class: 'who-avatar', text: p.player.initial || p.player.name[0] }),
      el('span', { class: 'who-text' }, [el('b', { text: p.player.name }), el('small', { text: p.player.role })]),
      el('span', { class: 'who-time' }, [icon('clock'), this.clock])
    ]);

    this.placesBtn = el('button', { class: 'tool', type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false', onclick: () => this.togglePlaces() }, [icon('places'), el('span', { class: 'tool-label', text: 'Go to' })]);
    this.placesMenu = el('div', { class: 'places', role: 'menu', hidden: true, 'aria-label': 'Places in the room' });
    this.textBtn = el('button', { class: 'tool', type: 'button', onclick: () => this.cycleTextSize() }, [icon('text'), el('span', { class: 'tool-label', text: 'Text' })]);
    this.soundBtn = el('button', {
      class: 'tool', type: 'button', onclick: () => { audio.start(); audio.toggle(); }
    });
    this.renderSound(audio.muted);
    this.guideBtn = el('button', { class: 'tool', type: 'button', onclick: () => this.toggleGuide() }, [icon('compass'), el('span', { class: 'tool-label', text: 'Guide' })]);
    this.menuBtn = el('button', { class: 'tool', type: 'button', 'aria-label': 'Game menu', onclick: () => bus.emit('menu:open', {}) }, [icon('menu')]);

    this.backLabel = el('span', { text: 'Back to the room' });
    this.backBtn = el('button', {
      class: 'back-btn', type: 'button', hidden: true,
      onclick: () => bus.emit('room:back', {})
    }, [icon('back'), this.backLabel, el('kbd', { text: 'Esc' })]);
    // The task, for a small screen with a device open, where the story panel
    // has no room. Two lines of it, or all of it when pressed.
    this.taskText = el('span', { class: 'tn-text' });
    this.task = el('button', {
      class: 'task-now', type: 'button', hidden: true, 'aria-expanded': 'false',
      onclick: () => this.toggleTask()
    }, [icon('target'), el('span', { class: 'sr', text: 'Your move:' }), this.taskText]);
    this.buildNext();
    this.buildCoach();
    this.captions = el('div', { class: 'captions', role: 'status', 'aria-live': 'polite' });
    this.banner = el('div', { class: 'room-banners', 'aria-live': 'polite' });

    this.layers = el('div', { class: 'stage-layers' });
    this.storyBtn = el('button', {
      class: 'tool story-open', type: 'button', 'aria-label': 'Show the story panel',
      onclick: () => { this.collapsed = false; save('sideCollapsed', false); this.applyCollapsed(); }
    }, [icon('forward'), el('span', { class: 'tool-label', text: 'Story' })]);
    this.top = el('div', { class: 'stage-top ui-layer' }, [
      el('div', { class: 'stage-top-left' }, [this.storyBtn, this.who]),
      this.task,
      el('div', { class: 'tools' }, [this.placesBtn, this.guideBtn, this.textBtn, this.soundBtn, this.menuBtn]),
      this.placesMenu
    ]);
    this.bottom = el('div', { class: 'stage-bottom ui-layer' }, [this.nextBtn, this.coach, this.coachPeek, this.captions, this.backBtn]);
    this.stage = el('main', { class: 'stage', id: 'stage' }, [this.layers, this.top, this.banner, this.bottom]);

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (!this.placesMenu.hidden) { this.togglePlaces(false); return; }
        bus.emit('room:back', {});
      }
    });
    document.addEventListener('pointerdown', (ev) => {
      if (!this.placesMenu.hidden && !ev.target.closest('.places') && !ev.target.closest('.tool')) this.togglePlaces(false);
    });
  }

  toggleTask(force) {
    const open = force ?? this.task.getAttribute('aria-expanded') !== 'true';
    this.task.setAttribute('aria-expanded', String(open));
    this.task.classList.toggle('is-open', open);
  }

  renderSound(muted) {
    this.soundBtn.replaceChildren(icon(muted ? 'soundOff' : 'soundOn'), el('span', { class: 'tool-label', text: muted ? 'Sound off' : 'Sound on' }));
    this.soundBtn.setAttribute('aria-pressed', String(!muted));
  }

  // ----------------------------------------------------------------- next
  // When a step is finished but nothing else marks it (no card of its own), a
  // clear Next button drops in at the bottom of the room: it is the plain
  // "you did it, move on" moment, and it is how you reach the next step.
  buildNext() {
    this.nextLabel = el('b', { class: 'ns-label', text: 'Next step' });
    this.nextKicker = el('small', { class: 'ns-kicker', text: 'Step complete' });
    // What the next step is, so pressing it is never a leap in the dark.
    this.nextAbout = el('small', { class: 'ns-about', hidden: true });
    // What the player just did, and the lesson in it: the game is for learning.
    this.nextDid = el('b', { class: 'ns-did', hidden: true });
    this.nextLearn = el('span', { class: 'ns-learn', hidden: true });
    this.nextBtn = el('button', {
      class: 'next-step', type: 'button', hidden: true, onclick: () => this.goNext()
    }, [
      el('span', { class: 'ns-check' }, [icon('check')]),
      el('span', { class: 'ns-text' }, [this.nextKicker, this.nextDid, this.nextLearn, el('span', { class: 'ns-go' }, [this.nextLabel, icon('forward', 'ns-arrow')]), this.nextAbout])
    ]);
  }

  showNext({ last, nextObjective, did, learned, step, steps } = {}) {
    this.pendingNext = true;
    this.nextAbout.hidden = !nextObjective;
    this.nextAbout.textContent = nextObjective ? `Next: ${nextObjective}` : '';
    this.nextKicker.textContent = step && steps ? `Step ${step} of ${steps} done` : last ? 'All done' : 'Step complete';
    this.nextDid.hidden = !did;
    this.nextDid.textContent = did ? `Nice: ${did.replace(/\.$/, '')}.` : '';
    this.nextLearn.hidden = !learned;
    this.nextLearn.textContent = learned ? `Why it matters: ${learned}` : '';
    this.nextLabel.textContent = last ? 'Finish this lesson' : 'Next step';
    this.nextBtn.hidden = false;
    this.root.classList.add('has-next');
    this.renderCoach();   // the finished step's card steps aside for the button
    this.nextBtn.focus({ preventScroll: true });
  }

  hideNext() {
    this.pendingNext = false;
    this.nextBtn.hidden = true;
    this.root.classList.remove('has-next');
  }

  goNext() {
    this.nextBtn.hidden = true;
    bus.emit('coach:next', {});
  }

  // ---------------------------------------------------------------- coach
  // The guided walkthrough: a small card over the room that says, in plain
  // words, what to do now and offers to fly the camera to the right thing. It
  // is on by default and can be turned off, and it can be tucked away step by
  // step to a small tab without leaving the game.
  buildCoach() {
    this.coachObj = el('p', { class: 'coach-obj', hidden: true });
    this.coachText = el('p', { class: 'coach-text' });
    this.coachWhy = el('p', { class: 'coach-why', hidden: true });
    this.coachTick = el('p', { class: 'coach-tick', hidden: true });
    this.coachBar = el('ol', { class: 'coach-bar', 'aria-hidden': 'true' });
    this.coachKicker = el('span', { class: 'coach-kicker', text: 'Next step' });
    this.coachGo = el('button', { class: 'coach-go', type: 'button', onclick: () => this.coachGoto() }, [
      icon('places'), el('span', { class: 'cg-label', text: 'Take me there' })
    ]);
    this.coachActions = el('div', { class: 'coach-actions' }, [this.coachGo]);
    this.coach = el('div', { class: 'coach', role: 'status', 'aria-live': 'polite', hidden: true }, [
      el('div', { class: 'coach-head' }, [
        el('span', { class: 'coach-badge' }, [icon('compass')]),
        this.coachKicker,
        el('button', { class: 'coach-x', type: 'button', 'aria-label': 'Tuck this away', onclick: () => this.dismissCoach() }, [icon('close')])
      ]),
      this.coachBar, this.coachTick, this.coachObj, this.coachText, this.coachWhy, this.coachActions
    ]);
    this.peekText = el('span', { text: 'What now?' });
    this.coachPeek = el('button', {
      class: 'coach-peek', type: 'button', hidden: true, 'aria-label': 'Show me what to do',
      onclick: () => this.expandCoach()
    }, [icon('compass'), this.peekText]);
  }

  showCoach(d) {
    this.coachData = d;
    this.coachDismissed = false;
    this.coachForceOpen = false;
    this.coachArrived = false;
    this.renderCoach();
  }

  // While a phone or computer is open on a small screen its controls sit where
  // the coach card would, so the coach steps aside to its small tab; the player
  // can still tap it open.
  setDeviceOpen(open, id = null) {
    this.deviceOpen = open;
    this.deviceId = open ? id : null;
    if (!open) this.coachForceOpen = false;
    this.renderCoach();
  }

  renderCoach() {
    const d = this.coachData;
    const active = !!(this.guide && d && !this.pendingNext);
    if (!active) { this.coach.hidden = true; this.coachPeek.hidden = true; this.root.classList.remove('has-coach'); return; }
    // On a wide screen the phone leaves room beside it, so the card stays up,
    // docked to the right, and the player can read the step while doing it.
    const docked = this.deviceId === 'phone' && window.matchMedia('(min-width: 1280px) and (min-height: 560px)').matches;
    const collapsed = this.coachDismissed || (this.deviceOpen && !this.coachForceOpen && !docked);
    this.coachPeek.hidden = !collapsed;
    this.coach.hidden = collapsed;
    this.root.classList.toggle('has-coach', !collapsed);
    if (collapsed) return;

    // Step 2 of 4, with a bar that fills as steps are done and blinks on this one.
    const n = d.step || 0;
    const total = d.steps || 0;
    this.coachKicker.textContent = n && total ? `Step ${n} of ${total}` : 'Next step';
    this.peekText.textContent = n && total ? `What now? ${n}/${total}` : 'What now?';
    clear(this.coachBar);
    this.coachBar.hidden = !(total > 1);
    for (let i = 1; i <= total; i++) {
      const done = d.marks ? !!d.marks[i - 1] : i < n;
      this.coachBar.append(el('li', { class: done ? 'is-done' : i === n ? 'is-now' : '' }));
    }
    this.coachTick.hidden = !d.ticked;
    this.coachTick.replaceChildren(...(d.ticked ? [icon('check'), el('span', { text: `Done: ${d.ticked}` })] : []));

    const obj = (d.item || d.objective || '').trim();
    const hint = (d.hint || '').trim();
    const main = hint || obj || 'Take a look around the room and follow what feels off.';
    const showObj = obj && hint && obj !== hint;
    this.coachObj.hidden = !showObj;
    this.coachObj.textContent = showObj ? obj : '';
    this.coachText.textContent = main;
    const why = (d.why || '').trim();
    this.coachWhy.hidden = !why;
    this.coachWhy.replaceChildren(...(why ? [icon('bulb'), el('span', { text: why })] : []));
    // Offer the ride only while we are still standing back in the room, and only
    // for something the player can actually reach; once the camera is in close
    // there is nothing left to fly to.
    const canGo = !!d.target && !this.coachArrived && !this.deviceOpen && (!this.canReach || this.canReach(d.target));
    this.coachGo.hidden = !canGo;
    this.coachActions.hidden = !canGo;
    if (canGo) this.coachGo.querySelector('.cg-label').textContent = d.targetLabel ? `Go to ${d.targetLabel}` : 'Take me there';
  }

  // The guide is about to drive: the button fills up while it counts down, so
  // the player sees the ride coming (and can take over by doing anything).
  countdown(ms) {
    const go = this.coachGo;
    go.classList.remove('is-counting');
    if (!ms) return;
    go.style.setProperty('--ride', `${ms}ms`);
    void go.offsetWidth;
    go.classList.add('is-counting');
  }

  coachGoto() {
    if (this.coachData && this.coachData.target) bus.emit('coach:goto', { target: this.coachData.target });
  }

  dismissCoach() { this.coachDismissed = true; this.coachForceOpen = false; this.renderCoach(); }
  expandCoach() { this.coachDismissed = false; this.coachForceOpen = true; this.renderCoach(); }
  clearCoach() { this.coachData = null; this.renderCoach(); }

  toggleGuide() {
    this.guide = !this.guide;
    save('guide', this.guide);
    this.renderGuideBtn();
    this.renderCoach();
  }

  renderGuideBtn() {
    if (!this.guideBtn) return;
    this.guideBtn.classList.toggle('is-off', !this.guide);
    this.guideBtn.setAttribute('aria-pressed', String(this.guide));
    const label = this.guideBtn.querySelector('.tool-label');
    if (label) label.textContent = this.guide ? 'Guide' : 'Guide off';
  }

  // The keyboard and screen reader route to every object in the room.
  setPlaces(list, onPick) {
    this.placeList = list;
    this.onPick = onPick;
    this.renderPlaces();
  }

  renderPlaces() {
    clear(this.placesMenu);
    for (const def of (this.placeList || []).filter((d) => d.available !== false)) {
      this.placesMenu.append(el('button', {
        class: 'place', type: 'button', role: 'menuitem', dataset: { place: def.id },
        onfocus: () => bus.emit('places:focus', { id: def.id }),
        onblur: () => bus.emit('places:focus', { id: null }),
        onclick: () => { this.togglePlaces(false); this.onPick && this.onPick(def.id); }
      }, [icon(def.icon || 'eye'), el('span', { class: 'place-text' }, [el('b', { text: def.label }), def.hint ? el('small', { text: def.hint }) : null])]));
    }
  }

  togglePlaces(force) {
    const open = force ?? this.placesMenu.hidden;
    this.renderPlaces();
    this.placesMenu.hidden = !open;
    this.placesBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      const first = this.placesMenu.querySelector('button');
      if (first) first.focus();
      this.placesMenu.onkeydown = (ev) => {
        const items = [...this.placesMenu.querySelectorAll('button')];
        const i = items.indexOf(document.activeElement);
        if (ev.key === 'ArrowDown') { ev.preventDefault(); items[(i + 1) % items.length].focus(); }
        if (ev.key === 'ArrowUp') { ev.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      };
    }
  }

  setFocused(focused) {
    this.backBtn.hidden = !focused;
    this.root.classList.toggle('is-focused', focused);
    if (focused) this.backBtn.focus({ preventScroll: true });
  }

  // A notification in the room itself: something is happening over there.
  roomBanner({ title, body, icon: iconName = 'bell', action, onAction, ms = 6000, always = false }) {
    const node = el('div', { class: `room-banner${always ? ' is-always' : ''}` }, [
      el('span', { class: 'rb-icon' }, [icon(iconName)]),
      el('span', { class: 'rb-text' }, [el('b', { text: title }), body ? el('span', { text: body }) : null]),
      action ? el('button', { class: 'rb-action', type: 'button', text: action, onclick: () => { node.remove(); onAction && onAction(); } }) : null
    ]);
    this.banner.append(node);
    setTimeout(() => node.classList.add('is-out'), ms);
    setTimeout(() => node.remove(), ms + 600);
    return node;
  }

  cycleTextSize() {
    const order = ['normal', 'large', 'larger'];
    this.textSize = order[(order.indexOf(this.textSize) + 1) % order.length];
    save('textSize', this.textSize);
    this.applyTextSize();
  }

  applyTextSize() {
    document.documentElement.dataset.textSize = this.textSize;
    const label = this.textBtn && this.textBtn.querySelector('.tool-label');
    if (label) label.textContent = { normal: 'Text', large: 'Text +', larger: 'Text ++' }[this.textSize];
  }
}
