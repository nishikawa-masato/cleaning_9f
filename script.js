// データ定義
const members = ['ヒロ', 'ノビ', 'ポニョ', '大平', 'かいと', 'にっしー'];
const tasks = ['床', 'ゴミ箱', '男子トイレ', '女子トイレ', 'ベランダ(9F) / テーブル拭き(7F)', '補充'];

// LocalStorageキー
const STORAGE_KEY = 'cleaningRouletteResult';

// DOM要素
const startBtn = document.getElementById('startBtn');
const roulette = document.getElementById('roulette');
const rouletteInner = document.getElementById('rouletteInner');
const results = document.getElementById('results');
const resultsGrid = document.getElementById('resultsGrid');

// 今日の日付を取得（YYYY-MM-DD形式）
function getTodayDate() {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

// LocalStorageから保存データを取得
function getSavedResult() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;
  
  try {
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

// LocalStorageに結果を保存
function saveResult(matching) {
  const data = {
    date: getTodayDate(),
    matching: matching
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// 今日すでに抽選済みかチェック
function hasAlreadyDrawnToday() {
  const saved = getSavedResult();
  if (!saved) return false;
  return saved.date === getTodayDate();
}

// 文字列からハッシュ値を生成（djb2アルゴリズム）
// 連続した日付でも大きく異なる値を生成
function hashString(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & hash; // 32bit整数に変換
  }
  return Math.abs(hash);
}

// Mulberry32: 質の高い32bit疑似乱数生成器
function mulberry32(seed) {
  return function() {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// シード値を使ったFisher-Yatesシャッフル
function seededShuffle(array, seed) {
  const shuffled = [...array];
  const random = mulberry32(seed);
  
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// マッチング実行（日付ベースのシード値で決定論的に生成）
function createMatching() {
  // 今日の日付をハッシュ化してシード値を生成
  // ハッシュ化により連続した日付でも大きく異なるシード値になる
  const dateStr = getTodayDate();
  const seed = hashString(dateStr + '_cleaning_roulette_2026');
  
  const shuffledTasks = seededShuffle(tasks, seed);
  return members.map((member, index) => ({
    member: member,
    task: shuffledTasks[index]
  }));
}

// 日付を表示用にフォーマット
function formatDateForDisplay(dateStr) {
  const date = new Date(dateStr);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  const weekday = weekdays[date.getDay()];
  return `（${month}/${day} ${weekday}）`;
}

// 結果表示
function displayResults(matching, isFromCache = false) {
  resultsGrid.innerHTML = '';
  
  // 日付を表示
  const dateDisplay = document.getElementById('dateDisplay');
  dateDisplay.textContent = formatDateForDisplay(getTodayDate());
  
  matching.forEach(({ member, task }) => {
    const card = document.createElement('div');
    card.className = 'result-card';
    card.innerHTML = `
      <span class="member-name">${member}</span>
      <span class="arrow">→</span>
      <span class="task-name">${task}</span>
    `;
    resultsGrid.appendChild(card);
  });

  results.classList.add('show');
  
  // キャッシュからの表示の場合、ボタンを無効化
  if (isFromCache) {
    startBtn.disabled = true;
    startBtn.textContent = '本日は抽選済み';
    rouletteInner.innerHTML = '<span>✓</span>';
  }
}

// ルーレットアニメーション中のテキスト更新
function animateRouletteText(duration, callback) {
  const allItems = [...members, ...tasks];
  const startTime = Date.now();
  const interval = 50;

  const animate = () => {
    const elapsed = Date.now() - startTime;
    
    if (elapsed < duration) {
      const randomItem = allItems[Math.floor(Math.random() * allItems.length)];
      rouletteInner.textContent = randomItem;
      setTimeout(animate, interval);
    } else {
      rouletteInner.innerHTML = '<span>✓</span>';
      callback();
    }
  };

  animate();
}

// ルーレット実行
function runRoulette() {
  // ボタンを無効化
  startBtn.disabled = true;
  startBtn.textContent = '抽選中...';
  
  // 結果を非表示
  results.classList.remove('show');
  
  // ルーレットアニメーション開始
  roulette.classList.add('spinning');
  
  // マッチングを先に計算
  const matching = createMatching();
  
  // アニメーション（2秒）
  animateRouletteText(2000, () => {
    // アニメーション終了
    roulette.classList.remove('spinning');
    
    // 結果を保存
    saveResult(matching);
    
    // 結果表示
    setTimeout(() => {
      displayResults(matching, true);
    }, 300);
  });
}

// 初期化処理
function init() {
  // 今日すでに抽選済みの場合
  if (hasAlreadyDrawnToday()) {
    const saved = getSavedResult();
    displayResults(saved.matching, true);
  } else {
    // まだ抽選していない場合
    startBtn.addEventListener('click', runRoulette);
  }
}

// ページ読み込み時に初期化
init();
