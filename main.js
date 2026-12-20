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


  // ---------- download wizard: requirements -> how to install -> download ----------
  // Every download button opens it; without JavaScript the buttons still download directly.
  const wiz = $('#dlWizard');
  let latestRel = null;
  const PLATFORMS = {
    win: { title: 'Windows', req: 'Windows', cols: 4, guide: (portable) => `
      <p class="why">When you open the ${portable ? 'game' : 'installer'}, Windows may show a blue <strong>"Windows protected your PC"</strong> box. This is not a virus warning: Windows shows it for any new app whose maker hasn't bought a paid code-signing certificate. Here's how to get past it:</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>${portable ? 'SudeshansRoar-Windows-Portable.exe' : 'SudeshansRoar-Windows-Setup.exe'}</em>.</li>
        <li>If the blue box appears, click <b>More info</b>.<img src="/img/install/smartscreen-1.webp" alt="Windows protected your PC box, with the More info link under the message" width="532" height="498" /></li>
        <li>Click <b>Run anyway</b>.<img src="/img/install/smartscreen-2.webp" alt="The same box after More info, now showing the Run anyway button" width="524" height="493" /></li>
        <li>${portable ? 'The game starts right away, no install needed. Keep the .exe anywhere you like.' : 'Pick a folder (default <em>C:\\Games\\Sudeshans Roar</em>), press <b>Install</b>, and the game starts.'} From then on it updates itself.</li>
      </ol>
      <p class="safe">It's safe: the download comes straight from the game's official GitHub releases, built automatically from the game's own code. The warning only appears the first time.</p>` },
    mac: { title: 'macOS', req: 'macOS', cols: 4, guide: () => `
      <p class="why"><strong>One download for every Mac.</strong> It's a universal app: the same file runs natively on Apple silicon (M1, M2, M3, M4…) and on Intel Macs, so there's nothing to choose. Not sure which Mac you have? <em>Apple menu &rarr; About This Mac</em> shows <em>Chip: Apple M…</em> or <em>Processor: Intel…</em>. Either one works.</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>SudeshansRoar-macOS.dmg</em>.</li>
        <li><b>Drag</b> Sudeshans Roar into the <b>Applications</b> folder.</li>
        <li>Open the game from Applications. If macOS says Apple <em>cannot check it</em>, go to <b>System Settings &rarr; Privacy &amp; Security</b>.</li>
        <li>Scroll down, press <b>Open Anyway</b>, then <b>Open</b>. From then on it opens normally and updates itself.</li>
      </ol>
      <div class="fix">
        <p><strong>Does it say the app "is damaged and can't be opened"?</strong> It isn't damaged. macOS tags every file downloaded from the internet as "quarantined", and on newer Macs it refuses to open quarantined apps from developers without a paid Apple ID. Remove the tag once:</p>
        <ol>
          <li>Open <b>Terminal</b> (press <em>Cmd + Space</em>, type <em>Terminal</em>, press Return).</li>
          <li>Paste this and press Return:
            <div class="cmd"><code id="macCmd">xattr -cr "/Applications/Sudeshans Roar.app"</code><button type="button" class="cmd-copy" data-copy="macCmd">Copy</button></div></li>
          <li>Open the game again. You only ever need to do this once; updates install without it.</li>
        </ol>
      </div>
      <p class="safe">It's safe: the download comes straight from the game's official GitHub releases, built automatically from the game's own code. The command only removes macOS's "downloaded from the internet" tag from this one app.</p>` },
    android: { title: 'Android', req: 'Android', cols: 3, guide: () => `
      <p class="why">The game is installed directly from this website (not the Play Store), so Android asks for permission once.</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>SudeshansRoar-Android.apk</em> (from the download notification or your Downloads folder).</li>
        <li>If Android asks, turn on <b>Allow from this source</b> (<em>Install unknown apps</em>) for your browser, then go back.</li>
        <li>Tap <b>Install</b>, then <b>Open</b>. The game plays in landscape, full screen. Later updates download inside the game: just tap <b>Update</b>.</li>
      </ol>
      <p class="safe">It's safe: the download comes straight from the game's official GitHub releases, signed with the game's own key.</p>` }
  };
  // Injured Dragons (beta): same three-step guide, its own files and install steps. Downloads go straight to the game's
  // GitHub releases (file names carry the version, so the newest ones are looked up below).
  const DRAGONS_REL = 'https://github.com/vickeyshrestha/Multiple-Dragon/releases/latest';
  const DRAGONS_REQ = {
    win: '<p class="why">Windows 10 or 11, 64-bit. A PC with a gamepad plays best (up to 4 players on one screen); the keyboard works too.</p>',
    mac: '<p class="why">macOS 12 Monterey or newer. Pick the download that matches your Mac: <em>Apple menu &rarr; About This Mac</em> shows <em>Chip: Apple M…</em> (Apple silicon) or <em>Processor: Intel…</em> (Intel).</p>',
    android: '<p class="why">Android 7.0 or newer. The game is built for a desktop PC with a controller, but it plays on phones with the on-screen controls.</p>',
  };
  const DRAGONS = {
    win: { title: 'Windows', cols: 4, guide: (file) => `
      <p class="why">When you open the installer, Windows may show a blue <strong>"Windows protected your PC"</strong> box. This is not a virus warning: Windows shows it for any new app whose maker hasn't bought a paid code-signing certificate. Here's how to get past it:</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>${file}</em>.</li>
        <li>If the blue box appears, click <b>More info</b>.<img src="/img/install/smartscreen-1.webp" alt="Windows protected your PC box, with the More info link under the message" width="532" height="498" /></li>
        <li>Click <b>Run anyway</b>.<img src="/img/install/smartscreen-2.webp" alt="The same box after More info, now showing the Run anyway button" width="524" height="493" /></li>
        <li>Pick a folder, press <b>Install</b>, and start <b>Injured Dragons</b> from the desktop or Start menu shortcut.</li>
      </ol>
      <p class="safe">It's safe: the download comes straight from the game's official GitHub releases, built automatically from the game's own code. The warning only appears the first time.</p>` },
    mac: { title: 'macOS', cols: 4, guide: (file) => `
      <p class="why">There are two Mac downloads: <strong>Apple silicon</strong> (M1, M2, M3, M4…) and <strong>Intel</strong>. You picked <em>${file}</em>.</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>${file}</em>.</li>
        <li><b>Drag</b> Injured Dragons into the <b>Applications</b> folder.</li>
        <li>Open the game from Applications. If macOS says Apple <em>cannot check it</em>, go to <b>System Settings &rarr; Privacy &amp; Security</b>.</li>
        <li>Scroll down, press <b>Open Anyway</b>, then <b>Open</b>. From then on it opens normally.</li>
      </ol>
      <div class="fix">
        <p><strong>Does it say the app "is damaged and can't be opened"?</strong> It isn't damaged. macOS tags every file downloaded from the internet as "quarantined", and on newer Macs it refuses to open quarantined apps from developers without a paid Apple ID. Remove the tag once:</p>
        <ol>
          <li>Open <b>Terminal</b> (press <em>Cmd + Space</em>, type <em>Terminal</em>, press Return).</li>
          <li>Paste this and press Return:
            <div class="cmd"><code id="macCmdDragons">xattr -cr "/Applications/Injured Dragons.app"</code><button type="button" class="cmd-copy" data-copy="macCmdDragons">Copy</button></div></li>
          <li>Open the game again.</li>
        </ol>
      </div>
      <p class="safe">It's safe: the download comes straight from the game's official GitHub releases, built automatically from the game's own code. The command only removes macOS's "downloaded from the internet" tag from this one app.</p>` },
    android: { title: 'Android', cols: 3, guide: (file) => `
      <p class="why">The game is installed directly from this website (not the Play Store), so Android asks for permission once.</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>${file}</em> (from the download notification or your Downloads folder).</li>
        <li>If Android asks, turn on <b>Allow from this source</b> (<em>Install unknown apps</em>) for your browser, then go back.</li>
        <li>Tap <b>Install</b>, then <b>Open</b>. If Android says the app can't be installed over an older copy, uninstall the old Injured Dragons first, then install again.</li>
      </ol>
      <p class="safe">It's safe: the download comes straight from the game's official GitHub releases, built automatically from the game's own code.</p>` },
  };
  // newest releases first; each file comes from the newest release that already has it (a release's installers
  // appear one by one while they build)
  let dragonsRels = [];
  const DRAGONS_FILE = { win: /^Injured-Dragons-Setup-[\d.]+\.exe$/, 'mac-arm64': /-mac-arm64\.dmg$/, 'mac-x64': /-mac-x64\.dmg$/, android: /^Injured-Dragons-[\d.]+\.apk$/ };
  const dragonsPick = (kind) => {
    for (const rel of dragonsRels) {
      const asset = (rel.assets || []).find((x) => DRAGONS_FILE[kind].test(x.name));
      if (asset) return { rel, asset };
    }
    return null;
  };
  const dragonsAsset = (kind) => dragonsPick(kind)?.asset;
  const platformOf = (href) => (/\.apk$/i.test(href) ? 'android' : /\.dmg$/i.test(href) ? 'mac' : 'win');
  let step = 0, cur = null;
  function showStep(n) {
    step = n;
    wiz.querySelectorAll('.dlw-step').forEach((s) => { s.hidden = +s.dataset.step !== n; });
    wiz.querySelectorAll('.dlw-dots li').forEach((li, i) => { li.classList.toggle('on', i === n); li.classList.toggle('done', i < n); });
    $('#dlwBack').style.visibility = n === 0 ? 'hidden' : 'visible';
    $('#dlwNext').style.display = n === 2 ? 'none' : '';
    $('#dlwNext').textContent = n === 1 ? 'I understand, next' : 'Next';
    wiz.querySelector('.dlw-body').scrollTop = 0;
  }
  function openDragonsWizard(a) {
    const kind = a.dataset.dragons, plat = kind.startsWith('mac') ? 'mac' : kind, P = DRAGONS[plat];
    const asset = dragonsAsset(kind);
    const file = asset ? asset.name : { win: 'Injured-Dragons-Setup.exe', 'mac-arm64': 'Injured Dragons (Apple silicon) .dmg', 'mac-x64': 'Injured Dragons (Intel) .dmg', android: 'Injured-Dragons.apk' }[kind];
    $('#dlwKicker').textContent = 'Injured Dragons beta · ' + (plat === 'win' ? 'installer' : plat === 'mac' ? (kind === 'mac-arm64' ? 'Apple silicon .dmg' : 'Intel .dmg') : '.apk');
    $('#dlwTitle').textContent = P.title;
    $('#dlwReq').innerHTML = DRAGONS_REQ[plat];
    const g = $('#dlwGuide'); g.innerHTML = P.guide(file); g.style.setProperty('--cols', P.cols);
    const get = $('#dlwGet');
    // without the GitHub lookup (offline / rate limited) the button opens the release page instead
    get.href = asset ? `/dlid/${kind}?v=${encodeURIComponent(dragonsPick(kind).rel.tag_name)}&f=${encodeURIComponent(asset.name)}` : DRAGONS_REL;   // logged, then sent to GitHub
    get.textContent = 'Download for ' + P.title;
    $('#dlwFile').textContent = asset ? `${asset.name} · ${Math.round(asset.size / 1048576)} MB · ${dragonsPick(kind).rel.tag_name}` : 'Opens the latest release page on GitHub';
    $('#dlwStarted').hidden = true;
    showStep(0);
    wiz.showModal();
  }
  function openWizard(a) {
    if (a.dataset.dragons) return openDragonsWizard(a);
    const href = a.getAttribute('href');
    const plat = platformOf(href), P = PLATFORMS[plat], portable = /Portable/i.test(href);
    cur = { href };
    $('#dlwKicker').textContent = 'Download · ' + (plat === 'win' ? (portable ? 'portable .exe' : 'installer') : plat === 'mac' ? '.dmg' : '.apk');
    $('#dlwTitle').textContent = P.title;
    const card = [...document.querySelectorAll('#requirements .req')].find((c) => c.querySelector('h3').textContent.trim() === P.req);
    const req = $('#dlwReq'); req.innerHTML = '';
    if (card) { const c = card.cloneNode(true); c.classList.remove('reveal'); req.appendChild(c); }
    const g = $('#dlwGuide'); g.innerHTML = P.guide(portable); g.style.setProperty('--cols', P.cols);
    const get = $('#dlwGet');
    get.href = '/dl/' + href.split('/').pop();   // logged by the website (IP + place), then sent on to GitHub
    get.textContent = 'Download for ' + P.title;
    const name = href.split('/').pop();
    const asset = latestRel && (latestRel.assets || []).find((x) => x.name === name);
    $('#dlwFile').textContent = name + (asset ? ` · ${Math.round(asset.size / 1048576)} MB` : '') + (latestRel ? ` · ${latestRel.tag_name}` : '');
    $('#dlwStarted').hidden = true;
    showStep(0);
    wiz.showModal();
  }
  if (wiz && wiz.showModal) {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href*="/releases/latest/download/"], a[data-dragons]');
      if (!a || a.id === 'dlwGet' || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      openWizard(a);
    });
    $('#dlwNext').addEventListener('click', () => showStep(Math.min(2, step + 1)));
    $('#dlwBack').addEventListener('click', () => showStep(Math.max(0, step - 1)));
    $('#dlwGet').addEventListener('click', () => { $('#dlwStarted').hidden = false; });
    wiz.addEventListener('click', (e) => {
      if (e.target === wiz) { wiz.close(); return; }
      const c = e.target.closest('.cmd-copy');
      if (!c) return;
      const text = $('#' + c.dataset.copy).textContent;
      const done = () => { c.textContent = 'Copied'; setTimeout(() => { c.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {});
    });
  }

  // ---------- latest release label (GitHub; the buttons work without it) ----------
  fetch('https://api.github.com/repos/vickeyshrestha/BloodyRoarSudeshans/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel || !rel.tag_name) return;
      latestRel = rel;
      const el = $('#releaseInfo');
      const d = rel.published_at ? new Date(rel.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
      el.textContent = `Latest version ${rel.tag_name}${d ? ' · released ' + d : ''}`;
      el.hidden = false;
    })
    .catch(() => {});

  // ---------- Injured Dragons beta: newest release files (the buttons fall back to the release page) ----------
  fetch('https://api.github.com/repos/vickeyshrestha/Multiple-Dragon/releases?per_page=5', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((rels) => {
      if (!Array.isArray(rels)) return;
      dragonsRels = rels.filter((r) => !r.draft && !r.prerelease);
      const shown = dragonsPick('win');
      if (!shown) return;
      const rel = shown.rel;
      document.querySelectorAll('a[data-dragons]').forEach((a) => {
        const asset = dragonsAsset(a.dataset.dragons);
        if (asset) a.href = asset.browser_download_url;
      });
      const el = $('#dragonsRelease');
      const d = rel.published_at ? new Date(rel.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
      el.textContent = `Beta ${rel.tag_name}${d ? ' · released ' + d : ''}`;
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
