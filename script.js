(() => {
  'use strict';
  const menu = document.querySelector('#menu');
  const nav = document.querySelector('.nav');
  const compact = matchMedia('(max-width: 860px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const links = [...document.querySelectorAll('#links a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const stations = [...document.querySelectorAll('[data-node]')];
  const dots = document.querySelectorAll('.spine span');
  const progress = document.querySelector('#progress');
  const trace = document.querySelector('#trace');
  document.documentElement.classList.add('js');

  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
  }
  menu.hidden = !compact.matches;
  compact.addEventListener('change', () => {
    toggleMenu(false);
    menu.hidden = !compact.matches;
  });
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) toggleMenu(false);
  });

  const clock = document.querySelector('#clock');
  const local = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit'
  });
  function showTime() {
    clock.textContent = local.format(new Date());
    setTimeout(showTime, 60000 - Date.now() % 60000);
  }
  showTime();

  let queued = false;
  function update() {
    queued = false;
    const end = document.documentElement.scrollHeight - innerHeight;
    const bottom = scrollY >= end - 2;
    const fraction = Math.max(0, Math.min(1, scrollY / (end || 1)));
    const header = nav.offsetHeight;
    const current = bottom ? sections.length - 1 : sections.findLastIndex(el =>
      el.getBoundingClientRect().top <= header + 40);
    // Interpolate between stations rather than giving unequal chapters equal scroll time.
    const stops = stations.map((el, i) => i === 0 ? 0 :
      Math.min(end, el.getBoundingClientRect().top + scrollY - innerHeight * .45));
    const stage = bottom ? stops.length-1 : Math.max(0, stops.findLastIndex(y => y <= scrollY));
    const next = stops[stage + 1];
    const step = next === undefined ? 0 : Math.max(0, (scrollY-stops[stage]) / (next-stops[stage]));
    const position = (stage + step)/(stops.length-1);
    progress.setAttribute('width', (100 * fraction).toFixed(2));
    links.forEach((link,i) => {
      if (current === i) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    trace.setAttribute('stroke-dashoffset', (1 - position).toFixed(4));
    stations.forEach((el,i) => {
      el.classList.toggle('current', i === stage);
      dots[i].classList.toggle('current', !reduced.matches && i === stage);
      dots[i].classList.toggle('past', reduced.matches || i < stage);
    });
  }
  function queue() {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }
  update();
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', queue);
  reduced.addEventListener('change', queue);
  document.fonts.ready.then(queue);
})();

(() => {
  const portraits = document.querySelectorAll('.portrait img');
  const frames = document.querySelectorAll('.frames button');
  const counter = document.querySelector('.portraits .mono');
  document.querySelector('.portraits figcaption').hidden=false;
  frames.forEach((button,i) => button.addEventListener('click', () => {
    portraits.forEach((photo,n) => {
      photo.classList.toggle('selected',n===i);
      photo.setAttribute('aria-hidden',String(n!==i));
      frames[n].setAttribute('aria-pressed',String(n===i));
    });
    counter.textContent=`0${i+1} / 03`;
  }));

  const routes = document.querySelector('#routes');
  for (let i=0;i<36;i++) {
    const y=30+190*i/35;
    const line=document.createElementNS('http://www.w3.org/2000/svg','path');
    line.setAttribute('d',`M0 ${y} C110 ${y} 75 125 160 125 S210 ${250-y} 320 ${250-y}`);
    routes.append(line);
  }
})();

(() => {
  if (!navigator.clipboard?.writeText) return;
  const copy = document.querySelector('#copy');
  const label = copy.querySelector('span');
  const email = document.querySelector('.email');
  let timer;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      label.textContent = 'Email copied';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(email);
      label.textContent = 'Email selected';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = 'Copy email'; }, 2400);
  });
})();

// Both secret entrances share a navigation lock and reset when returning via Back.
(() => {
  const word = document.querySelector('#first');
  const irish = document.querySelector('#irish');
  const trail = document.querySelector('#trail');
  const route = ['Work', 'Cork', 'Cook', 'Coop', 'Chop', 'Chap', 'Clap', 'Clay', 'Play'];
  let at = 0, typed = '', running = false, timer;
  let taps = 0, lastTap = 0, lastKey = 0;
  function reset() {
    clearTimeout(timer);
    trail.classList.remove('nearby', 'floating');
    taps = 0;
    at = 0;
    typed = '';
    running = false;
    word.textContent = route[0];
  }
  function step() {
    const before = route[at], after = route[++at];
    word.replaceChildren(...[...after].map((letter, i) => {
      if (letter.toLowerCase() === before[i].toLowerCase()) return letter;
      const turned = document.createElement('i');
      turned.textContent = letter;
      return turned;
    }));
  }
  function run() {
    running = true;
    clearTimeout(timer);
    if (at < route.length - 1) {
      step();
      timer = setTimeout(run, 210);
    } else {
      timer = setTimeout(() => { location.href = 'flipside/'; }, 650);
    }
  }
  function walk(position) {
    reset();
    running = true;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      location.href = '/walk/';
      return;
    }
    trail.classList.add(position);
    timer = setTimeout(() => { location.href = '/walk/'; }, 600);
  }
  irish.addEventListener('click', event => {
    if (running || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const now = performance.now();
    taps = now - lastTap < 900 ? taps + 1 : 1;
    lastTap = now;
    if (taps === 3) walk('nearby');
  });
  document.addEventListener('click', event => {
    typed = '';
    if (event.target !== irish) taps = 0;
  });
  addEventListener('scroll', () => { taps = 0; }, {passive:true});
  word.addEventListener('click', () => {
    if (running) return;
    clearTimeout(timer);
    step();
    if (at === 3) {
      running = true;
      timer = setTimeout(run, 300);
    } else {
      timer = setTimeout(reset, 5000);
    }
  });
  document.addEventListener('keydown', event => {
    if (running) return;
    taps = 0;
    if (event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.metaKey
      || event.altKey || event.key?.length !== 1 || !(event.target instanceof Element) || event.target.isContentEditable
      || event.target.closest('form, input, textarea, select, dialog, [role="textbox"], [role="combobox"]')) {
      typed = '';
      return;
    }
    const now = performance.now();
    if (now - lastKey > 2000) typed = '';
    lastKey = now;
    typed = (typed + event.key.toLowerCase()).slice(-4);
    if (typed === 'play') run();
    if (typed === 'walk') walk('floating');
  });
  addEventListener('pagehide', reset);
})();
