#!/usr/bin/env node
'use strict';

/**
 * gksdud (한영) — Keyboard layout converter for Claude Code
 *
 * UserPromptSubmit hook that detects Korean characters in user prompts
 * and provides QWERTY conversion as additionalContext.
 *
 * Config: ~/.claude/skills/gksdud/config.json
 */

const fs = require('fs');
const path = require('path');

// ─── Configuration ──────────────────────────────────────────────────

const CONFIG_PATH = path.join(__dirname, '..', 'config.json');

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch {
    return { layout: 'dubeolsik' };
  }
}

// ─── Korean Unicode Constants ───────────────────────────────────────

const SYL_BASE = 0xAC00;
const SYL_END  = 0xD7A3;
const JAMO_S   = 0x3131;
const JAMO_E   = 0x3163;

const isSyllable = (c) => { const n = c.charCodeAt(0); return n >= SYL_BASE && n <= SYL_END; };
const isJamo     = (c) => { const n = c.charCodeAt(0); return n >= JAMO_S && n <= JAMO_E; };
const hasKorean  = (s) => [...s].some(c => isSyllable(c) || isJamo(c));
const hasLatin   = (s) => /[a-zA-Z]/.test(s);

// ─── Syllable Decomposition Tables ─────────────────────────────────

// 19 initial consonants (초성)
const INITIALS = [
  'ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ',
  'ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'
];

// 21 medial vowels (중성)
const MEDIALS = [
  'ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ',
  'ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'
];

// 28 final consonants (종성) — index 0 = no final
const FINALS = [
  '','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ',
  'ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ',
  'ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'
];

// ─── Layout Definitions ─────────────────────────────────────────────

const LAYOUTS = {
  dubeolsik: {
    name: '두벌식',
    initialToKey: {
      'ㄱ':'r','ㄲ':'R','ㄴ':'s','ㄷ':'e','ㄸ':'E','ㄹ':'f',
      'ㅁ':'a','ㅂ':'q','ㅃ':'Q','ㅅ':'t','ㅆ':'T','ㅇ':'d',
      'ㅈ':'w','ㅉ':'W','ㅊ':'c','ㅋ':'z','ㅌ':'x','ㅍ':'v','ㅎ':'g'
    },
    medialToKey: {
      'ㅏ':'k','ㅐ':'o','ㅑ':'i','ㅒ':'O','ㅓ':'j','ㅔ':'p',
      'ㅕ':'u','ㅖ':'P','ㅗ':'h','ㅘ':'hk','ㅙ':'ho','ㅚ':'hl',
      'ㅛ':'y','ㅜ':'n','ㅝ':'nj','ㅞ':'np','ㅟ':'nl','ㅠ':'b',
      'ㅡ':'m','ㅢ':'ml','ㅣ':'l'
    },
    finalToKey: {
      '':'','ㄱ':'r','ㄲ':'R','ㄳ':'rt','ㄴ':'s','ㄵ':'sw',
      'ㄶ':'sg','ㄷ':'e','ㄹ':'f','ㄺ':'fr','ㄻ':'fa','ㄼ':'fq',
      'ㄽ':'ft','ㄾ':'fx','ㄿ':'fv','ㅀ':'fg','ㅁ':'a','ㅂ':'q',
      'ㅄ':'qt','ㅅ':'t','ㅆ':'T','ㅇ':'d','ㅈ':'w','ㅊ':'c',
      'ㅋ':'z','ㅌ':'x','ㅍ':'v','ㅎ':'g'
    },
    jamoToKey: {
      // Consonants
      'ㄱ':'r','ㄲ':'R','ㄳ':'rt','ㄴ':'s','ㄵ':'sw','ㄶ':'sg',
      'ㄷ':'e','ㄸ':'E','ㄹ':'f','ㄺ':'fr','ㄻ':'fa','ㄼ':'fq',
      'ㄽ':'ft','ㄾ':'fx','ㄿ':'fv','ㅀ':'fg','ㅁ':'a','ㅂ':'q',
      'ㅃ':'Q','ㅄ':'qt','ㅅ':'t','ㅆ':'T','ㅇ':'d','ㅈ':'w',
      'ㅉ':'W','ㅊ':'c','ㅋ':'z','ㅌ':'x','ㅍ':'v','ㅎ':'g',
      // Vowels
      'ㅏ':'k','ㅐ':'o','ㅑ':'i','ㅒ':'O','ㅓ':'j','ㅔ':'p',
      'ㅕ':'u','ㅖ':'P','ㅗ':'h','ㅘ':'hk','ㅙ':'ho','ㅚ':'hl',
      'ㅛ':'y','ㅜ':'n','ㅝ':'nj','ㅞ':'np','ㅟ':'nl','ㅠ':'b',
      'ㅡ':'m','ㅢ':'ml','ㅣ':'l'
    }
  }

  // ─── Add new layouts here ───────────────────────────────────────
  // sebeolsik: { name: '세벌식', initialToKey: {...}, ... },
  // qwertz:    { name: 'QWERTZ',  initialToKey: {...}, ... },
};

// ─── Korean → QWERTY Conversion ────────────────────────────────────

function koreanToQwerty(text, layout) {
  let result = '';

  for (const char of text) {
    const code = char.charCodeAt(0);

    if (code >= SYL_BASE && code <= SYL_END) {
      // Composed syllable → decompose into initial + medial + final
      const offset    = code - SYL_BASE;
      const initialIdx = Math.floor(offset / (21 * 28));
      const medialIdx  = Math.floor((offset % (21 * 28)) / 28);
      const finalIdx   = offset % 28;

      result += layout.initialToKey[INITIALS[initialIdx]] || '';
      result += layout.medialToKey[MEDIALS[medialIdx]]     || '';
      result += layout.finalToKey[FINALS[finalIdx]]        || '';
    } else if (code >= JAMO_S && code <= JAMO_E) {
      // Standalone compatibility jamo
      result += layout.jamoToKey[char] || char;
    } else {
      // Non-Korean character — pass through
      result += char;
    }
  }

  return result;
}

// ─── QWERTY → Korean Conversion (syllable composition automaton) ──

function qwertyToKorean(text, layout) {
  // Build reverse map: QWERTY key → jamo
  const keyToJamo = {};
  for (const [jamo, key] of Object.entries(layout.initialToKey)) {
    keyToJamo[key] = keyToJamo[key] || {};
    keyToJamo[key].consonant = jamo;
  }
  for (const [jamo, key] of Object.entries(layout.medialToKey)) {
    if (key.length === 1) {
      keyToJamo[key] = keyToJamo[key] || {};
      keyToJamo[key].vowel = jamo;
    }
  }

  // Compound vowel table: single vowel + key → compound vowel
  const COMPOUND_VOWELS = {
    'ㅗk': 'ㅘ', 'ㅗo': 'ㅙ', 'ㅗl': 'ㅚ',
    'ㅜj': 'ㅝ', 'ㅜp': 'ㅞ', 'ㅜl': 'ㅟ',
    'ㅡl': 'ㅢ'
  };

  // Compound final consonant table: final + key → compound final
  const COMPOUND_FINALS = {
    'ㄱt': 'ㄳ', 'ㄴw': 'ㄵ', 'ㄴg': 'ㄶ',
    'ㄹr': 'ㄺ', 'ㄹa': 'ㄻ', 'ㄹq': 'ㄼ', 'ㄹt': 'ㄽ',
    'ㄹx': 'ㄾ', 'ㄹv': 'ㄿ', 'ㄹg': 'ㅀ', 'ㅂt': 'ㅄ'
  };

  // Final consonant decomposition: compound final → [first, second]
  const FINAL_DECOMPOSE = {
    'ㄳ': ['ㄱ','ㅅ'], 'ㄵ': ['ㄴ','ㅈ'], 'ㄶ': ['ㄴ','ㅎ'],
    'ㄺ': ['ㄹ','ㄱ'], 'ㄻ': ['ㄹ','ㅁ'], 'ㄼ': ['ㄹ','ㅂ'],
    'ㄽ': ['ㄹ','ㅅ'], 'ㄾ': ['ㄹ','ㅌ'], 'ㄿ': ['ㄹ','ㅍ'],
    'ㅀ': ['ㄹ','ㅎ'], 'ㅄ': ['ㅂ','ㅅ']
  };

  // Which jamo can be initials / finals
  const INITIAL_SET = new Set(INITIALS);
  const FINAL_SET   = new Set(FINALS.filter(f => f !== ''));

  // Map final jamo to final index
  const FINAL_INDEX = {};
  FINALS.forEach((f, i) => { if (f) FINAL_INDEX[f] = i; });
  const INITIAL_INDEX = {};
  INITIALS.forEach((c, i) => { INITIAL_INDEX[c] = i; });
  const MEDIAL_INDEX = {};
  MEDIALS.forEach((v, i) => { MEDIAL_INDEX[v] = i; });

  function composeSyllable(initial, medial, final) {
    const i = INITIAL_INDEX[initial];
    const m = MEDIAL_INDEX[medial];
    const f = final ? (FINAL_INDEX[final] || 0) : 0;
    if (i === undefined || m === undefined) return null;
    return String.fromCharCode(SYL_BASE + i * 21 * 28 + m * 28 + f);
  }

  let result = '';
  let state = 'EMPTY'; // EMPTY | INITIAL | VOWEL | FINAL
  let curInitial = null;
  let curMedial  = null;
  let curFinal   = null;

  function flush() {
    if (curInitial && curMedial) {
      const syl = composeSyllable(curInitial, curMedial, curFinal);
      result += syl || (curInitial + curMedial + (curFinal || ''));
    } else if (curInitial) {
      // Find the compatibility jamo for this consonant
      const jamoMap = { 'ㄱ':'ㄱ','ㄲ':'ㄲ','ㄴ':'ㄴ','ㄷ':'ㄷ','ㄸ':'ㄸ','ㄹ':'ㄹ','ㅁ':'ㅁ','ㅂ':'ㅂ','ㅃ':'ㅃ','ㅅ':'ㅅ','ㅆ':'ㅆ','ㅇ':'ㅇ','ㅈ':'ㅈ','ㅉ':'ㅉ','ㅊ':'ㅊ','ㅋ':'ㅋ','ㅌ':'ㅌ','ㅍ':'ㅍ','ㅎ':'ㅎ' };
      result += jamoMap[curInitial] || curInitial;
    } else if (curMedial) {
      result += curMedial;
    }
    curInitial = curMedial = curFinal = null;
    state = 'EMPTY';
  }

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const info = keyToJamo[ch];

    if (!info) {
      flush();
      result += ch;
      continue;
    }

    const isConsonant = !!info.consonant;
    const isVowel     = !!info.vowel;

    if (state === 'EMPTY') {
      if (isConsonant) {
        curInitial = info.consonant;
        state = 'INITIAL';
      } else {
        curMedial = info.vowel;
        state = 'VOWEL';
      }
    } else if (state === 'INITIAL') {
      if (isVowel) {
        curMedial = info.vowel;
        state = 'VOWEL';
      } else {
        // Double consonant? (e.g., ㅅ+ㅅ=ㅆ as initial)
        flush();
        curInitial = info.consonant;
        state = 'INITIAL';
      }
    } else if (state === 'VOWEL') {
      if (isVowel && curMedial) {
        // Try compound vowel
        const compound = COMPOUND_VOWELS[curMedial + ch];
        if (compound) {
          curMedial = compound;
        } else {
          flush();
          curMedial = info.vowel;
          state = 'VOWEL';
        }
      } else if (isConsonant) {
        if (curInitial && FINAL_SET.has(info.consonant)) {
          // This consonant could be a final
          curFinal = info.consonant;
          state = 'FINAL';
        } else {
          flush();
          curInitial = info.consonant;
          state = 'INITIAL';
        }
      }
    } else if (state === 'FINAL') {
      if (isVowel) {
        // The final becomes the initial of the next syllable
        const finalJamo = curFinal;
        // Check if compound final — split it
        if (FINAL_DECOMPOSE[finalJamo]) {
          const [keepFinal, newInitial] = FINAL_DECOMPOSE[finalJamo];
          curFinal = keepFinal;
          flush();
          curInitial = newInitial;
          curMedial = info.vowel;
          state = 'VOWEL';
        } else {
          curFinal = null;
          flush();
          curInitial = finalJamo;
          curMedial = info.vowel;
          state = 'VOWEL';
        }
      } else if (isConsonant) {
        // Try compound final
        const compound = COMPOUND_FINALS[curFinal + ch];
        if (compound && FINAL_SET.has(compound)) {
          curFinal = compound;
        } else {
          flush();
          curInitial = info.consonant;
          state = 'INITIAL';
        }
      }
    }
  }

  flush();
  return result;
}

// ─── Main Hook Logic ────────────────────────────────────────────────

function output(obj) {
  process.stdout.write(JSON.stringify(obj));
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  try {
    const data   = JSON.parse(input);
    const prompt = data.prompt || '';

    if (!prompt) {
      output({ continue: true });
      return;
    }

    const config    = loadConfig();
    const layoutKey = config.layout || 'dubeolsik';
    const layout    = LAYOUTS[layoutKey];

    if (!layout) {
      output({ continue: true });
      return;
    }

    const lines = [];
    const korean = hasKorean(prompt);
    const latin  = hasLatin(prompt);

    // Korean → QWERTY
    if (korean) {
      const toQwerty = koreanToQwerty(prompt, layout);
      if (toQwerty !== prompt) {
        lines.push(`[${layout.name} → QWERTY] ${toQwerty}`);
      }
    }

    // QWERTY → Korean
    if (latin) {
      const toKorean = qwertyToKorean(prompt, layout);
      if (toKorean !== prompt) {
        lines.push(`[QWERTY → ${layout.name}] ${toKorean}`);
      }
    }

    if (lines.length === 0) {
      output({ continue: true });
      return;
    }

    const context = [
      '[gksdud 한영변환]',
      ...lines,
      '',
      '사용자가 키보드 레이아웃을 잘못 선택한 채 입력했을 수 있음.',
      '변환 결과에서 의미 있는 텍스트가 보이면 그것을 의도로 해석할 것.',
      '변환 결과가 무의미하면 원문이 진짜 의도임 — 무시할 것.',
    ].join('\n');

    output({ continue: true, additionalContext: context });
  } catch {
    output({ continue: true });
  }
});
