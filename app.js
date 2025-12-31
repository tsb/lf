let state = {
  positions: [null, null, null, null, null, null],
  characterMirrors: {},
  characterCTs: {},
  characterExecuted: {},
  actionQueue: [],
  timeline: [],
  draggedCharId: null,
  previousActionTracker: {},
  // ★★★ ワンタイム鏡の使用フラグを追加 ★★★
  mirrorOneTimeUsed: {}
};

function initializeApp() {
    initializeCTs();
    initializeCharacterMirrors();
    renderCharacterList();
    renderPositions();
    renderCharacterSelect();
    renderTimelineHeader();
}

function initializeCharacterMirrors() {
    characters.forEach(char => {
        const mirrorCount = char.maxMirrors;
        state.characterMirrors[char.id] = Array(mirrorCount).fill(null);
    });
}

function getCharacterName(charId) {
    return characters.find(c => c.id === charId)?.name || 'Unknown';
}

function getSkillTextColor(skill) {
    if (skill === 'ABC') return '#c01530';
    if (skill === 'AB' || skill === 'AB/ABC') return '#2180aa';
    return '#8b7355';
}

function renderCharacterList() {
    const list = document.getElementById('characterList');
    list.innerHTML = characters.map(char => {
        // ★★★ バグ修正1: 配置済みキャラをグレーアウト ★★★
        const isPlaced = state.positions.includes(char.id);
        const style = isPlaced ? 'opacity: 0.5; pointer-events: none;' : '';
        
        return `
            <button class="charButton" 
                    style="${style}"
                    draggable="${!isPlaced}"
                    data-char-id="${char.id}"
                    ondragstart="startDrag(event)"
                    ondragend="endDrag(event)">
                ${char.name}
            </button>
        `;
    }).join('');
}

// ★★★ ドラッグアンドドロップ機能 ★★★
function startDrag(event) {
    const charId = parseInt(event.target.dataset.charId);
    
    // 既に配置されているキャラはドラッグできない
    if (state.positions.includes(charId)) {
        event.preventDefault();
        return;
    }
    
    state.draggedCharId = charId;
    event.dataTransfer.effectAllowed = 'copy';
}

function endDrag(event) {
    state.draggedCharId = null;
}

function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
}

function handleDrop(event) {
    event.preventDefault();
    
    const position = event.target.closest('.positionSlot');
    if (!position) return;
    
    const posIndex = parseInt(position.dataset.position);
    
    if (state.draggedCharId !== null) {
        // ★★★ バグ修正1: 同じキャラが既に配置されているか確認 ★★★
        if (state.positions.includes(state.draggedCharId)) {
            alert('このキャラは既に配置されています');
            return;
        }
        
        state.positions[posIndex] = state.draggedCharId;
        renderCharacterList(); // ★★★ ドラッグ後もグレーアウト状態を更新 ★★★
        renderPositions();
        renderCharacterSelect();
        renderTimelineHeader();
        updateSimulation();
    }
}

function renderPositions() {
    const front = document.getElementById('frontPositions');
    const back = document.getElementById('backPositions');
    
    front.innerHTML = Array(3).fill(0).map((_, i) => {
        const charId = state.positions[i];
        return `
            <div class="positionSlot" 
                 data-position="${i}" 
                 ondragover="handleDragOver(event)"
                 ondrop="handleDrop(event)"
                 onclick="clearPosition(${i})"
                 style="cursor: ${charId ? 'pointer' : 'default'};">
                <div>${charId ? getCharacterName(charId) : '前衛 ' + (i + 1)}</div>
                ${charId ? '<small style="font-size: 0.8em; color: #aaa;">クリックで削除</small>' : ''}
            </div>
        `;
    }).join('');
    
    back.innerHTML = Array(3).fill(0).map((_, i) => {
        const charId = state.positions[i + 3];
        return `
            <div class="positionSlot" 
                 data-position="${i + 3}" 
                 ondragover="handleDragOver(event)"
                 ondrop="handleDrop(event)"
                 onclick="clearPosition(${i + 3})"
                 style="cursor: ${charId ? 'pointer' : 'default'};">
                <div>${charId ? getCharacterName(charId) : '後衛 ' + (i + 1)}</div>
                ${charId ? '<small style="font-size: 0.8em; color: #aaa;">クリックで削除</small>' : ''}
            </div>
        `;
    }).join('');
    
    // ★★★ バグ修正2: 配置変更時も鏡情報を保持してUIを更新 ★★★
    renderMirrorPanel();
}

function renderMirrorPanel() {
    const container = document.getElementById('mirrorConfig');
    
    const configuredChars = state.positions.filter(p => p !== null);
    
    if (configuredChars.length === 0) {
        container.innerHTML = '<p style="color: #888;">キャラを配置してください</p>';
        return;
    }
    
    container.innerHTML = state.positions
        .filter(charId => charId !== null)
        .map(charId => {
            const char = characters.find(c => c.id === charId);
            const maxMirrors = char.maxMirrors;
            const currentMirrors = state.characterMirrors[charId] || [];
            
            return `
                <div class="mirror-config-item">
                    <h4>${char.name}</h4>
                    <div class="mirror-slots">
                        ${Array(maxMirrors).fill(0).map((_, idx) => `
                            <div class="mirror-slot">
                                <label>鏡 ${idx + 1}</label>
                                <select onchange="setCharacterMirror(${charId}, ${idx}, this.value)">
                                    <option value="">無し</option>
                                    ${mirrors.map(m => `
                                        <option value="${m.id}" ${currentMirrors[idx] == m.id ? 'selected' : ''}>
                                            ${m.name}
                                        </option>
                                    `).join('')}
                                </select>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }).join('');
}

function setCharacterMirror(charId, index, mirrorId) {
    if (!state.characterMirrors[charId]) {
        state.characterMirrors[charId] = [];
    }
    state.characterMirrors[charId][index] = mirrorId ? parseInt(mirrorId) : null;
    updateSimulation();
}

function clearPosition(pos) {
    const charId = state.positions[pos];
    state.positions[pos] = null;
    state.actionQueue = state.actionQueue.filter(action => action.charId !== charId);
    renderActionQueue();  // UI更新
    renderCharacterList(); // ★★★ 配置削除時にも再描画してグレーアウト状態を更新 ★★★
    renderPositions();
    renderCharacterSelect();
    renderTimelineHeader();
    updateSimulation();
}

function renderCharacterSelect() {
    const charSelect = document.getElementById('actionCharSelect');
    const configuredChars = state.positions.filter(p => p !== null);
    
    charSelect.innerHTML = '<option value="">キャラを選択...</option>' + 
        configuredChars.map(charId => {
            const char = characters.find(c => c.id === charId);
            return `<option value="${charId}">${char.name}</option>`;
        }).join('');
}

function renderTimelineHeader() {
    const header = document.getElementById('timelineHeader');
    if (!header) return;
    
    const configuredChars = state.positions.filter(p => p !== null);
    
    if (configuredChars.length === 0) {
        header.innerHTML = '連撃がありません';
        return;
    }
    
    const charNames = state.positions
        .map((charId, idx) => charId ? `位置${idx + 1}: ${getCharacterName(charId)}` : null)
        .filter(name => name !== null)
        .join(' | ');
    
    header.innerHTML = charNames;
}

function addActionToQueue() {
    const charSelect = document.getElementById('actionCharSelect');
    const skillValue = document.querySelector('input[name="skillSelect"]:checked')?.value;
    
    if (!charSelect?.value || !skillValue) {
        alert('キャラとスキルを選択してください');
        return;
    }
    
    state.actionQueue.push({ 
        charId: parseInt(charSelect.value), 
        skill: skillValue 
    });
    
    renderActionQueue();
    updateSimulation();
    charSelect.value = '';
    // ★★★ ラジオボタンのデフォルトをAB/ABCに戻す ★★★
    document.getElementById('skill-ab-or-abc').checked = true;
}

function removeActionFromQueue(idx) {
    state.actionQueue.splice(idx, 1);
    renderActionQueue();
    updateSimulation();
}

// ★★★ バグ修正2: 上下入れ替え関数 ★★★
function moveActionUp(idx) {
    if (idx > 0) {
        [state.actionQueue[idx], state.actionQueue[idx - 1]] = [state.actionQueue[idx - 1], state.actionQueue[idx]];
        renderActionQueue();
        updateSimulation();
    }
}

function moveActionDown(idx) {
    if (idx < state.actionQueue.length - 1) {
        [state.actionQueue[idx], state.actionQueue[idx + 1]] = [state.actionQueue[idx + 1], state.actionQueue[idx]];
        renderActionQueue();
        updateSimulation();
    }
}

function renderActionQueue() {
    const queueDiv = document.getElementById('actionQueue');
    
    if (state.actionQueue.length === 0) {
        queueDiv.innerHTML = '<p style="text-align: center; color: #888; padding: 20px; font-size: 0.9em;">連撃を追加してください</p>';
        return;
    }
    
    const skillLabelMap = { 'A': '初段', 'AB': '弐段', 'ABC': '参段', 'AB/ABC': '弐段or参段' };
    
    queueDiv.innerHTML = state.actionQueue.map((action, idx) => {
        const char = characters.find(c => c.id === action.charId);
        const skillName = skillLabelMap[action.skill] || action.skill;
        const textColor = getSkillTextColor(action.skill);
        
        // ★★★ バグ修正2: 上下入れ替えボタン追加 ★★★
        const canMoveUp = idx > 0;
        const canMoveDown = idx < state.actionQueue.length - 1;
        
        return `
            <div class="queue-item" style="border-left-color: ${textColor};">
                <div class="queue-item-text">${idx + 1}. ${char.name} → ${skillName}</div>
                <div style="display: flex; gap: 4px;">
                    <button class="queue-item-btn" style="background: #667eea; ${canMoveUp ? '' : 'opacity: 0.5; cursor: not-allowed;'}" 
                            onclick="moveActionUp(${idx})" 
                            ${canMoveUp ? '' : 'disabled'}>↑</button>
                    <button class="queue-item-btn" style="background: #667eea; ${canMoveDown ? '' : 'opacity: 0.5; cursor: not-allowed;'}" 
                            onclick="moveActionDown(${idx})" 
                            ${canMoveDown ? '' : 'disabled'}>↓</button>
                    <button class="queue-item-btn" style="background: #f44336;" onclick="removeActionFromQueue(${idx})">削除</button>
                </div>
            </div>
        `;
    }).join('');
}

function updateSkillSelect() {
    const skillSelect = document.getElementById('actionSkillSelect');
    skillSelect.innerHTML = `
        <option value="">スキルを選択...</option>
        <option value="A">初段のみ</option>
        <option value="AB">弐段</option>
        <option value="ABC">参段</option>
        <option value="AB/ABC">弐段or参段</option>
    `;
}

// ====================================
// ★★★ 協撃ログ機能（追加） ★★★
// ====================================

function clearCooperativeLogButton() {
    cooperativeLog = [];
    displayCooperativeLog();
}

// シミュレーション開始時にログをクリア
const originalRunSimulation = window.runSimulation || function() {};
window.runSimulation = function() {
    cooperativeLog = [];
    displayCooperativeLog();
    originalRunSimulation.apply(this, arguments);
};

// リセット時にログもクリア
const originalResetSimulation = window.resetSimulation || function() {};
window.resetSimulation = function() {
    cooperativeLog = [];
    displayCooperativeLog();
    originalResetSimulation.apply(this, arguments);
};
