// ★★★ simulation-timeline.js - Periodic タイムライン対応版 ★★★

function recordTimelineSnapshot(time, action, compressionDuration = 0) {
  const snapshot = {};
  state.positions.forEach((charId, posIndex) => {
    if (charId !== null) {
      snapshot[posIndex] = {
        posIndex: posIndex,
        charId: charId,
        name: getCharacterName(charId),
        cts: {
          A: state.characterCTs[charId].A,
          B: state.characterCTs[charId].B,
          C: state.characterCTs[charId].C
        }
      };
    }
  });

  const isSanDan = action.includes('参段') && action.includes('ユカウラ');
  const isPeriodicEffect = action.includes('[周期効果]');
  const isShujinEffect = action.includes('[出陣]');

 state.timeline.push({
    time,
    action,
    snapshot,
    isSanDan,
    isPeriodicEffect,
    isShujinEffect,
    compressionDuration
  });
}

function extractSkillLevel(actionText) {
  if (actionText.includes('三段')) return 3;
  if (actionText.includes('二段')) return 2;
  return 1;
}

function getSkillLevelColor(skillLevel) {
  return { 1: '#8b7355', 2: '#2180aa', 3: '#c01530' }[skillLevel] || '#666666';
}

// ★★★ キャラ名と連撃種類の色分け関数（1-40対応、明るめ） ★★★
function getCharacterColor(charId) {
  const charColors = {
    1: '#ff6b9d',   // アクタ（ピンク）
    2: '#00d4ff',   // アリエ（シアン）
    3: '#ffd700',   // ハク（ゴールド）
    4: '#7fffd4',   // ハク［旗長代理］（アクアマリン）
    5: '#ff69b4',   // ミコト（ホットピンク）
    6: '#ffb347',   // ライコウ（オレンジ）
    7: '#00ffcc',   // アサト（ターコイズ）
    8: '#ffa500',   // ネオンセノン（オレンジ）
    9: '#ff69b4',   // シュクレ（ピンク）
    10: '#87ceeb',  // アルテオルト（スカイブルー）
    11: '#ba55d3',  // ホオズキ（ミディアムオーキッド）
    12: '#00ffcc',  // ユカウラ（ターコイズ）
    
    // 13-40番（明るめの色）
    13: '#ff7f7f',  // 赤系
    14: '#ff9966',  // オレンジ系
    15: '#ffcc66',  // 黄系
    16: '#ccff66',  // 黄緑系
    17: '#66ff99',  // 緑系
    18: '#66ffcc',  // 青緑系
    19: '#66ffff',  // シアン系
    20: '#66ccff',  // 水色系
    
    21: '#6699ff',  // 青系
    22: '#9966ff',  // 紫系
    23: '#ff66ff',  // マゼンタ系
    24: '#ff66cc',  // ピンク系
    25: '#ffaa99',  // 淡いサーモン系
    26: '#ffdd99',  // 淡い黄系
    27: '#99ff99',  // 淡い緑系
    28: '#99ffdd',  // 淡い青緑系
    
    29: '#99ddff',  // 淡い水色系
    30: '#cc99ff',  // 淡い紫系
    31: '#ff99dd',  // 淡いピンク系
    32: '#ffbb88',  // 淡いオレンジ系
    33: '#88ffbb',  // ライムグリーン系
    34: '#88ffff',  // アクアシアン系
    35: '#88ddff',  // ドジャーブルー系
    36: '#bb88ff',  // 淡い紫系
    
    37: '#ff88dd',  // 淡いマゼンタ系
    38: '#ffcc88',  // 淡いゴールド系
    39: '#88ff88',  // スプリンググリーン系
    40: '#88ccff'   // 淡いスチールブルー系
  };
  return charColors[charId] || '#ffffff';
}

function getActionColor(actionText) {
  if (actionText.includes('初段')) return '#8b7355';
  if (actionText.includes('弐段')) return '#2180aa';
  if (actionText.includes('参段')) return '#c01530';
  return '#e0e0e0';
}

function updateTimelineView() {
  const container = document.getElementById('timeline');
  if (!container) return;

  container.innerHTML = state.timeline.map((entry, idx) => {
    // ★★★ 協撃ログの表示 ★★★
    if (entry.type === 'cooperative') {
      return `
        <div class="timeline-entry cooperative-log">
          <div class="timeline-cooperative-content">
            <div class="timeline-cooperative-text">${entry.action}</div>
          </div>
        </div>
      `;
    }

    // ★★★ Periodic効果ログの表示 ★★★
    if (entry.isPeriodicEffect || entry.isShujinEffect) {
      return `
        <div class="timeline-entry periodic-log" style="border-left: 5px solid #ffa500; background: rgba(255, 165, 0, 0.1);">
          <div class="timeline-header-row">
            <div class="timeline-idx">#${idx}</div>
            <div class="timeline-time">T=${entry.time.toFixed(2)}s</div>
            <div style="color: #ffa500; font-weight: 700; font-size: 12px;">⚡周期効果</div>
            <div class="timeline-action-text" style="color: #ffa500; font-weight: 600;">${entry.action}</div>
          </div>
          
          <div class="timeline-ct-row">
            ${Object.values(entry.snapshot).map(char => `
              <div class="ct-cell">
                <span class="ct-cell-name" style="color: ${getCharacterColor(char.charId)};">
                  位置${char.posIndex + 1}: ${char.name}
                </span>
                <span class="ct-values">
                  A:${char.cts.A.toFixed(1)} B:${char.cts.B.toFixed(1)} C:${char.cts.C.toFixed(1)}
                </span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // ★★★ 通常のスキル実行ログ ★★★
    const skillLevel = extractSkillLevel(entry.action);
    const skillLevelColor = getSkillLevelColor(skillLevel);
    
    // キャラ名を抽出して色付け
    const charNameMatch = entry.action.match(/^([^→]+)(?:→|は)/);
    const charName = charNameMatch ? charNameMatch[1].trim() : '';
    const charId = state.positions.find((id, idx) => 
      id !== null && getCharacterName(id) === charName
    ) || null;
    const charColor = charId ? getCharacterColor(charId) : '#e0e0e0';

    // キャラ名に色を適用
    const styledAction = entry.action.replace(
      charName,
      `<span style="color: ${charColor}">★${charName}</span>`
    );

    const timeDisplay = entry.compressionDuration > 0 
      ? `${entry.time.toFixed(2)}s +${entry.compressionDuration}`
      : `${entry.time.toFixed(2)}s`;

    return `
      <div class="timeline-entry">
        <div class="timeline-header-row">
          <div class="timeline-idx">#${idx} T=${timeDisplay}</div>
          <div class="timeline-action-text">${styledAction}</div>
        </div>
        
        <div class="timeline-ct-row">
          ${Object.values(entry.snapshot).map(char => `
            <div class="ct-cell">
              <span class="ct-cell-name" style="color: ${getCharacterColor(char.charId)};">
                位置${char.posIndex + 1}: ${char.name}
              </span>
              <span class="ct-values">
                A:${char.cts.A.toFixed(1)} B:${char.cts.B.toFixed(1)} C:${char.cts.C.toFixed(1)}
              </span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}
