/* =========================================================
   Motor da Calculadora (puro, sem React).
   - Encadeamento da esquerda para a direita (2 + 3 × 4 = 20), como
     numa calculadora de mesa.
   - "=" repetido reaplica a última operação (5 + 2 = = = → 11).
   - Resultados arredondados a 12 dígitos significativos para evitar
     artefatos de ponto flutuante (0,1 + 0,2 = 0,3).
   O valor em edição é guardado como string no formato JS ("-12.5").
   ========================================================= */

export const MAX_DIGITS = 15;
export const OP_SYMBOL = { '+': '+', '-': '−', '*': '×', '/': '÷' };

export const initialState = {
  entry: '0',      // número exibido (string JS)
  acc: null,       // acumulador (número)
  op: null,        // operação pendente
  waiting: false,  // próximo dígito começa um número novo
  last: null,      // { op, operand } para "=" repetido
  hint: '',        // linha da expressão anterior
  error: false,
};

const round = (n) => (n === 0 ? 0 : Number.parseFloat(n.toPrecision(12)));

function compute(a, op, b) {
  switch (op) {
    case '+': return round(a + b);
    case '-': return round(a - b);
    case '*': return round(a * b);
    case '/': return b === 0 ? NaN : round(a / b);
    default: return b;
  }
}

/** string JS de um número já arredondado */
function toEntry(n) {
  if (Object.is(n, -0) || n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e15 || a < 1e-9) return n.toExponential();
  const s = String(n);
  return /e/i.test(s) ? n.toFixed(12).replace(/\.?0+$/, '') : s;
}

/** Formata para pt-BR: milhar com ".", decimal com "," */
export function formatEntry(s) {
  if (s === 'Erro') return s;
  if (/e/i.test(s)) {
    const n = Number(s);
    return n.toExponential(8).replace(/\.?0+e/, 'e').replace('.', ',').replace('e+', 'e');
  }
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const [int, dec] = body.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + grouped + (dec !== undefined ? ',' + dec : '');
}

export function formatNumber(n) {
  const a = Math.abs(n);
  if (a !== 0 && (a >= 1e15 || a < 1e-9)) return formatEntry(n.toExponential());
  // evita notação exponencial do JS para números pequenos (ex.: 1e-7)
  let s = String(n);
  if (/e/i.test(s)) s = n.toFixed(12).replace(/\.?0+$/, '');
  return formatEntry(s);
}

const digitCount = (s) => s.replace(/[^0-9]/g, '').length;

function fail(state, hint) {
  return { ...initialState, entry: 'Erro', error: true, hint };
}

function finish(state, result, hint, extra) {
  if (!Number.isFinite(result)) return fail(state, hint);
  return { ...state, entry: toEntry(result), hint, waiting: true, error: false, ...extra };
}

export function calcReducer(state, action) {
  const cur = Number(state.entry);

  switch (action.type) {
    case 'digit': {
      const d = action.digit;
      if (state.error) return { ...initialState, entry: d };
      // começa número novo (após operador ou após "=")
      if (state.waiting) {
        const fresh = state.op ? {} : { acc: null, last: null, hint: '' };
        return { ...state, ...fresh, entry: d, waiting: false };
      }
      if (digitCount(state.entry) >= MAX_DIGITS) return state;
      if (state.entry === '0') return { ...state, entry: d };
      if (state.entry === '-0') return { ...state, entry: '-' + d };
      return { ...state, entry: state.entry + d };
    }

    case 'decimal': {
      if (state.error) return { ...initialState, entry: '0.' };
      if (state.waiting) {
        const fresh = state.op ? {} : { acc: null, last: null, hint: '' };
        return { ...state, ...fresh, entry: '0.', waiting: false };
      }
      if (state.entry.includes('.') || /e/i.test(state.entry)) return state;
      return { ...state, entry: state.entry + '.' };
    }

    case 'op': {
      if (state.error) return state;
      const op = action.op;
      // trocar de operador antes de digitar o segundo número
      if (state.op && state.waiting) {
        return { ...state, op, hint: `${formatNumber(state.acc)} ${OP_SYMBOL[op]}` };
      }
      if (state.op) {
        const result = compute(state.acc, state.op, cur);
        const hint = `${formatNumber(state.acc)} ${OP_SYMBOL[state.op]} ${formatNumber(cur)} ${OP_SYMBOL[op]}`;
        if (!Number.isFinite(result)) return fail(state, `${formatNumber(state.acc)} ÷ 0`);
        return { ...state, entry: toEntry(result), acc: result, op, waiting: true, last: null, hint };
      }
      return { ...state, acc: cur, op, waiting: true, last: null, hint: `${formatNumber(cur)} ${OP_SYMBOL[op]}` };
    }

    case 'equals': {
      if (state.error) return state;
      if (state.op) {
        const operand = state.waiting ? state.acc : cur;
        const result = compute(state.acc, state.op, operand);
        const hint = `${formatNumber(state.acc)} ${OP_SYMBOL[state.op]} ${formatNumber(operand)} =`;
        return finish(state, result, hint, { acc: null, op: null, last: { op: state.op, operand } });
      }
      if (state.last) {
        const { op, operand } = state.last;
        const result = compute(cur, op, operand);
        const hint = `${formatNumber(cur)} ${OP_SYMBOL[op]} ${formatNumber(operand)} =`;
        return finish(state, result, hint);
      }
      return state;
    }

    case 'percent': {
      if (state.error) return state;
      // em + e −, a porcentagem é do acumulador (100 + 10% = 110)
      const base = state.op === '+' || state.op === '-' ? (state.acc * cur) / 100 : cur / 100;
      return { ...state, entry: toEntry(round(base)), waiting: false, ...(state.op ? {} : { last: null }) };
    }

    case 'negate': {
      if (state.error) return state;
      if (state.waiting && state.op) return { ...state, entry: '-0', waiting: false };
      const e = state.entry.startsWith('-') ? state.entry.slice(1) : '-' + state.entry;
      return { ...state, entry: e };
    }

    case 'backspace': {
      if (state.error) return initialState;
      if (state.waiting || /e/i.test(state.entry)) return state;
      let e = state.entry.slice(0, -1);
      if (e === '' || e === '-' || e === '-0') e = '0';
      return { ...state, entry: e };
    }

    case 'clear': {
      // C limpa só o número em edição; AC limpa tudo
      if (canClearEntry(state)) return { ...state, entry: '0', waiting: false, error: false };
      return initialState;
    }

    case 'allclear':
      return initialState;

    default:
      return state;
  }
}

export function canClearEntry(state) {
  return !state.error && !state.waiting && state.entry !== '0';
}

export function displayText(state) {
  return state.error ? 'Erro' : formatEntry(state.entry);
}
