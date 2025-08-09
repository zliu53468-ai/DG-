const validPasswords = ['baccarat2025', 'ai_predictor', 'lucky_bet888', 'win_bacc_123', 'pro_gambler99'];
const expiryDate = new Date('2025-09-10T23:59:59');

let historyArr = [];
const transitions = {
  B: { B: 0, P: 0, T: 0 },
  P: { B: 0, P: 0, T: 0 },
  T: { B: 0, P: 0, T: 0 }
};

function checkExpiry() {
  const now = new Date();
  if (now > expiryDate) {
    // Redirect to a blank page and prevent further access
    window.location.href = 'about:blank';
    return true;
  }
  return false;
}

function handleLogin() {
  const password = document.getElementById('password-input').value;
  const errorDiv = document.getElementById('login-error');
  if (validPasswords.includes(password)) {
    document.getElementById('login-overlay').style.display = 'none';
    document.querySelector('.app-container').style.display = 'flex';
  } else {
    errorDiv.textContent = '密碼錯誤，請重試！';
  }
}

function detectPatterns() {
  if (historyArr.length < 2) return { single: false, double: false, oneTwo: false, dragon: false };
  const pat = { single: false, double: false, oneTwo: false, dragon: false };
  const len = historyArr.length;

  if (len >= 4) {
    pat.single = historyArr.slice(-4).every((v, i) => v === (i % 2 === 0 ? 'B' : 'P'));
  }

  if (len >= 4) {
    const pairs = [];
    for (let i = 0; i < len - 1; i += 2) {
      pairs.push(historyArr.slice(i, i + 2).join(''));
    }
    pat.double = pairs.length >= 2 && pairs.every(p => p === 'BB' || p === 'PP');
  }

  if (len >= 6) {
    const seq = historyArr.slice(-6).join('');
    pat.oneTwo = seq === 'BPPBPP' || seq === 'PBBPBB';
  }

  if (len >= 4) {
    pat.dragon = historyArr.slice(-4).every(v => v === historyArr[len - 1]);
  }

  return pat;
}

function updateHistory() {
  document.getElementById('history').textContent = historyArr.join(' ') || '—';
}

function updateProbabilities() {
  const last = historyArr[historyArr.length - 1];
  const cnt = transitions[last] || { B: 0, P: 0, T: 0 };
  const sum = cnt.B + cnt.P + cnt.T;
  const probs = {
    B: sum ? (cnt.B / sum * 100).toFixed(1) : '33.3',
    P: sum ? (cnt.P / sum * 100).toFixed(1) : '33.3',
    T: sum ? (cnt.T / sum * 100).toFixed(1) : '33.3'
  };
  document.getElementById('prob-B').textContent = probs.B;
  document.getElementById('prob-P').textContent = probs.P;
  document.getElementById('prob-T').textContent = probs.T;
}

function updatePatterns() {
  const pat = detectPatterns();
  document.getElementById('pattern-single').textContent = pat.single ? '是' : '否';
  document.getElementById('pattern-double').textContent = pat.double ? '是' : '否';
  document.getElementById('pattern-one-two').textContent = pat.oneTwo ? '是' : '否';
  document.getElementById('pattern-dragon').textContent = pat.dragon ? '是' : '否';
}

function renderSuggestion() {
  const dispB = parseFloat(document.getElementById('prob-B').textContent);
  const dispP = parseFloat(document.getElementById('prob-P').textContent);

  if (dispB === dispP) {
    document.getElementById('suggestion').textContent = '保持觀察';
    return;
  }

  if (!historyArr.length) {
    document.getElementById('suggestion').textContent = '—';
    return;
  }

  const pat = detectPatterns();
  const last = historyArr[historyArr.length - 1];
  const op = last === 'B' ? 'P' : last === 'P' ? 'B' : 'T';
  let patternSuggest = null;
  if (pat.single) patternSuggest = op;
  else if (pat.double) patternSuggest = last;
  else if (pat.oneTwo) {
    const lens = [];
    let c = 1;
    for (let i = 1; i < historyArr.length; i++) {
      if (historyArr[i] === historyArr[i - 1]) c++;
      else { lens.push(c); c = 1; }
    }
    if (historyArr.length) lens.push(c);
    patternSuggest = lens[lens.length - 1] === 1 ? last : op;
  }
  else if (pat.dragon) patternSuggest = last;

  const cnt = transitions[last];
  const sum = cnt.B + cnt.P + cnt.T;
  const markovProbs = {
    B: sum ? cnt.B / sum : 1/3,
    P: sum ? cnt.P / sum : 1/3,
    T: sum ? cnt.T / sum : 1/3
  };

  const weights = { pattern: 0.5, markov: 0.5 };
  const score = {};
  ['B', 'P', 'T'].forEach(s => {
    const patScore = patternSuggest === s ? 1 : 0;
    score[s] = weights.pattern * patScore + weights.markov * markovProbs[s];
  });
  const sug = Object.entries(score).sort((a, b) => b[1] - a[1])[0][0];

  document.getElementById('suggestion').textContent =
    sug === 'B' ? '下注莊家' : sug === 'P' ? '下注閒家' : '下注和局';
}

function addResult(result) {
  if (historyArr.length > 0) {
    const last = historyArr[historyArr.length - 1];
    transitions[last][result]++;
  }
  historyArr.push(result);
  updateHistory();
  updateProbabilities();
  updatePatterns();
  renderSuggestion();
}

function undo() {
  if (historyArr.length > 0) {
    const last = historyArr.pop();
    if (historyArr.length > 0) {
      const prev = historyArr[historyArr.length - 1];
      transitions[prev][last]--;
    }
    updateHistory();
    updateProbabilities();
    updatePatterns();
    renderSuggestion();
  }
}

function reset() {
  historyArr = [];
  Object.keys(transitions).forEach(k => {
    transitions[k].B = 0;
    transitions[k].P = 0;
    transitions[k].T = 0;
  });
  updateHistory();
  updateProbabilities();
  updatePatterns();
  renderSuggestion();
}

document.getElementById('btn-login').addEventListener('click', handleLogin);
document.getElementById('btn-B').addEventListener('click', () => addResult('B'));
document.getElementById('btn-P').addEventListener('click', () => addResult('P'));
document.getElementById('btn-T').addEventListener('click', () => addResult('T'));
document.getElementById('btn-undo').addEventListener('click', undo);
document.getElementById('btn-reset').addEventListener('click', reset);

document.addEventListener('DOMContentLoaded', () => {
  if (checkExpiry()) {
    window.location.href = 'about:blank';
  } else {
    document.getElementById('login-overlay').style.display = 'flex';
    document.querySelector('.app-container').style.display = 'none';
  }
});