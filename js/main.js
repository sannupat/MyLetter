(() => {
  'use strict';


  const content = window.LETTER_CONTENT;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const $ = (id) => document.getElementById(id);
  const pages = document.querySelectorAll('.page');

  const dom = {
    card: document.querySelector('.card'),
    cover: $('cover'),
    envelope: $('envelope'),
    paper: document.querySelector('.envelope__paper'),
    note: $('note'),
    letter: $('letter'),
    letterHeading: $('letterHeading'),
    letterMessage: $('letterMessage'),
    yes: $('yes'),
    later: $('later'),
    rain: $('rain'),
    song: $('song'),
    musicToggle: $('musicToggle'),
    backdrop: $('backdrop'),
  };

  /* "Not now" button: how it dodges before it gives up */
  const DODGE_LIMIT = 2;
  const DODGE_DISTANCE_PX = 60;

  /* Falling hearts on the celebration page */
  const HEART_COUNT = 24;
  const HEART_COLORS = ['#e998b6', '#95c2dd', '#e7bbce'];
  const RAIN_DURATION_MS = 7000;

  const MUSIC_VOLUME = 0.38;
  const MUSIC_FADE_IN_MS = 2500;

  const timing = content.animation;
  const envelopeScale = Number.isFinite(timing.envelopeScale) && timing.envelopeScale > 0
    ? timing.envelopeScale : 1;

  /* ------------------------------------------------------------------------
     Content
     ------------------------------------------------------------------------ */

  /** Fills every [data-text="section.key"] element from LETTER_CONTENT. */
  function bindContent() {
    const lookup = (path) => path.split('.').reduce((node, key) => node?.[key], content);

    document.querySelectorAll('[data-text]').forEach((node) => {
      node.textContent = lookup(node.dataset.text) ?? '';
    });

    dom.envelope.setAttribute('aria-label', content.cover.envelopeLabel);
  }

  const lines = content.letter.lines;
  let lineIndex = -1;
  let turningLetter = false;

  const CARD_SETTLE_MS = 1100;

  function animateText(frames, options) {
    if (reducedMotion.matches || !dom.letterMessage.animate) return;
    return dom.letterMessage.animate(frames, options).finished.catch(() => {});
  }

  function renderLine() {
    const line = lines[lineIndex];
    const { text, style } = typeof line === 'string' ? { text: line } : line;
    dom.letterMessage.textContent = text;
    dom.letterMessage.classList.toggle('letter__highlight', style === 'highlight');
    dom.note.dataset.progress = String(lineIndex + 1);
    document.dispatchEvent(new Event('pagechange'));

    return animateText(
      [
        { opacity: 0, offset: 0 },
        { opacity: 0.12, offset: 0.3 },
        { opacity: 0.54, offset: 0.67 },
        { opacity: 1, offset: 1 },
      ],
      { duration: timing.textRevealMs, delay: timing.textBlankMs, fill: 'backwards', easing: 'ease-in-out' },
    );
  }

  /* ------------------------------------------------------------------------
     Background video — always on (skipped only for "reduce motion")
     ------------------------------------------------------------------------ */

  function initBackdrop() {
    if (!content.assets.background || reducedMotion.matches) return;

    dom.backdrop.src = content.assets.background;
    dom.backdrop.hidden = false;
    dom.backdrop.play().catch(() => {}); // autoplay can be refused; the picture then stays on its first frame
  }


  /* ------------------------------------------------------------------------
     Music — one round icon button
     data-state: "playing" (waves icon) | "paused" (cross icon) | "retry"
     ------------------------------------------------------------------------ */

  let readerChoseMusic = false;

  function setMusicState(state) {
    const labels = {
      playing: content.ui.musicPause,
      paused: content.ui.musicPlay,
      retry: content.ui.musicRetry,
    };

    dom.musicToggle.dataset.state = state;
    dom.musicToggle.setAttribute('aria-label', labels[state]);
    dom.musicToggle.title = labels[state];
  }

  let fadeTimer;

  /** Raises the volume from silence to MUSIC_VOLUME (ignored on iPhones, which fix the volume). */
  function fadeMusicIn() {
    clearInterval(fadeTimer);
    dom.song.volume = 0;

    const startedAt = performance.now();
    fadeTimer = setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / MUSIC_FADE_IN_MS);
      dom.song.volume = MUSIC_VOLUME * progress;
      if (progress === 1) clearInterval(fadeTimer);
    }, 50);
  }

  function playMusic({ fade = false } = {}) {
    if (fade) {
      fadeMusicIn();
    } else {
      clearInterval(fadeTimer);
      dom.song.volume = MUSIC_VOLUME;
    }

    dom.song.play().catch(() => {
      clearInterval(fadeTimer);
      dom.song.volume = MUSIC_VOLUME;
      setMusicState('retry');
    });
  }

  function initMusic() {
    dom.song.src = content.assets.music;
    dom.song.volume = MUSIC_VOLUME;
    setMusicState('paused');

    dom.song.addEventListener('playing', () => setMusicState('playing'));
    dom.song.addEventListener('pause', () => setMusicState('paused'));

    dom.musicToggle.addEventListener('click', () => {
      readerChoseMusic = true;
      if (dom.song.paused) playMusic();
      else dom.song.pause();
    });
  }


  /* ------------------------------------------------------------------------
     Pages
     ------------------------------------------------------------------------ */

  function showPage(id, notify = true) {
    pages.forEach((page) => { page.hidden = page.id !== id; });
    dom.card.classList.remove('card--opening');
    dom.card.classList.toggle('card--reading', id === 'note');
    const focusTarget = id === 'note' ? dom.letter : $(id).querySelector('h2');
    if (id !== 'note') focusTarget.tabIndex = -1;
    focusTarget.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (notify) document.dispatchEvent(new Event('pagechange'));
  }

  let envelopeOpened = false;

  /**
   * The envelope bobs up and down while idle. Removing that animation would
   * make it jump, so freeze it where it is and ease it back to rest instead.
   */
  function settleEnvelope() {
    const frozen = getComputedStyle(dom.envelope).transform;
    dom.envelope.style.animation = 'none';
    dom.envelope.style.transform = frozen === 'none' ? '' : frozen;
    void dom.envelope.offsetWidth; // commit the frozen pose before easing out of it
    dom.envelope.style.transition = `transform ${600 * envelopeScale}ms cubic-bezier(0.3, 0.7, 0.3, 1)`;
    dom.envelope.style.transform = 'none';

  }

  async function revealLetter() {
    const from = dom.paper.getBoundingClientRect();
    const moving = !reducedMotion.matches && Boolean(dom.letter.animate);
    turningLetter = true;
    if (moving) dom.letter.classList.add('letter--arriving');
    showPage('note');

    try {
      if (moving) {
        const to = dom.letter.getBoundingClientRect();
        const deltaX = from.left + from.width / 2 - to.left - to.width / 2;
        const deltaY = from.top + from.height / 2 - to.top - to.height / 2;
        await dom.letter.animate(
          [
            { transform: `translate3d(${deltaX}px,${deltaY}px,0) scale(${from.width / to.width},${from.height / to.height})` },
            { transform: 'translate3d(0,0,0) scale(1)' },
          ],
          { duration: CARD_SETTLE_MS * envelopeScale, easing: 'cubic-bezier(.4,0,.22,1)' },
        ).finished.catch(() => {});
      }

      const titleReveal = moving && dom.letterHeading.animate?.(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 560 * envelopeScale, easing: 'ease-out' },
      );
      dom.letter.classList.remove('letter--arriving');
      if (titleReveal) await titleReveal.finished.catch(() => {});
    } finally {
      turningLetter = false;
    }
  }

  function openEnvelope() {
    if (envelopeOpened) return;
    envelopeOpened = true;

    // Browsers only allow audio after a click, so the song starts here, with a gentle fade-in.
    if (!readerChoseMusic) playMusic({ fade: true });

    if (reducedMotion.matches) {
      revealLetter();
      return;
    }

    dom.card.style.setProperty('--envelope-scale', envelopeScale);
    settleEnvelope();
    dom.card.classList.add('card--opening');
    dom.cover.classList.add('is-opening');
    dom.envelope.classList.add('is-open');
    setTimeout(revealLetter, 2950 * envelopeScale);
  }

  async function onLetterClick() {
    if (dom.note.hidden || turningLetter) return;
    if (lineIndex + 1 === lines.length) {
      showPage('ask');
      return;
    }

    turningLetter = true;
    try {
      const outgoing = lineIndex < 0 ? dom.letterHeading : dom.letterMessage;
      if (!reducedMotion.matches && outgoing.animate) {
        const fade = outgoing.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: timing.textFadeMs, easing: 'ease-in-out', fill: 'forwards' },
        );
        await fade.finished.catch(() => {});
        if (lineIndex < 0) dom.letter.classList.remove('letter--title-only');
        fade.cancel();
      } else {
        dom.letter.classList.remove('letter--title-only');
      }
      lineIndex += 1;
      const reveal = renderLine();
      if (reveal) await reveal;
    } finally {
      turningLetter = false;
    }
  }

  /* ------------------------------------------------------------------------
     Question & celebration
     ------------------------------------------------------------------------ */

  let dodgeCount = 0;

  /** "Not now" slides away twice (left, then right), then gets disabled. */
  function dodge() {
    if (dodgeCount >= DODGE_LIMIT) return;
    dodgeCount += 1;

    const spaceToSide = (dom.later.parentElement.clientWidth - dom.later.offsetWidth) / 2;
    const distance = Math.min(DODGE_DISTANCE_PX, Math.max(0, spaceToSide));
    const direction = dodgeCount === 1 ? -1 : 1;

    dom.later.style.transform = `translateX(${distance * direction}px)`;
    if (dodgeCount === DODGE_LIMIT) dom.later.disabled = true;
  }

  function celebrate() {
    if (reducedMotion.matches) return;

    const hearts = document.createDocumentFragment();

    for (let i = 0; i < HEART_COUNT; i += 1) {
      const heart = document.createElement('span');
      heart.className = 'rain__heart';
      heart.textContent = '♥';
      heart.style.left = `${((i + Math.random()) * 100) / HEART_COUNT}%`;

      const styles = {
        '--heart-color': HEART_COLORS[i % HEART_COLORS.length],
        '--heart-size': `${14 + Math.random() * 14}px`,
        '--fall-delay': `${i === 0 ? 0 : Math.random() * 1.8}s`,
        '--fall-duration': `${2 + Math.random() * 1.1}s`,
        '--drift': `${Math.random() * 56 - 28}px`,
      };
      for (const [name, value] of Object.entries(styles)) {
        heart.style.setProperty(name, value);
      }

      hearts.append(heart);
    }

    dom.rain.replaceChildren(hearts);
    setTimeout(() => dom.rain.replaceChildren(), RAIN_DURATION_MS);
  }


  /* ------------------------------------------------------------------------
     Debug: add ?fps=1 to the URL to show a frame-rate meter
     ------------------------------------------------------------------------ */

  function initFpsMeter() {
    if (new URLSearchParams(location.search).get('fps') !== '1') return;

    const meter = document.createElement('output');
    meter.className = 'fps-meter';
    document.body.append(meter);

    let windowStart = 0;
    let frames = 0;

    function tick(now) {
      if (!windowStart) windowStart = now;
      else frames += 1;

      if (now - windowStart >= 1000) {
        meter.textContent = `${Math.round((frames * 1000) / (now - windowStart))} fps`;
        windowStart = now;
        frames = 0;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }


  /* ------------------------------------------------------------------------
     Start
     ------------------------------------------------------------------------ */

  bindContent();
  initBackdrop();
  initMusic();
  initFpsMeter();

  dom.envelope.addEventListener('click', openEnvelope);
  dom.letter.addEventListener('click', onLetterClick);
  dom.later.addEventListener('click', dodge);
  dom.yes.addEventListener('click', () => {
    if (!$('end').hidden) return;
    showPage('end', false);
    document.dispatchEvent(new Event('letteraccepted'));
    celebrate();
  });

  window.SheetTracker.init(window.LETTER_SHEET_URL || content.sheetUrl || '');
})();
