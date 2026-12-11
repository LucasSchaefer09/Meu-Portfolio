import { useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { calcReducer, initialState, displayText, canClearEntry, OP_SYMBOL } from './calculator/engine.js';
import './Calculator.css';

const BASE_FONT = 46;
const MIN_FONT = 18;

// [id, rótulo, tipo, ação]
const KEYS = [
  ['clear', null, 'fn', { type: 'clear' }],
  ['negate', '±', 'fn', { type: 'negate' }],
  ['percent', '%', 'fn', { type: 'percent' }],
  ['/', OP_SYMBOL['/'], 'op', { type: 'op', op: '/' }],
  ['7', '7', 'num'], ['8', '8', 'num'], ['9', '9', 'num'],
  ['*', OP_SYMBOL['*'], 'op', { type: 'op', op: '*' }],
  ['4', '4', 'num'], ['5', '5', 'num'], ['6', '6', 'num'],
  ['-', OP_SYMBOL['-'], 'op', { type: 'op', op: '-' }],
  ['1', '1', 'num'], ['2', '2', 'num'], ['3', '3', 'num'],
  ['+', OP_SYMBOL['+'], 'op', { type: 'op', op: '+' }],
  ['0', '0', 'num wide'],
  ['decimal', ',', 'num', { type: 'decimal' }],
  ['equals', '=', 'eq', { type: 'equals' }],
];

const LABELS = {
  negate: 'Inverter sinal', percent: 'Porcentagem', '/': 'Dividir', '*': 'Multiplicar',
  '-': 'Subtrair', '+': 'Somar', decimal: 'Vírgula decimal', equals: 'Igual',
};

// tecla do teclado → [id do botão, ação]
function keyToAction(e) {
  const k = e.key;
  if (/^\d$/.test(k)) return [k, { type: 'digit', digit: k }];
  switch (k) {
    case '+': return ['+', { type: 'op', op: '+' }];
    case '-': return ['-', { type: 'op', op: '-' }];
    case '*': case 'x': case 'X': return ['*', { type: 'op', op: '*' }];
    case '/': return ['/', { type: 'op', op: '/' }];
    case ',': case '.': return ['decimal', { type: 'decimal' }];
    case 'Enter': case '=': return ['equals', { type: 'equals' }];
    case '%': return ['percent', { type: 'percent' }];
    case 'Backspace': return ['clear', { type: 'backspace' }];
    case 'Escape': return ['clear', { type: 'clear' }];
    case 'Delete': return ['clear', { type: 'allclear' }];
    default: return null;
  }
}

export default function Calculator({ windowId }) {
  const os = useOS();
  const [state, dispatch] = useReducer(calcReducer, initialState);
  const isActive = os.activeId === windowId;

  const keyRefs = useRef({});
  const valueRef = useRef(null);
  const boxRef = useRef(null);

  const text = displayText(state);
  const showC = canClearEntry(state) || state.error;

  // fonte do visor encolhe para caber na largura
  useLayoutEffect(() => {
    const el = valueRef.current;
    const box = boxRef.current;
    if (!el || !box) return;
    el.style.fontSize = `${BASE_FONT}px`;
    const avail = box.clientWidth;
    const w = el.scrollWidth;
    if (w > avail) el.style.fontSize = `${Math.max(MIN_FONT, Math.floor((BASE_FONT * avail) / w))}px`;
  }, [text]);

  // destaca o botão quando acionado pelo teclado
  function flash(id) {
    const el = keyRefs.current[id];
    if (!el) return;
    el.classList.remove('is-pressed');
    void el.offsetWidth; // reinicia a animação
    el.classList.add('is-pressed');
    clearTimeout(el._caT);
    el._caT = setTimeout(() => el.classList.remove('is-pressed'), 140);
  }

  // teclado: só quando esta janela está ativa
  useEffect(() => {
    if (!isActive) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const hit = keyToAction(e);
      if (!hit) return;
      e.preventDefault();
      dispatch(hit[1]);
      flash(hit[0]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive]);

  return (
    <div className={`ca-root ${isActive ? 'is-active' : ''}`}>
      <div className="ca-display" ref={boxRef}>
        <div className="ca-hint" aria-label="Expressão anterior">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={state.hint || 'vazio'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {state.hint || ' '}
            </motion.span>
          </AnimatePresence>
        </div>
        <output
          ref={valueRef}
          className={`ca-value ${state.error ? 'is-error' : ''}`}
          aria-live="polite"
          aria-label={`Resultado: ${text}`}
        >
          {text}
        </output>
      </div>

      <div className="ca-keys" role="group" aria-label="Teclado da calculadora">
        {KEYS.map(([id, label, kind, action]) => {
          const pending = kind === 'op' && state.op === id && state.waiting;
          const shown = id === 'clear' ? (showC ? 'C' : 'AC') : label;
          const aria = id === 'clear' ? (showC ? 'Limpar' : 'Limpar tudo') : LABELS[id] || label;
          return (
            <motion.button
              key={id}
              ref={(el) => { keyRefs.current[id] = el; }}
              type="button"
              className={`ca-key is-${kind.split(' ').join(' is-')} ${pending ? 'is-pending' : ''}`}
              aria-label={aria}
              aria-pressed={kind === 'op' ? pending : undefined}
              whileTap={{ scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 600, damping: 30 }}
              onClick={() => dispatch(action || { type: 'digit', digit: id })}
            >
              {shown}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
