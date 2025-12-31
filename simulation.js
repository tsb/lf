// ★★★ simulation.js - 完全版（圧縮時に周期カウンターも減算）★★★

let skipMode = false;

function toggleSkipMode() {
  const toggle = document.getElementById('skipToggle');
  skipMode = !skipMode;
  toggle.classList.toggle('active');
  console.log(`[Skip Mode] ${skipMode ? 'ON' : 'OFF'}`);
  updateSimulation();
}

function updateSimulation() {
  const duration = parseInt(document.getElementById('simDuration').value);
  if (!duration) {
    alert('実行時間を選択してください');
    return;
  }

  state.timeline = [];
  state.characterExecuted = {};
  previousActionTracker = {};

  console.log('[DEBUG] initializeCTs() 実行前:');
  characters.forEach(char => {
    console.log(` ${char.name}: ctType=${char.ctType}`);
  });

  initializeCTs();

  console.log('[DEBUG] initializeCTs() 実行後:');
  characters.forEach(char => {
    const ct = state.characterCTs[char.id];
    console.log(` ${char.name}: A=${ct.A}, B=${ct.B}, C=${ct.C}`);
  });

  console.log('[DEBUG] Periodic 情報:');
  characters.forEach(char => {
    if (char.passive) {
      console.log(` ${char.name}: type=${char.passive.type}, interval=${char.passive.interval}, target=${char.passive.target}, reduction=${char.passive.reduction}`);
    } else {
      console.log(` ${char.name}: passive なし`);
    }
  });

  characters.forEach(char => {
    state.characterExecuted[char.id] = { A: false, B: false, C: false };
  });

  console.log('[DEBUG] recordTimelineSnapshot(0, "初期状態") 実行前');
  recordTimelineSnapshot(0, '初期状態');

  const firstSnapshot = state.timeline[0];
  if (firstSnapshot && firstSnapshot.snapshot) {
    console.log('[DEBUG] snapshot内容:');
    Object.entries(firstSnapshot.snapshot).forEach(([pos, data]) => {
      if (data) {
        console.log(` 位置${parseInt(pos) + 1} (${data.name}): A=${data.cts.A}, B=${data.cts.B}, C=${data.cts.C}`);
      }
    });
  }

  const statusDiv = document.getElementById('simStatus');
  statusDiv.innerHTML = 'シミュレーション実行中...';
  setTimeout(() => {
    executeSimulation(duration);
    updateTimelineView();
    statusDiv.innerHTML = `シミュレーション完了（${duration}秒）`;
  }, 100);
}

const MAX_TIMELINE_ENTRIES = 100;

function executeSimulation(duration) {
  lastExecutedCharId = null;
  console.log(`[SimStart] lastExecutedCharId をリセット`);

  let currentTime = 0;
  const timeStep = 0.01;
  let queueIndex = 0;

  // ★★★ Periodic カウンター（passive） ★★★
  const periodicCounters = {};
  state.positions.forEach(charId => {
    if (charId !== null) {
      const char = characters.find(c => c.id === charId);
      if (char && char.passive && 
          (char.passive.type === 'periodic' || char.passive.type === 'Periodic') && 
          char.passive.interval) {
        periodicCounters[charId] = char.passive.interval;
        console.log(`[PeriodicInit] ${char.name}: counter = ${char.passive.interval}`);
      }
    }
  });

  // ★★★ 鏡「出陣」カウンター（キャラクターごと） ★★★
  const mirrorCounters = {};
  state.positions.forEach(charId => {
    if (charId !== null) {
      const char = characters.find(c => c.id === charId);
      if (char) {
        mirrorCounters[charId] = {};
        
        const equippedMirrors = state.characterMirrors[charId] || [];
        equippedMirrors.forEach(mirrorId => {
          if (mirrorId === null) return;
          
          const mirror = mirrors.find(m => m.id === mirrorId);
          if (mirror && mirror.special && mirror.special.type === 'periodic') {
            mirrorCounters[charId].shujin = mirror.special.trigger_sec;
            console.log(`[MirrorInit] ${char.name}: 出陣 counter = ${mirror.special.trigger_sec}秒`);
          }
        });
      }
    }
  });

  // ★★★ ID27「咲いて」の一度だけフラグ（キャラクターごと） ★★★
  const sakiteUsed = {};
  state.positions.forEach(charId => {
    if (charId !== null) {
      const char = characters.find(c => c.id === charId);
      if (char) {
        sakiteUsed[charId] = false;

        const equippedMirrors = state.characterMirrors[charId] || [];
        equippedMirrors.forEach(mirrorId => {
          if (mirrorId === null) return;
          
          const mirror = mirrors.find(m => m.id === mirrorId);
          if (mirror && mirror.special && mirror.special.type === 'one-time') {
            console.log(`[SakiteInit] ${char.name}: 咲いて は準備完了（C実行時に一度だけ発動）`);
          }
        });
      }
    }
  });

  while (currentTime <= duration) {
    if (state.timeline.length >= MAX_TIMELINE_ENTRIES) {
      console.log(`[Limit] タイムラインが最大${MAX_TIMELINE_ENTRIES}連撃に達しました`);
      break;
    }

    if (state.actionQueue.length > 0) {
      const startQueueIndex = queueIndex;
      let skillExecuted = false;

      for (let checkedCount = 0; checkedCount < state.actionQueue.length; checkedCount++) {
        const action = state.actionQueue[queueIndex % state.actionQueue.length];
        const char = characters.find(c => c.id === action.charId);

        if (!char) {
          queueIndex++;
          continue;
        }

        let canExecute = false;
        const skillType = action.skill;

        if (skillType === 'A' && state.characterCTs[char.id].A <= 0) {
          canExecute = true;
        } else if (skillType === 'AB' && 
                   state.characterCTs[char.id].A <= 0 && 
                   state.characterCTs[char.id].B <= 0) {
          canExecute = true;
        } else if (skillType === 'ABC' && 
                   state.characterCTs[char.id].A <= 0 && 
                   state.characterCTs[char.id].B <= 0 && 
                   state.characterCTs[char.id].C <= 0) {
          canExecute = true;
        } else if (skillType === 'AB/ABC' && 
                   state.characterCTs[char.id].A <= 0 && 
                   state.characterCTs[char.id].B <= 0) {
          canExecute = true;
        }

        if (canExecute) {
          const actualSkills = determineActualSkills(char.id, skillType);
          const skillDisplay = getSkillDisplay(actualSkills);

          console.log(`[Execute] 位置${state.positions.indexOf(char.id) + 1} (${getCharacterName(char.id)}) が ${skillDisplay} を実行`);

          state.lastCompressionDuration = 0;
          executeSkillSequence(char.id, actualSkills);

          const compressionDuration = state.lastCompressionDuration || 0;
          recordTimelineSnapshot(currentTime, `${getCharacterName(char.id)} → ${skillDisplay}`, compressionDuration);

          // ★★★ ID27「咲いて」チェック: C実行時に一度だけ ★★★
          if (actualSkills.includes('C') && !sakiteUsed[char.id]) {
            const equippedMirrors = state.characterMirrors[char.id] || [];
            equippedMirrors.forEach(mirrorId => {
              if (mirrorId === null) return;
              
              const mirror = mirrors.find(m => m.id === mirrorId);
              if (mirror && mirror.special && mirror.special.type === 'one-time') {
                console.log(`[Sakite] ${getCharacterName(char.id)} の鏡「咲いて」が発動（T=${currentTime.toFixed(2)}s）`);
                applySakiteEffect(char.id, mirror.special);
                sakiteUsed[char.id] = true;
                recordTimelineSnapshot(currentTime, `🌸 [咲いて] ${getCharacterName(char.id)}の全CT 100%短縮`);
              }
            });
          }

          queueIndex++;
          skillExecuted = true;

          if (compressionDuration > 0) {
            console.log(`[TimeAdvance] 圧縮により${compressionDuration}秒経過`);
            
            // ★★★ 重要: 圧縮時間を各カウンターから減算 ★★★
            Object.keys(periodicCounters).forEach(charId => {
              periodicCounters[charId] -= compressionDuration;
              console.log(`[Compress] 周期カウンター(${getCharacterName(parseInt(charId))}): -${compressionDuration}秒 → ${periodicCounters[charId].toFixed(2)}秒`);
            });

            Object.keys(mirrorCounters).forEach(charId => {
              if (mirrorCounters[charId].shujin !== undefined) {
                mirrorCounters[charId].shujin -= compressionDuration;
                console.log(`[Compress] 出陣カウンター(${getCharacterName(parseInt(charId))}): -${compressionDuration}秒 → ${mirrorCounters[charId].shujin.toFixed(2)}秒`);
              }
            });

            currentTime += compressionDuration;

            // ★★★ 圧縮後: Periodic チェック（先） ★★★
            const periodicTriggered = checkAndApplyPeriodicEvents(currentTime, periodicCounters);
            if (periodicTriggered) {
              console.log(`[Periodic] 周期効果を適用`);
              recordTimelineSnapshot(currentTime, '[周期効果] 全員のCTがリセット');
            }

            // ★★★ 圧縮後: Mirror チェック（後） ★★★
            const mirrorResult = checkAndApplyMirrorEvents(currentTime, mirrorCounters);
            if (mirrorResult.triggered) {
              console.log(`[Mirror] 出陣効果を適用（${mirrorResult.charIds.length}キャラ）`);
              recordTimelineSnapshot(currentTime, `[出陣] ${mirrorResult.charIds.map(id => getCharacterName(id)).join(', ')}のCTを100%短縮`);
            }

          } else {
            state.positions.forEach(charId => {
              if (charId !== null) {
                state.characterCTs[charId].A = Math.max(0, state.characterCTs[charId].A - timeStep);
                state.characterCTs[charId].B = Math.max(0, state.characterCTs[charId].B - timeStep);
                state.characterCTs[charId].C = Math.max(0, state.characterCTs[charId].C - timeStep);

                if (periodicCounters[charId] !== undefined) {
                  periodicCounters[charId] -= timeStep;
                }

                if (mirrorCounters[charId] && mirrorCounters[charId].shujin !== undefined) {
                  mirrorCounters[charId].shujin -= timeStep;
                }
              }
            });
            currentTime += timeStep;

            // ★★★ 通常時: Periodic チェック（先） ★★★
            const periodicTriggered = checkAndApplyPeriodicEvents(currentTime, periodicCounters);
            if (periodicTriggered) {
              console.log(`[Periodic] 周期効果を適用`);
              recordTimelineSnapshot(currentTime, '[周期効果] 全員のCTがリセット');
            }

            // ★★★ 通常時: Mirror チェック（後） ★★★
            const mirrorResult = checkAndApplyMirrorEvents(currentTime, mirrorCounters);
            if (mirrorResult.triggered) {
              console.log(`[Mirror] 出陣効果を適用（${mirrorResult.charIds.length}キャラ）`);
              recordTimelineSnapshot(currentTime, `[出陣] ${mirrorResult.charIds.map(id => getCharacterName(id)).join(', ')}のCTを100%短縮`);
            }
          }

        } else if (skipMode) {
          queueIndex++;
          console.log(`[Skip] ${getCharacterName(char.id)}のスキル実行待機をスキップ → 次へ`);

        } else {
          console.log(`[Wait] ${getCharacterName(char.id)}のスキル実行を待機中 → 時間を進める`);
          
          state.positions.forEach(charId => {
            if (charId !== null) {
              state.characterCTs[charId].A = Math.max(0, state.characterCTs[charId].A - timeStep);
              state.characterCTs[charId].B = Math.max(0, state.characterCTs[charId].B - timeStep);
              state.characterCTs[charId].C = Math.max(0, state.characterCTs[charId].C - timeStep);

              if (periodicCounters[charId] !== undefined) {
                periodicCounters[charId] -= timeStep;
              }

              if (mirrorCounters[charId] && mirrorCounters[charId].shujin !== undefined) {
                mirrorCounters[charId].shujin -= timeStep;
              }
            }
          });
          currentTime += timeStep;

          // ★★★ 待機時: Periodic チェック（先） ★★★
          const periodicTriggered = checkAndApplyPeriodicEvents(currentTime, periodicCounters);
          if (periodicTriggered) {
            console.log(`[Periodic] 周期効果を適用`);
            recordTimelineSnapshot(currentTime, '[周期効果] 全員のCTがリセット');
          }

          // ★★★ 待機時: Mirror チェック（後） ★★★
          const mirrorResult = checkAndApplyMirrorEvents(currentTime, mirrorCounters);
          if (mirrorResult.triggered) {
            console.log(`[Mirror] 出陣効果を適用（${mirrorResult.charIds.length}キャラ）`);
            recordTimelineSnapshot(currentTime, `[出陣] ${mirrorResult.charIds.map(id => getCharacterName(id)).join(', ')}のCTを100%短縮`);
          }

          skillExecuted = true;
          break;
        }
      }

      if (!skillExecuted) {
        console.log(`[Warning] T=${currentTime.toFixed(2)}s: 全キャラ実行不可 + スキップモード一周完了 → 時間を進める`);
        state.positions.forEach(charId => {
          if (charId !== null) {
            state.characterCTs[charId].A = Math.max(0, state.characterCTs[charId].A - timeStep);
            state.characterCTs[charId].B = Math.max(0, state.characterCTs[charId].B - timeStep);
            state.characterCTs[charId].C = Math.max(0, state.characterCTs[charId].C - timeStep);

            if (periodicCounters[charId] !== undefined) {
              periodicCounters[charId] -= timeStep;
            }

            if (mirrorCounters[charId] && mirrorCounters[charId].shujin !== undefined) {
              mirrorCounters[charId].shujin -= timeStep;
            }
          }
        });
        currentTime += timeStep;

        // ★★★ 不実行時: Periodic チェック（先） ★★★
        const periodicTriggered = checkAndApplyPeriodicEvents(currentTime, periodicCounters);
        if (periodicTriggered) {
          console.log(`[Periodic] 周期効果を適用`);
          recordTimelineSnapshot(currentTime, '[周期効果] 全員のCTがリセット');
        }

        // ★★★ 不実行時: Mirror チェック（後） ★★★
        const mirrorResult = checkAndApplyMirrorEvents(currentTime, mirrorCounters);
        if (mirrorResult.triggered) {
          console.log(`[Mirror] 出陣効果を適用（${mirrorResult.charIds.length}キャラ）`);
          recordTimelineSnapshot(currentTime, `[出陣] ${mirrorResult.charIds.map(id => getCharacterName(id)).join(', ')}のCTを100%短縮`);
        }
      }

    } else {
      break;
    }
  }

  console.log(`[SimEnd] シミュレーション終了。最終時刻: ${currentTime.toFixed(2)}s`);
}

// ★★★ Periodic発火チェック（passive） ★★★
function checkAndApplyPeriodicEvents(currentTime, periodicCounters) {
  let triggered = false;

  Object.entries(periodicCounters).forEach(([charId, counter]) => {
    const char = characters.find(c => c.id === parseInt(charId));
    if (!char || !char.passive) return;

    const passive = char.passive;
    if (!passive.interval) return;

    if (counter <= 0) {
      console.log(`[Periodic] ${getCharacterName(parseInt(charId))} のpassive「周期${passive.interval}秒」が発動（T=${currentTime.toFixed(2)}s）`);
      applyPeriodicEffect(parseInt(charId), passive);
      periodicCounters[charId] = passive.interval;
      triggered = true;
    }
  });

  return triggered;
}

// ★★★ 出陣発火チェック（mirror） - 複数回発火対応 ★★★
function checkAndApplyMirrorEvents(currentTime, mirrorCounters) {
  let triggered = false;
  let triggeredCharIds = [];

  Object.entries(mirrorCounters).forEach(([charId, counters]) => {
    const char = characters.find(c => c.id === parseInt(charId));
    if (!char) return;

    if (counters.shujin !== undefined && counters.shujin <= 0) {
      // ★★★ 35秒間隔で複数回発火する可能性をチェック ★★★
      let fireCount = 0;
      while (counters.shujin <= 0) {
        console.log(`[Mirror-Shujin] ${getCharacterName(parseInt(charId))} の鏡「出陣」が発動（T=${currentTime.toFixed(2)}s、${fireCount + 1}回目）`);
        applyMirrorPeriodicEffect(parseInt(charId));
        triggeredCharIds.push(parseInt(charId));
        triggered = true;
        
        counters.shujin += 35;  // ★★★ 次の発火時刻を進める ★★★
        fireCount++;
        
        // 無限ループ防止（万が一のため）
        if (fireCount > 5) {
          console.warn(`[Mirror-Shujin] ${getCharacterName(parseInt(charId))} の発火が5回以上連続。ループ防止のため終了`);
          break;
        }
      }
    }
  });

  return { triggered, charIds: triggeredCharIds };
}

// ★★★ Periodic効果を適用（passive） ★★★
function applyPeriodicEffect(charId, periodic) {
  if (periodic.target === 'all') {
    state.positions.forEach(targetCharId => {
      if (targetCharId === null) return;
      if (periodic.reduction && periodic.reduction > 0) {
        const oldA = state.characterCTs[targetCharId].A;
        const oldB = state.characterCTs[targetCharId].B;
        const oldC = state.characterCTs[targetCharId].C;

        state.characterCTs[targetCharId].A = Math.max(0, state.characterCTs[targetCharId].A - periodic.reduction);
        state.characterCTs[targetCharId].B = Math.max(0, state.characterCTs[targetCharId].B - periodic.reduction);
        state.characterCTs[targetCharId].C = Math.max(0, state.characterCTs[targetCharId].C - periodic.reduction);

        console.log(` └ ${getCharacterName(targetCharId)}: A ${oldA.toFixed(1)}→${state.characterCTs[targetCharId].A.toFixed(1)}, B ${oldB.toFixed(1)}→${state.characterCTs[targetCharId].B.toFixed(1)}, C ${oldC.toFixed(1)}→${state.characterCTs[targetCharId].C.toFixed(1)}`);
      }
    });
  }
}

// ★★★ 出陣効果を適用（mirror） - 自身のCTのみ ★★★
function applyMirrorPeriodicEffect(charId) {
  const oldA = state.characterCTs[charId].A;
  const oldB = state.characterCTs[charId].B;
  const oldC = state.characterCTs[charId].C;

  state.characterCTs[charId].A = 0;
  state.characterCTs[charId].B = 0;
  state.characterCTs[charId].C = 0;

  console.log(` └ ${getCharacterName(charId)}: A ${oldA.toFixed(1)}→0, B ${oldB.toFixed(1)}→0, C ${oldC.toFixed(1)}→0`);
}

// ★★★ ID27「咲いて」効果を適用（mirror） ★★★
function applySakiteEffect(charId, special) {
  const oldA = state.characterCTs[charId].A;
  const oldB = state.characterCTs[charId].B;
  const oldC = state.characterCTs[charId].C;

  state.characterCTs[charId].A = 0;
  state.characterCTs[charId].B = 0;
  state.characterCTs[charId].C = 0;

  console.log(` └ ${getCharacterName(charId)}: A ${oldA.toFixed(1)}→0, B ${oldB.toFixed(1)}→0, C ${oldC.toFixed(1)}→0`);
}

function clearQueue() {
  state.actionQueue = [];
  skipMode = false;
  document.getElementById('skipToggle').classList.remove('active');
  renderActionQueue();
  updateSimulation();
}
