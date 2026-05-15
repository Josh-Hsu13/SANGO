/**
 * 三國人物配對 — 主邏輯（八維度版）
 *
 * 流程：
 *   1) 使用者依序答 32 題，每題選項把分數累加到對應的維度。
 *   2) 全部答完後，使用者得到一個 8 維向量。
 *   3) 計算使用者向量與每個人物向量的歐幾里得距離。
 *   4) 取最接近的 3 名，把「相似度」歸一化成 100% 的成份比例。
 */

// ─── 維度設定 ───────────────────────
const DIMS = ["D1","D2","D3","D4","D5","D6","D7","D8"];

const dimLabels = {
  D1: { pos: "理性", neg: "感性" },
  D2: { pos: "進取", neg: "守成" },
  D3: { pos: "團隊", neg: "個人" },
  D4: { pos: "冷靜", neg: "熱血" },
  D5: { pos: "忠誠", neg: "自立" },
  D6: { pos: "謹慎", neg: "冒險" },
  D7: { pos: "文雅", neg: "武勇" },
  D8: { pos: "高調", neg: "低調" },
};

// ─── 狀態 ───────────────────────────
let currentQ = 0;
let userScores = {};
DIMS.forEach(d => userScores[d] = 0);

// ─── 畫面切換 ───────────────────────
function showScreen(id) {
  ["screen-start", "screen-quiz", "screen-result"].forEach(s => {
    document.getElementById(s).classList.toggle("hidden", s !== id);
  });
}

// ─── 開始 / 重玩 ────────────────────
function startQuiz() {
  currentQ = 0;
  DIMS.forEach(d => userScores[d] = 0);
  showScreen("screen-quiz");
  renderQuestion();
}

function restartQuiz() {
  showScreen("screen-start");
}

// ─── 渲染題目 ───────────────────────
function renderQuestion() {
  const q = questions[currentQ];
  document.getElementById("questionNum").textContent =
    `第 ${currentQ + 1} 題 / 共 ${questions.length} 題`;
  document.getElementById("questionText").textContent = q.text;

  const pct = ((currentQ) / questions.length) * 100;
  document.getElementById("progressFill").style.width = pct + "%";

  const opts = document.getElementById("optionsContainer");
  opts.innerHTML = "";
  q.options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = opt.text;
    btn.onclick = () => selectOption(opt);
    opts.appendChild(btn);
  });
}

function selectOption(opt) {
  for (const dim in opt.scores) {
    userScores[dim] = (userScores[dim] || 0) + opt.scores[dim];
  }
  currentQ++;
  if (currentQ < questions.length) {
    renderQuestion();
  } else {
    document.getElementById("progressFill").style.width = "100%";
    setTimeout(showResult, 250);
  }
}

// ─── 距離 & 排名 ────────────────────
function distance(a, b) {
  let sum = 0;
  for (const dim of DIMS) {
    const d = (a[dim] || 0) - (b[dim] || 0);
    sum += d * d;
  }
  return Math.sqrt(sum);
}

function findTopMatches(n = 3) {
  const ranked = characters.map(c => ({
    ...c,
    dist: distance(userScores, c.scores)
  })).sort((a, b) => a.dist - b.dist);

  const top = ranked.slice(0, n);

  // 把距離反向變成「相似度權重」，距離越小權重越大
  // 用 1/(1+dist) 是常見作法
  const weights = top.map(c => 1 / (1 + c.dist));
  const sumW = weights.reduce((s, w) => s + w, 0);

  return top.map((c, i) => ({
    ...c,
    percent: Math.round((weights[i] / sumW) * 100)
  }));
}

// ─── 修正百分比湊到 100 ──────────────
function normalizeToHundred(items) {
  const total = items.reduce((s, x) => s + x.percent, 0);
  if (total === 100) return items;
  // 把差額補/扣在第一名
  items[0].percent += (100 - total);
  return items;
}

// ─── 顯示結果 ───────────────────────
function showResult() {
  const top3 = normalizeToHundred(findTopMatches(3));

  const container = document.getElementById("topCardsContainer");
  container.innerHTML = "";

  top3.forEach((c, i) => {
    const card = document.createElement("div");
    card.className = `top-card rank-${i + 1}`;
    card.innerHTML = `
      <div class="card-percent">${c.percent}<span class="percent-sign">%</span></div>
      <div class="card-rank">第 ${i + 1} 名</div>
      <div class="card-name">${c.name}</div>
      <div class="card-title">${c.title || ""}</div>
      <span class="card-faction faction-${c.faction}">${c.faction}</span>
      <div class="card-desc">${c.desc}</div>
    `;
    container.appendChild(card);
  });

  // 八維雷達條（顯示使用者人格輪廓）
  renderDimensions(userScores);

  showScreen("screen-result");
}

// ─── 八維比較條 ────────────────────
function renderDimensions(userS) {
  const container = document.getElementById("dimensionsContainer");
  container.innerHTML = "";

  // 4題 × ±3 = ±12 是單一面向的最大值
  const maxVal = 12;

  for (const dim of DIMS) {
    const userVal = userS[dim] || 0;
    const userPct = Math.max(0, Math.min(100, 50 + (userVal / maxVal) * 50));

    const row = document.createElement("div");
    row.className = "dim-row";
    row.innerHTML = `
      <div class="dim-label-left">${dimLabels[dim].neg}</div>
      <div class="dim-bar">
        <div class="dim-center"></div>
        <div class="dim-fill" style="left:${Math.min(50, userPct)}%; width:${Math.abs(userPct - 50)}%"></div>
      </div>
      <div class="dim-label-right">${dimLabels[dim].pos}</div>
    `;
    container.appendChild(row);
  }
}

// ─── 啟動 ─────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  console.log(`三國配對：載入 ${characters.length} 位人物、${questions.length} 道問題、${DIMS.length} 個面向`);
  showScreen("screen-start");
});
