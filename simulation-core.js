function getMinimumCT() {
  let minCT = Infinity;
  state.positions.forEach(charId => {
    if (charId === null) return;
    minCT = Math.min(minCT, state.characterCTs[charId].A, state.characterCTs[charId].B, state.characterCTs[charId].C);
  });
  return minCT === Infinity ? 0 : Math.max(0, minCT);
}

function getMinimumCTForSkill(charId, skill) {
  const cts = state.characterCTs[charId];
  if (skill === 'A') return Math.max(0, cts.A);
  if (skill === 'AB') return Math.max(0, Math.max(cts.A, cts.B));
  if (skill === 'ABC') return Math.max(0, Math.max(cts.A, cts.B, cts.C));
  if (skill === 'AB/ABC') {
    return cts.C <= 0 ? Math.max(0, Math.max(cts.A, cts.B, cts.C)) : Math.max(0, Math.max(cts.A, cts.B));
  }
  return Math.max(0, cts.A);
}

function reduceAllCTsForSimulation(seconds) {
  state.positions.forEach(charId => {
    if (charId === null) return;
    state.characterCTs[charId].A = Math.max(0, state.characterCTs[charId].A - seconds);
    state.characterCTs[charId].B = Math.max(0, state.characterCTs[charId].B - seconds);
    state.characterCTs[charId].C = Math.max(0, state.characterCTs[charId].C - seconds);
  });
}

function canExecuteSkillForSimulation(charId, skill) {
  if (!state.positions.includes(charId)) return false;
  const cts = state.characterCTs[charId];
  if (skill === 'A') return cts.A <= 0;
  if (skill === 'AB') return cts.A <= 0 && cts.B <= 0;
  if (skill === 'ABC') return cts.A <= 0 && cts.B <= 0 && cts.C <= 0;
  if (skill === 'AB/ABC') return cts.A <= 0 && cts.B <= 0;
  return cts.A <= 0;
}

function determineActualSkills(charId, skill) {
  if (skill === 'A') return ['A'];
  if (skill === 'AB') return ['A', 'B'];
  if (skill === 'ABC') return ['A', 'B', 'C'];
  if (skill === 'AB/ABC') {
    if (state.characterCTs[charId].C <= 0) {
      return ['A', 'B', 'C'];
    } else {
      return ['A', 'B'];
    }
  }
  return ['A'];
}

function getSkillDisplay(actualSkills) {
  if (actualSkills.length === 1) return '初段';
  if (actualSkills.length === 2) return '弐段';
  if (actualSkills.length === 3) return '参段';
  return '初段';
}

function initializeCTs() {
  characters.forEach(char => {
    if (char.ctType === 'standard_yukaura') {
      state.characterCTs[char.id] = { A: 0, B: 0, C: 10 };
    } else {
      state.characterCTs[char.id] = { A: 0, B: 0, C: 0 };
    }
    state.characterExecuted[char.id] = { A: false, B: false, C: false };
  });
}

function getCharacterName(charId) {
  return characters.find(c => c.id === charId)?.name || 'Unknown';
}
