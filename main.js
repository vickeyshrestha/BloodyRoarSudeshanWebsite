// Sudeshans Roar: official website. Plain JS, no libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- data ----------
  const FIGHTERS = [
    ['munna', 'Munna Thapa', 'Bengal Tiger', 'Agile mountain striker with razor tiger claws and a knockback kick.'],
    ['vickey', 'Vickey Shrestha', 'Black Panther', 'Hurricane Kick and Rising Dragon as a man; Tornado Claw and Soaring Kick as the panther.'],
    ['adheesh', 'Adheesh Bhandari', 'Elephant', 'A towering juggernaut: thick hide, ivory tusks, crushing power.'],
    ['sunmaya', 'Sunmaya Tamang', 'Golden Bee', 'Acrobatic kickboxer whose Bee dives in with the spinning Drill Talon.'],
    ['beemal', 'Beemal K.C.', 'Saadhu the Monk', 'Ignites Blazing Ascent, a 5-hit flaming uppercut, then awakens the monk.'],
    ['ibu', 'Ibu Raj Thapa', 'Hippopotamus', 'Hockey enforcer whose hippo flattens foes with a ground-shaking body slam.'],
    ['sunil', 'Sunil Thapa', 'Billaa, the Weird Cat', 'Bowler-hatted trench-coat phantom who becomes an eerie shadow cat.'],
    ['sumit', 'Sumit J Thapa', 'Mouse', 'Lean, feral and blisteringly evasive, with razor claws.'],
    ['dinesh', 'Dinesh Sapkota', 'Mole', 'Hundred Palm Barrage on the punch chain, the spinning Burrow Drill on kicks.'],
    ['suwas', 'Suwas Thapa', 'Monkey', 'Muay Thai flying-knee rush, and the monkey\'s 5-hit Screw Upper tornado.'],
    ['nirbhaya', 'Nirbhaya Risal', 'Ant', 'Armored brawler whose Ant chains end in the Mandible Rush, a 5-hit rocket dash.'],
    ['krishna', 'Krishna Hari Thapa', 'Rooster', 'Rooster martial artist with a 5-hit, wing-spread Beak Rush.'],
    ['sarin', 'Sarin Rajkarnikar', 'Gunslinger Rooster', 'The 6-kick Whirlwind Rush, then twin pistols as the rooster.'],
    ['anita', 'Anita Galami', 'Kangaroo', 'Boot Snare kicks, then the Kangaroo\'s Skyward Bloom and Outback Cyclone.'],
    ['ayasha', 'Ayasha Shakya', 'Falcon', 'Taekwondo prodigy: Moonrise Flip and the 9-kick Falcon Dive, then the Falcon\'s Maximum Falcon ricochet.']
  ];
  const ART = [
    ['vickey', 'Vickey', 'The Black Panther / Mastermind', 'An executive in a long black coat and glasses on one side, a scarred black panther in tattered cloth on the other, with the morph stages in between.'],
    ['adheesh', 'Adheesh', 'Tactical Gray Elephant / Heavyweight', 'Leather-jacket brawler turned tusked heavyweight: military vest, cargo trousers, taped fists and studies of the tusks.'],
    ['sunmaya', 'Sunmaya', 'The Golden Bee / Aerial Striker', 'From a red patterned jacket to gold chitin armor, translucent wings, antennae and blade gauntlets built for diving attacks.'],
    ['beemal-munna', 'Beemal & Munna', 'The Monk and the Bengal Tiger', 'Beemal\'s saffron robes crackle with a ki aura; Munna leaps from a football jersey into a snarling feral striker.'],
    ['sunil', 'Sunil', 'The Shadow Feline / Street Brawler', 'The bowler hat and worn purple trench coat survive the change: claws, pointed ears and a long tail grow out from under them.'],
    ['sumit', 'Sumit', 'Street Rat / Hyper-Agile Hustler', 'Orange track jacket, purple trousers and high-tops, plus whiskers, incisors and a balancing tail sketched in strike schematics.'],
    ['suwas-ibu', 'Suwas & Ibu', 'Muay Thai Macaque and Hippo Grappler', 'A macaque in Muay Thai shorts throwing elbows and knees, and the first pass of Ibu\'s hippo: hip mass and heavyweight grapples.'],
    ['sarin-ibu-dinesh', 'Sarin, Ibu & Dinesh', 'Dive-bar brawler, hockey hippo, mole', 'Sarin at the bar, Ibu in hockey gear beside his hippo, and Dinesh\'s underground mole with excavator claws.'],
    ['anita', 'Anita', 'The Australian Kangaroo / Kickboxing Striker', 'Expedition gear and taped fists in human form; as the kangaroo she keeps the harness, gains powerful legs and fights balanced on her tail.'],
    ['ayasha', 'Ayasha', 'The Falcon / Aerial Taekwondo Striker', 'A black-belt dobok in human form; as the falcon she keeps the belt and the torn dobok, with feathered brows, talon feet and a wingspan built for diving kicks.']
  ];
  const STAGES = [
    ['jackpot', 'Neon Jackpot Strip', 'Las Vegas • Midnight'],
    ['skydeck', 'Manhattan Skydeck', 'New York • Rooftop at dusk'],
    ['overpass', 'Angel City Overpass', 'Los Angeles • Freeway nights'],
    ['vermilion', 'Vermilion Shrine', 'Kyoto • Sacred grounds'],
    ['swanlake', 'Swan Lake Citadel', 'Schwerin • Golden hour'],
    ['westminster', 'Westminster Warzone', 'London • Under siege'],
    ['raptor', 'Raptor Ridge', 'Lost Valley • Prehistoric pass'],
    ['tidebreaker', 'Tidebreaker Isle', 'Pacific Reef • Open sea'],
    ['ironhold', 'Ironhold Summit', 'Frostfang Peaks • Fortress'],
    ['aldermoor', 'Aldermoor Hollow', 'Gothic Hamlet • Moonrise'],
    ['bonegate', 'Bonegate Crypt', 'Forsaken Catacombs'],
    ['stonehaven', 'Stonehaven Hamlet', 'Cliffside Village • Overcast']
  ];

  // ---------- render ----------
  const roster = $('#roster');
  roster.innerHTML = FIGHTERS.map(([id, name, beast, desc]) => `
    <button class="fighter reveal" type="button" aria-label="${esc(name)}, beast form: ${esc(beast)}">
      <img class="human" src="/img/fighters/${id}-human.webp" alt="" loading="lazy" />
      <img class="beast" src="/img/fighters/${id}-beast.webp" alt="" loading="lazy" />
      <span class="info"><h3>${esc(name)}</h3><span class="bn">${esc(beast)}</span><span class="desc">${esc(desc)}</span></span>
    </button>`).join('');
  // tap toggles on touch screens (hover covers mice)
  roster.addEventListener('click', (e) => {
    const card = e.target.closest('.fighter');
    if (!card) return;
    const was = card.classList.contains('on');
    roster.querySelectorAll('.fighter.on').forEach((c) => c.classList.remove('on'));
    if (!was) card.classList.add('on');
  });

  $('#artGrid').innerHTML = ART.map(([file, name, role, desc]) => `
    <article class="art-card reveal">
      <button class="art-open" data-full="/img/concept/${file}.webp" data-title="${esc(name)}: ${esc(role)}">
        <img src="/img/concept/${file}-sm.webp" alt="Concept sheet: ${esc(name)}, ${esc(role)}" loading="lazy" width="520" height="693" />
      </button>
      <div class="cap"><h3>${esc(name)}</h3><span class="role">${esc(role)}</span><p>${esc(desc)}</p></div>
    </article>`).join('');

  $('#stageRail').innerHTML = STAGES.map(([id, name, tag]) => `
    <figure class="stage">
      <img src="/img/stages/${id}.webp" alt="${esc(name)} stage" loading="lazy" />
      <figcaption class="cap"><h3>${esc(name)}</h3><span>${esc(tag)}</span></figcaption>
    </figure>`).join('');

  // ---------- nav ----------
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const toggle = $('#navToggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  $('#navLinks').addEventListener('click', (e) => {
    if (e.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  });

  // ---------- scroll reveal ----------
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 8) * 60 + 'ms';
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  // ---------- embers ----------
  if (!reduce) {
    const box = $('#embers');
    const n = window.innerWidth < 700 ? 18 : 36;
    let html = '';
    for (let i = 0; i < n; i++) {
      const s = (2 + Math.random() * 4).toFixed(1);
      html += `<i style="left:${(Math.random() * 100).toFixed(1)}%;--s:${s}px;--d:${(7 + Math.random() * 9).toFixed(1)}s;--delay:${(-Math.random() * 14).toFixed(1)}s;--x:${(Math.random() * 160 - 80).toFixed(0)}px"></i>`;
    }
    box.innerHTML = html;
  }

  // ---------- YouTube: thumbnail until play, then the YouTube player in place ----------
  document.querySelectorAll('.yt').forEach((el) => {
    const play = () => {
      if (el.querySelector('iframe')) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${el.dataset.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
      f.title = el.dataset.title || 'YouTube video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      el.innerHTML = '';
      el.appendChild(f);
      el.style.cursor = 'default';
    };
    el.addEventListener('click', play);
  });
  // a higher-resolution thumbnail when YouTube has one (maxres is missing on some videos: keep hq)
  document.querySelectorAll('.yt img').forEach((img) => {
    const id = img.closest('.yt').dataset.id;
    const hi = new Image();
    hi.onload = () => { if (hi.naturalWidth > 200) img.src = hi.src; };
    hi.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  });

  // ---------- lightbox ----------
  const lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.art-open');
    if (!b) return;
    lbImg.src = b.dataset.full;
    lbImg.alt = b.dataset.title || '';
    lbCap.textContent = b.dataset.title || '';
    if (lb.showModal) lb.showModal(); else window.open(b.dataset.full, '_blank');
  });
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener('close', () => { lbImg.removeAttribute('src'); });

  // ---------- latest release label (GitHub; the buttons work without it) ----------
  fetch('https://api.github.com/repos/vickeyshrestha/BloodyRoarSudeshans/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel || !rel.tag_name) return;
      const el = $('#releaseInfo');
      const d = rel.published_at ? new Date(rel.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
      el.textContent = `Latest version ${rel.tag_name}${d ? ' · released ' + d : ''}`;
      el.hidden = false;
    })
    .catch(() => {});

  // ---------- browser edition (invite only): the code is checked by the game's own server ----------
  const inv = $('#inviteForm');
  if (inv) inv.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = $('#inviteCode').value.trim();
    if (!code) return;
    const base = atob('aHR0cHM6Ly9zdWRlc2hhbnMtcm9hci5wYWdlcy5kZXYv');
    window.open(base + '?invite=' + encodeURIComponent(code), '_blank', 'noopener');
  });

  $('#year').textContent = new Date().getFullYear();
})();
