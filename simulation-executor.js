let previousActionTracker = {};

let lastExecutedCharId = null;

function executeSkillSequence(charId, actualSkills, isCooperative = false) {
  const char = characters.find(c => c.id === charId);
  if (!char) return;

  if (!isCooperative) {
    const charPosition = state.positions.indexOf(charId);
    if (charPosition !== -1) {
      const executedSkill = actualSkills[0];
      previousActionTracker[charPosition] = {
        charId: charId,
        skill: executedSkill
      };
      console.log(`[Tracker] 位置${charPosition + 1} (${getCharacterName(charId)}) が ${getSkillDisplay(actualSkills)} (${executedSkill}) を実行 → 記録`);
    }
  }

  actualSkills.forEach(s => {
    state.characterExecuted[charId][s] = true;
  });

  // ★★★ 修正: 協撃時はCTリセット・鏡短縮をスキップ（スキル効果は実行） ★★★

  if (!isCooperative) {
    // 通常実行時：CTリセット + スキル効果 + 協撃 + 鏡短縮
    actualSkills.forEach((s, index) => {
      // 1. このスキルのCTをリセット（毎回）
      const template = ctTemplates[char.ctType];
      state.characterCTs[charId][s] = template[s];
      console.log(`[Reset] ${getCharacterName(charId)} の${s} CT をリセット: ${template[s].toFixed(2)}s`);

      // 2. このスキルの協撃を実行
      applyCooperativeSkillsForSimulation(charId, s, isCooperative);

      // 3. このスキルのスキル効果を適用
      applySkillEffectsForSimulation(charId, s);

      // 4. このスキルの鏡短縮を適用（リセット直後の値に対して）
      applyMirrorReductionsForSimulation(charId, s);
    });

  } else {
    // ★★★ 協撃時：スキル効果のみ実行（CTリセット・鏡短縮は実行しない） ★★★
    actualSkills.forEach(s => {
      console.log(`[Cooperative-Execute] ${getCharacterName(charId)} は協撃中のため、スキル効果のみを実行`);
      
      // ★★★ スキル効果だけ実行 ★★★
      applySkillEffectsForSimulation(charId, s);
    });
  }

  // このキャラを直前実行キャラとして記録（協撃でない場合のみ）
  if (!isCooperative) {
    lastExecutedCharId = charId;
  }
}

function applyCooperativeSkillsForSimulation(charId, executedSkill, isCooperative) {
  const char = characters.find(c => c.id === charId);
  const skillEffect = char.skills[executedSkill];
  if (!skillEffect || (skillEffect.type !== 'cooperative' && skillEffect.type !== 'cooperative-reduction')) {
    return;
  }

  // ★★★ 新規: 自分と協撃できないルール ★★★
  if (charId === lastExecutedCharId) {
    console.log(`[Cooperative] ${getCharacterName(charId)} の${executedSkill} → 自分と協撃はできません（通常実行）`);
    return; // 協撃のみスキップ、通常実行は続行
  }

  // 協撃中は協撃処理をスキップ
  if (isCooperative) {
    return;
  }

  // 直前に実行したキャラから協撃対象を取得
  if (!lastExecutedCharId) {
    console.log(`[Cooperative] ${getCharacterName(charId)} の${executedSkill} → 直前実行キャラ情報なし`);
    return;
  }

  const previousCharId = lastExecutedCharId;
  const charPosition = state.positions.indexOf(charId);
  const previousPosition = state.positions.indexOf(previousCharId);
  console.log(`[Cooperative] 位置${charPosition + 1} (${getCharacterName(charId)}) の${executedSkill} → 位置${previousPosition + 1} (${getCharacterName(previousCharId)}) に協撃`);

  const cooperativeInfo = `🔥 ${getCharacterName(charId)}の${executedSkill} → ${getCharacterName(previousCharId)}に協撃`;
  state.timeline.push({
    type: 'cooperative',
    action: cooperativeInfo,
    isCooperative: true
  });

  // ★★★ 修正: 協撃対象を実行（isCooperative=true でスキル効果は実行） ★★★
  const previousActualSkills = [executedSkill];
  executeSkillSequence(previousCharId, previousActualSkills, true);

  if (skillEffect.type === 'cooperative-reduction') {
    state.characterCTs[previousCharId].C *= 0.5;
    state.characterCTs[previousCharId].C = Math.max(0, state.characterCTs[previousCharId].C);
    console.log(`[Cooperative-Reduction] ${getCharacterName(previousCharId)} のC CT を50%短縮 → ${state.characterCTs[previousCharId].C.toFixed(2)}s`);
  }
}

function applySkillEffectsForSimulation(charId, skill) {
  const char = characters.find(c => c.id === charId);
  if (!char) return;

  const skillEffect = char.skills[skill];
  if (!skillEffect) return;

  // ★★★ 追加: time_compress_10 スキル処理 ★★★
  if (skillEffect.type === 'time_compress_10') {
    console.log(`[TimeCompress] ${getCharacterName(charId)} のC → 10秒間圧縮`);
    applyTimeCompressEffect(10);
    return;
  }

  console.log(`[Skill Effect] ${getCharacterName(charId)} の${skill}スキル効果発動`);
  if (skillEffect.type === 'reduction') {
    applyReductionEffect(charId, skillEffect);
  }
}

// ★★★ 追加: time_compress_10 実装 ★★★
function applyTimeCompressEffect(duration) {
  console.log(`[TimeCompress] ${duration}秒間のCT圧縮開始`);

  // 1. 全キャラのCTから duration秒を引く
  state.positions.forEach(charId => {
    if (charId === null) return;
    const oldA = state.characterCTs[charId].A;
    const oldB = state.characterCTs[charId].B;
    const oldC = state.characterCTs[charId].C;

    state.characterCTs[charId].A = Math.max(0, state.characterCTs[charId].A - duration);
    state.characterCTs[charId].B = Math.max(0, state.characterCTs[charId].B - duration);
    state.characterCTs[charId].C = Math.max(0, state.characterCTs[charId].C - duration);

    console.log(` └ ${getCharacterName(charId)}: A ${oldA.toFixed(1)}→${state.characterCTs[charId].A.toFixed(1)}, B ${oldB.toFixed(1)}→${state.characterCTs[charId].B.toFixed(1)}, C ${oldC.toFixed(1)}→${state.characterCTs[charId].C.toFixed(1)}`);
  });

  // ★★★ 削除: 周期チェックはここでしない ★★★
  // (simulation.js で圧縮後に一元管理)

  // ★★★ 追加: 圧縮された時間を state に記録 ★★★
  state.lastCompressionDuration = duration;
  console.log(`[TimeCompress] ${duration}秒圧縮を記録`);
}

function applyReductionEffect(charId, skillEffect) {
  state.positions.forEach((targetCharId) => {
    if (targetCharId === null) return;
    if (skillEffect.target === 'all' ||
        (skillEffect.target === 'self' && targetCharId === charId) ||
        (skillEffect.target === 'other' && targetCharId !== charId)) {
      skillEffect.skills.forEach(targetSkill => {
        let newCT = state.characterCTs[targetCharId][targetSkill];
        if (skillEffect.isPercent) {
          newCT = newCT * (1 - skillEffect.reduction / 100);
        } else {
          newCT = newCT - skillEffect.reduction;
        }

        state.characterCTs[targetCharId][targetSkill] = Math.max(0, newCT);
      });
    }
  });
}

function applyMirrorReductionsForSimulation(charId, skill) {
  const charMirrors = state.characterMirrors[charId] || [];
  charMirrors.forEach(mirrorId => {
    if (!mirrorId) return;
    const mirror = mirrors.find(m => m.id === mirrorId);
    if (!mirror) return;

    console.log(`[Mirror] ${getCharacterName(charId)} の${skill} → 鏡「${mirror.name}」を適用`);

    if (mirror.reductions) {
      mirror.reductions.forEach(reduction => {
        if (reduction.skill === skill) {
          const isPercent = reduction.isPercent !== false;

          ['A', 'B', 'C'].forEach(targetSkill => {
            let newCT = state.characterCTs[charId][targetSkill];
            const oldCT = newCT;

            if (isPercent) {
              newCT = newCT * (1 - reduction.reduction / 100);
            } else {
              newCT = newCT - reduction.reduction;
            }

            state.characterCTs[charId][targetSkill] = Math.max(0, newCT);
            const unit = isPercent ? '%' : 's';
            console.log(` └ ${getCharacterName(charId)} の${targetSkill} CT: ${oldCT.toFixed(2)}s → ${newCT.toFixed(2)}s (短縮: ${reduction.reduction}${unit})`);
          });
        }
      });
    }

    // special処理
    if (mirror.special) {
      applySpecialMirrorEffect(charId, mirror.special, skill);
    }
  });
}

function applySpecialMirrorEffect(charId, special, executedSkill) {
  if (special.type === 'adjacent_ct_reduction') {
    const charPosition = state.positions.indexOf(charId);
    if (charPosition === -1) return;

    if (special.triggerSkill === executedSkill) {
      const adjacentPositions = [
        (charPosition - 1 + 6) % 6,
        (charPosition + 1) % 6
      ];

      adjacentPositions.forEach(adjPos => {
        const adjCharId = state.positions[adjPos];
        if (adjCharId === null) return;

        special.targetCT.forEach(targetSkill => {
          let newCT = state.characterCTs[adjCharId][targetSkill];
          const oldCT = newCT;

          if (special.isPercent) {
            newCT = newCT * (1 - special.reduction / 100);
          } else {
            newCT = newCT - special.reduction;
          }

          state.characterCTs[adjCharId][targetSkill] = Math.max(0, newCT);
          const unit = special.isPercent ? '%' : 's';
          console.log(` └ 隣接位置${adjPos + 1} (${getCharacterName(adjCharId)}) の${targetSkill} CT: ${oldCT.toFixed(2)}s → ${newCT.toFixed(2)}s (短縮: ${special.reduction}${unit})`);
        });
      });
    }

  } else if (special.type === 'self_ct_reduction_fixed') {
    if (special.triggerSkill === executedSkill) {
      special.targetCT.forEach(targetSkill => {
        let newCT = state.characterCTs[charId][targetSkill];
        const oldCT = newCT;
        newCT = newCT - special.reduction;
        state.characterCTs[charId][targetSkill] = Math.max(0, newCT);
        console.log(` └ ${getCharacterName(charId)} の${targetSkill} CT: ${oldCT.toFixed(2)}s → ${newCT.toFixed(2)}s (短縮: ${special.reduction}s)`);
      });
    }

  } else if (special.type === 'self_specific_ct_reduction_fixed') {
    if (special.triggerSkill === executedSkill) {
      let newCT = state.characterCTs[charId][special.targetCT];
      const oldCT = newCT;
      newCT = newCT - special.reduction;
      state.characterCTs[charId][special.targetCT] = Math.max(0, newCT);
      console.log(` └ ${getCharacterName(charId)} の${special.targetCT} CT: ${oldCT.toFixed(2)}s → ${newCT.toFixed(2)}s (短縮: ${special.reduction}s)`);
    }
  }
}

function getCharacterName(charId) {
  return characters.find(c => c.id === charId)?.name || 'Unknown';
}

function getSkillDisplay(actualSkills) {
  if (actualSkills.length === 1 && actualSkills[0] === 'A') return '初段';
  if (actualSkills.length === 2) return '弐段';
  if (actualSkills.length === 3) return '参段';
  return '初段';
}

function determineActualSkills(charId, baseSkill) {
  if (baseSkill === 'A') return ['A'];
  if (baseSkill === 'AB') return ['A', 'B'];
  if (baseSkill === 'ABC') return ['A', 'B', 'C'];
  if (baseSkill === 'AB/ABC') {
    const cReady = state.characterCTs[charId].C <= 0;
    return cReady ? ['A', 'B', 'C'] : ['A', 'B'];
  }

  return ['A'];
}
