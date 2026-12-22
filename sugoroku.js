/* 人生すごろく。マスの話を直すときは、下の STORY を書き換える。
   JavaScript が動かない環境では、マスは会社ページの年表へのリンクとして働く。 */
(() => {
  const A = 'assets/', C = A + 'illust/card-';
  const STORY = [
    { t: '社内SEになる', d: 'スタート', img: C + '1.svg', p: '大手食品会社に、新卒で入社。25歳のとき、休日を3日つぶして15年後の理想を考え、「海外を飛び回るシステムエンジニアになる」と決めました。' },
    { t: '英語を猛勉強', d: '会社員時代', img: C + '2.svg', p: '初めて受けたTOEICは、200点もいきませんでした。3年ほどかけて660点に。社内で「英語ができる人」と思ってもらえるようになります。' },
    { t: '海外担当になる', d: '入社8年目', img: C + '3.svg', p: 'マレーシアやアメリカに何度も出張して、現地の担当者とシステムをつくる日々。「仕事って楽しい」と、身をもって知りました。' },
    { t: '担当を外れる', d: '入社9年目の終わり', img: C + '4.svg', p: '手に負えない量の仕事を引き受けてしまい、力不足で担当を外れました。同僚と笑顔で話すことも、できなくなります。', fx: 'rest', badge: '1回休み' },
    { t: '会社を辞める', d: '2016年', img: C + '5.svg', p: '10年勤めた会社を退職。そこで気づきます。会社に頼らずに稼げる「強み」が、自分には何もない。ここから10年の迷子が始まりました。' },
    { t: '各地を訪ねる', d: '退職後の旅', img: A + 'rice.webp', alt: '稲刈りのあと、稲を干した木組みの前で撮った集合写真', p: '地域で活躍する人に会いに行く旅へ。稲刈り、カフェの開店、地域の清掃。話を聞き、手伝い、ときには一緒に暮らしました。' },
    { t: '宿をつくる', d: '岐阜県高山市', img: A + 'guesthouse.webp', alt: '解体中の建物の中で、道具を掲げる仲間たち', p: '古いビルを壊して、ゲストハウスづくりを手伝いました。帰りの高速バスで気づきます。熱意だけでは、仕事にならない。' },
    { t: '中古カメラを売る', d: '2018年1月', img: C + '8.svg', p: '貯金が尽きかけて、中古カメラの販売で開業。利益は出ました。でも、お金を稼ぐためだけの仕事は、心がついていきませんでした。' },
    { t: 'ASOBIZをつくる', d: '2018年10月', img: C + '9.svg', p: '遊ぶように夢中で働いて、ビジネスとしても成り立たせたい。どう実現するかは決まっていないまま、「遊び × ビジネス」の名前で会社をつくりました。' },
    { t: '2拠点生活', d: '2020年6月', img: C + '10.svg', p: '東京と長野県佐久市を行き来する暮らし。野菜づくり、荒れ地を田んぼに戻す活動、イベントの開催、インタビュー動画と、次々に手を出しました。' },
    { t: '迷惑をかける', d: '2拠点生活のころ', img: C + '11.svg', p: '熱意だけで突っ走り、地域の方のペースを乱してしまいました。得意なことを磨き続けないと、誰の役にも立てない。いちばん大きな学びです。', fx: 'back', badge: '3マス戻る' },
    { t: '自分と向き合う', d: '2024年4月', img: C + '12.svg', p: '八木仁平さんの自己理解プログラムを修了。100日かけて見つけた才能は、「新しいことを学び、すぐ試す」ことでした。' },
    { t: 'Udemy講座', d: '2026年', img: A + 'udemy.webp', alt: 'Obsidianの講座を案内する、代表のイラスト', p: '才能に、10年のITの経験を掛け合わせました。Obsidianの講座は、公開から5日でベストセラーに。' },
    { t: 'モンゴルへ', d: '2026年7月', img: A + 'mongolia.webp', alt: '夕焼けの大地の崖に立ち、両手を広げる人', p: 'マイルの有効期限が迫っていたのをきっかけに、「よくわからないから」という理由でモンゴルへ。知らないことを試す実験は、いまも続いています。' },
  ];
  const GOAL = STORY.length;
  const FACE = [[0, 0], [90, 0], [0, -90], [0, 90], [-90, 0], [0, 180]]; // 出た目を正面に向ける角度（rotateX, rotateY）

  const game = document.querySelector('.game');
  const cells = [...game.querySelectorAll('.cell')];
  const piece = game.querySelector('.piece');
  const cube = game.querySelector('.cube');
  const rollBtn = game.querySelector('.roll');
  const say = game.querySelector('.say');
  const card = document.querySelector('.card');
  const $ = s => card.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));

  let pos = 0, count = 0, spin = 0, busy = false, wentBack = false;

  const spot = i => (i < GOAL ? cells[i] : game.querySelector('.fork'));
  function place(i) {
    for (const k of ['--x', '--y', '--mx', '--my']) piece.style.setProperty(k, spot(i).style.getPropertyValue(k));
    cells.forEach((c, n) => {
      c.classList.toggle('done', n < i);
      if (n === i) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current');
    });
  }
  function follow() {
    const b = piece.getBoundingClientRect();
    if (b.top < 90 || b.bottom > innerHeight - (matchMedia('(min-width: 860px)').matches ? 16 : 170)) scrollBy({ top: b.top - innerHeight * .4, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  async function walk(to) {
    const step = Math.sign(to - pos);
    while (pos !== to) {
      pos += step;
      place(pos);
      piece.classList.remove('hop'); void piece.offsetWidth; piece.classList.add('hop');
      follow();
      await wait(330);
    }
  }
  function lock(on) { busy = on; rollBtn.disabled = on; }

  function open(i, playing) {
    const goal = i === GOAL, s = goal ? null : STORY[i];
    const again = !goal && s.fx === 'back' && wentBack;
    card.classList.toggle('goal', goal);
    $('img').src = goal ? C + 'goal.svg' : s.img;
    $('img').alt = goal ? '' : s.alt || '';
    $('.when').textContent = goal ? `サイコロ${count}回で到着` : s.d;
    $('h2').textContent = goal ? '上がり！' : s.t;
    $('.tale').textContent = goal ? '10年の回り道に、おつきあいありがとうございました。さて、あなたはどちらへ？' : s.p;
    const badge = goal ? '' : !s.badge ? '' : playing && again ? '2回目は、もう戻らない' : s.badge;
    $('.badge').textContent = badge; $('.badge').hidden = !badge;
    $('.doors').hidden = !goal;
    const go = $('.go');
    go.classList.toggle('quiet', goal);
    go.textContent = goal ? 'もう一度あそぶ' : !playing ? 'とじる' : s.fx === 'rest' ? 'ひと休みする' : s.fx === 'back' && !again ? '3マス戻る' : 'もう一度ふる';
    go.onclick = async () => {
      card.close();
      if (!playing) return;
      if (goal) return restart();
      if (s.fx === 'rest') {
        lock(true); say.textContent = '1回休み。お茶でも飲んで……'; piece.classList.add('nap');
        await wait(1700);
        piece.classList.remove('nap'); lock(false); say.textContent = '休み終わり。さあ、もう一度。'; rollBtn.focus({ preventScroll: true });
      } else if (s.fx === 'back' && !again) {
        wentBack = true; lock(true); say.textContent = '3マス戻ります。'; await walk(pos - 3); lock(false);
        say.textContent = `「${STORY[pos].t}」まで戻りました。`; rollBtn.focus({ preventScroll: true });
      } else roll();
    };
    card.showModal();
    go.focus({ preventScroll: true });
  }

  async function roll() {
    if (busy) return;
    lock(true);
    const n = 1 + Math.floor(Math.random() * 6);
    count++; spin += 720;
    say.textContent = 'ころころ……';
    follow();
    cube.style.transform = `rotateX(${FACE[n - 1][0] + spin}deg) rotateY(${FACE[n - 1][1] + spin}deg)`;
    await wait(1000);
    say.textContent = `${n} が出ました。`;
    await wait(350);
    await walk(Math.min(GOAL, pos + n));
    await wait(250);
    lock(false);
    if (pos === GOAL) say.textContent = '上がりです。';
    open(pos, true);
  }
  function restart() {
    pos = 0; count = 0; wentBack = false; place(0); follow();
    say.textContent = 'スタートに戻りました。'; rollBtn.focus({ preventScroll: true });
  }

  cells.forEach((c, i) => {
    c.setAttribute('role', 'button');
    c.addEventListener('click', e => { e.preventDefault(); if (!busy) open(i, false); });
    c.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); c.click(); } });
  });
  rollBtn.addEventListener('click', roll);
  $('.close').addEventListener('click', () => card.close());
  card.addEventListener('click', e => { if (e.target === card) card.close(); });
  game.classList.add('ready');
  place(0);
})();
