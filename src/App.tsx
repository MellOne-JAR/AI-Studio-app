import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ScoreMeter } from './components/ScoreMeter';
import type { AppMode, EvaluationResult, PersistedAppState, ScoreFieldKey } from './types';
import {
  DEFAULT_INPUTS,
  MAX_HISTORY,
  evaluateScores,
  formatScore,
  validateScoreInputs,
} from './utils/calculator';

const STORAGE_KEY = 'pass_score_calculator_a_state_v1';

function createInitialState(): PersistedAppState {
  const fallback: PersistedAppState = {
    base: String(DEFAULT_INPUTS.base),
    bonus: String(DEFAULT_INPUTS.bonus),
    pass: String(DEFAULT_INPUTS.pass),
    mode: 'example',
    history: [],
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<PersistedAppState>;
    if (!saved || typeof saved !== 'object') return fallback;

    const mode: AppMode =
      saved.mode === 'example' ||
      saved.mode === 'calculated' ||
      saved.mode === 'empty' ||
      saved.mode === 'error'
        ? saved.mode
        : 'example';

    return {
      base: typeof saved.base === 'string' ? saved.base : fallback.base,
      bonus: typeof saved.bonus === 'string' ? saved.bonus : fallback.bonus,
      pass: typeof saved.pass === 'string' ? saved.pass : fallback.pass,
      mode,
      history: Array.isArray(saved.history) ? saved.history.slice(0, MAX_HISTORY) : [],
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [initialState] = useState<PersistedAppState>(() => createInitialState());
  const [base, setBase] = useState<string>(initialState.base);
  const [bonus, setBonus] = useState<string>(initialState.bonus);
  const [pass, setPass] = useState<string>(initialState.pass);
  const [mode, setMode] = useState<AppMode>(initialState.mode);
  const [history, setHistory] = useState<EvaluationResult[]>(initialState.history);

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ScoreFieldKey, string>>>({});
  const [invalidFields, setInvalidFields] = useState<string[]>(() => {
    if (initialState.mode !== 'error') return [];
    const check = validateScoreInputs({
      base: initialState.base,
      bonus: initialState.bonus,
      pass: initialState.pass,
    });
    return check.invalidFields;
  });

  const [activeResult, setActiveResult] = useState<EvaluationResult | null>(() => {
    if (initialState.mode === 'empty' || initialState.mode === 'error') {
      return null;
    }
    const check = validateScoreInputs({
      base: initialState.base,
      bonus: initialState.bonus,
      pass: initialState.pass,
    });
    if (!check.valid) return null;
    return evaluateScores(
      check.values.base ?? 0,
      check.values.bonus ?? 0,
      check.values.pass ?? 0
    );
  });

  const baseInputRef = useRef<HTMLInputElement>(null);
  const bonusInputRef = useRef<HTMLInputElement>(null);
  const passInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialState.mode === 'error') {
      const check = validateScoreInputs({
        base: initialState.base,
        bonus: initialState.bonus,
        pass: initialState.pass,
      });
      setFieldErrors(check.fieldErrors);
      setInvalidFields(check.invalidFields);
    }
  }, [initialState]);

  useEffect(() => {
    try {
      const nextState: PersistedAppState = {
        base,
        bonus,
        pass,
        mode,
        history,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage write errors gracefully
    }
  }, [base, bonus, pass, mode, history]);

  const handleFieldChange = (key: ScoreFieldKey, value: string) => {
    if (key === 'base') setBase(value);
    if (key === 'bonus') setBonus(value);
    if (key === 'pass') setPass(value);

    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const check = validateScoreInputs(
      { base, bonus, pass },
      {
        base: Boolean(baseInputRef.current?.validity?.badInput),
        bonus: Boolean(bonusInputRef.current?.validity?.badInput),
        pass: Boolean(passInputRef.current?.validity?.badInput),
      }
    );

    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setInvalidFields(check.invalidFields);
      setMode('error');
      setActiveResult(null);
      return;
    }

    setFieldErrors({});
    setInvalidFields([]);

    const result = evaluateScores(
      check.values.base ?? 0,
      check.values.bonus ?? 0,
      check.values.pass ?? 0
    );

    setMode('calculated');
    setActiveResult(result);

    setHistory((prev) => {
      const last = prev[0];
      const isDuplicate =
        last &&
        last.base === result.base &&
        last.bonus === result.bonus &&
        last.pass === result.pass;
      if (isDuplicate) return prev;
      return [result, ...prev].slice(0, MAX_HISTORY);
    });
  };

  const handleReset = () => {
    setFieldErrors({});
    setInvalidFields([]);
    setBase('');
    setBonus('');
    setPass('');
    setMode('empty');
    setActiveResult(null);
    baseInputRef.current?.focus();
  };

  const applyPreset = (presetBase: number, presetBonus: number, presetPass: number) => {
    setFieldErrors({});
    setInvalidFields([]);
    setBase(String(presetBase));
    setBonus(String(presetBonus));
    setPass(String(presetPass));

    const result = evaluateScores(presetBase, presetBonus, presetPass);
    setMode('calculated');
    setActiveResult(result);
  };

  const handleRestoreHistory = (entry: EvaluationResult) => {
    applyPreset(entry.base, entry.bonus, entry.pass);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const showErrorBanner = mode === 'error';
  const showEmptyState = mode === 'empty' || (!showErrorBanner && !activeResult);
  const showResultPanel = !showErrorBanner && !showEmptyState && activeResult !== null;

  return (
    <div className="page-grid">
      {/* Top Title Row: Exact App Title + Creator Credit on the right */}
      <header className="index-header">
        <h1 className="app-title">합격 점수 계산기 (A형)</h1>
        <span className="creator-credit">제작자: 안지승</span>
      </header>

      <div className="page-intro">
        <p className="page-intro-text">
          기본 점수, 가산점, 합격 기준 점수를 입력하면 총점을 계산하고{' '}
          <strong>합격</strong>·<strong>보충 시험</strong>·<strong>불합격</strong> 여부와 부족 점수를 안내합니다.
        </p>
        <span className="formula-pill">총점 = 기본 점수 + 가산점</span>
      </div>

      <main className="workspace-grid">
        {/* Left Column: Inputs */}
        <section aria-labelledby="input-section-heading">
          <div className="section-title-row">
            <span className="step-badge" aria-hidden="true">
              1
            </span>
            <h2 id="input-section-heading" className="section-heading">
              점수 입력
            </h2>
          </div>

          <form id="score-form" className="input-stack" noValidate onSubmit={handleFormSubmit}>
            <div className={`field-group ${fieldErrors.base ? 'is-invalid' : ''}`} id="group-base">
              <label className="field-label" htmlFor="base-score">
                <span>기본 점수</span>
                <span className="field-unit">0 이상 숫자</span>
              </label>
              <p className="field-hint" id="hint-base">
                시험에서 취득한 기본 점수를 입력하세요.
              </p>
              {fieldErrors.base && (
                <p className="field-error-msg" id="err-base">
                  {fieldErrors.base}
                </p>
              )}
              <input
                ref={baseInputRef}
                id="base-score"
                className="score-input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={base}
                aria-invalid={fieldErrors.base ? 'true' : undefined}
                aria-describedby="hint-base err-base"
                onChange={(e) => handleFieldChange('base', e.target.value)}
              />
            </div>

            <div className={`field-group ${fieldErrors.bonus ? 'is-invalid' : ''}`} id="group-bonus">
              <label className="field-label" htmlFor="bonus-score">
                <span>가산점</span>
                <span className="field-unit">0 이상 숫자</span>
              </label>
              <p className="field-hint" id="hint-bonus">
                추가로 부여되는 가산점을 입력하세요.
              </p>
              {fieldErrors.bonus && (
                <p className="field-error-msg" id="err-bonus">
                  {fieldErrors.bonus}
                </p>
              )}
              <input
                ref={bonusInputRef}
                id="bonus-score"
                className="score-input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={bonus}
                aria-invalid={fieldErrors.bonus ? 'true' : undefined}
                aria-describedby="hint-bonus err-bonus"
                onChange={(e) => handleFieldChange('bonus', e.target.value)}
              />
            </div>

            <div className={`field-group ${fieldErrors.pass ? 'is-invalid' : ''}`} id="group-pass">
              <label className="field-label" htmlFor="pass-score">
                <span>합격 기준 점수</span>
                <span className="field-unit">0 이상 숫자</span>
              </label>
              <p className="field-hint" id="hint-pass">
                합격에 필요한 기준 점수를 입력하세요.
              </p>
              {fieldErrors.pass && (
                <p className="field-error-msg" id="err-pass">
                  {fieldErrors.pass}
                </p>
              )}
              <input
                ref={passInputRef}
                id="pass-score"
                className="score-input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={pass}
                aria-invalid={fieldErrors.pass ? 'true' : undefined}
                aria-describedby="hint-pass err-pass"
                onChange={(e) => handleFieldChange('pass', e.target.value)}
              />
            </div>

            <div className="action-row">
              <button type="submit" id="calc-btn" className="button">
                계산하기
              </button>
              <button
                type="button"
                id="reset-btn"
                className="button button--secondary"
                onClick={handleReset}
              >
                초기화
              </button>
            </div>
          </form>

          <div className="preset-section">
            <p className="preset-label">예시 점수로 빠르게 확인하기</p>
            <div className="preset-row">
              <button
                type="button"
                className="button button--secondary button--compact"
                onClick={() => applyPreset(78, 7, 80)}
              >
                합격 예시 (78+7 / 기준 80)
              </button>
              <button
                type="button"
                className="button button--secondary button--compact"
                onClick={() => applyPreset(68, 7, 80)}
              >
                보충 시험 예시 (68+7 / 기준 80)
              </button>
              <button
                type="button"
                className="button button--secondary button--compact"
                onClick={() => applyPreset(55, 5, 80)}
              >
                불합격 예시 (55+5 / 기준 80)
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Result & Threshold Breakdown */}
        <section aria-labelledby="result-section-heading">
          <div className="section-title-row">
            <span className="step-badge" aria-hidden="true">
              2
            </span>
            <h2 id="result-section-heading" className="section-heading">
              계산 결과 및 판정
            </h2>
          </div>

          <div className="output-wrapper" aria-live="polite">
            {/* Validation Error Panel */}
            {showErrorBanner && (
              <div id="error-banner" className="error-summary" role="alert">
                <p className="error-summary-title">값을 확인해 주세요</p>
                <p className="error-summary-desc" id="error-summary-detail">
                  {invalidFields.length > 0 ? invalidFields.join(', ') : '입력값'} 항목이 비어 있거나
                  음수입니다. 0 이상의 숫자를 입력한 뒤 ‘계산하기’를 눌러 주세요.
                </p>
              </div>
            )}

            {/* Empty State Panel */}
            {showEmptyState && (
              <div id="empty-state" className="empty-state-panel">
                <p className="empty-state-title">입력값이 비어 있습니다</p>
                <p className="empty-state-text">
                  왼쪽 입력칸에 ‘기본 점수’, ‘가산점’, ‘합격 기준 점수’를 입력하고{' '}
                  <strong>계산하기</strong> 버튼을 눌러 주세요.
                </p>
              </div>
            )}

            {/* Calculated Result Panel */}
            {showResultPanel && activeResult && (
              <div id="result-panel" className="result-section">
                {mode === 'example' && (
                  <p id="result-context-note" className="result-context-note">
                    참고 예시 값으로 계산된 결과입니다. 점수를 입력한 뒤 ‘계산하기’를 누르면 바로
                    반영됩니다.
                  </p>
                )}

                <div className="figures-grid">
                  <div className="inset-card" id="card-total">
                    <p className="figure-label">총점</p>
                    <p className="figure-value" id="total-score-display">
                      {formatScore(activeResult.total)}점
                    </p>
                    <p className="figure-caption" id="total-formula-display">
                      기본 점수 {formatScore(activeResult.base)} + 가산점{' '}
                      {formatScore(activeResult.bonus)}
                    </p>
                  </div>

                  <div className="inset-card" id="card-verdict" data-status={activeResult.status}>
                    <p className="figure-label">판정</p>
                    <div className="verdict-row">
                      <p className="figure-value" id="verdict-display">
                        {activeResult.verdict}
                      </p>
                      <span
                        className="status-tag"
                        id="verdict-tag"
                        data-status={activeResult.status}
                      >
                        {activeResult.tagText}
                      </span>
                    </div>
                    <p className="figure-caption" id="verdict-caption">
                      합격 기준 점수 {formatScore(activeResult.pass)}점 기준
                    </p>
                  </div>
                </div>

                {/* Deficit Guidance (Shown only when NOT 합격) */}
                {activeResult.status !== 'pass' && (
                  <div
                    className="deficit-callout"
                    id="deficit-callout"
                    data-status={activeResult.status}
                  >
                    <p className="deficit-primary" id="deficit-display">
                      합격까지 {formatScore(activeResult.deficit)}점 부족
                    </p>
                    <p className="deficit-math" id="deficit-math">
                      부족 점수 = 합격 기준 점수({formatScore(activeResult.pass)}) − 총점(
                      {formatScore(activeResult.total)})
                    </p>
                  </div>
                )}

                {/* Visual Score Meter */}
                <div className="meter-block">
                  <p className="meter-heading">점수 구간 및 합격 기준선</p>
                  <p className="meter-subtitle" id="meter-subtitle">
                    총점 {formatScore(activeResult.total)}점이 불합격·보충 시험·합격 구간 중 어디에
                    해당하는지 보여 줍니다.
                  </p>
                  <ScoreMeter result={activeResult} />
                </div>

                {/* Decision Rules Table */}
                <div className="rules-table-wrap">
                  <h3 className="sub-heading">판정 기준 적용 내역</h3>
                  <table className="ruled-table">
                    <thead>
                      <tr>
                        <th scope="col">판정</th>
                        <th scope="col">점수 조건</th>
                        <th scope="col" className="num-col">
                          현재 기준 범위
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        id="rule-row-pass"
                        className={activeResult.status === 'pass' ? 'is-matched' : ''}
                      >
                        <td>합격</td>
                        <td>총점 ≥ 합격 기준 점수</td>
                        <td className="num-col" id="range-pass">
                          {formatScore(activeResult.pass)}점 이상
                        </td>
                      </tr>
                      <tr
                        id="rule-row-supplement"
                        className={activeResult.status === 'supplement' ? 'is-matched' : ''}
                      >
                        <td>보충 시험</td>
                        <td>기준 점수 − 10 ≤ 총점 &lt; 기준 점수</td>
                        <td className="num-col" id="range-supplement">
                          {formatScore(activeResult.supplementMin)}점 ~{' '}
                          {formatScore(activeResult.pass)}점 미만
                        </td>
                      </tr>
                      <tr
                        id="rule-row-fail"
                        className={activeResult.status === 'fail' ? 'is-matched' : ''}
                      >
                        <td>불합격</td>
                        <td>총점 &lt; 기준 점수 − 10</td>
                        <td className="num-col" id="range-fail">
                          {formatScore(activeResult.supplementMin)}점 미만
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Calculation History */}
      <section className="history-section" aria-labelledby="history-heading">
        <div className="history-header">
          <h2 id="history-heading" className="sub-heading history-heading-title">
            최근 계산 기록
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              id="clear-history-btn"
              className="button button--secondary button--compact"
              onClick={handleClearHistory}
            >
              기록 비우기
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p id="history-empty" className="history-empty">
            ‘계산하기’를 누른 결과가 여기에 최대 5건까지 저장됩니다.
          </p>
        ) : (
          <div id="history-table-wrap" className="history-table-scroll">
            <table className="ruled-table">
              <thead>
                <tr>
                  <th scope="col" className="num-col">
                    기본 점수
                  </th>
                  <th scope="col" className="num-col">
                    가산점
                  </th>
                  <th scope="col" className="num-col">
                    합격 기준
                  </th>
                  <th scope="col" className="num-col">
                    총점
                  </th>
                  <th scope="col">판정 및 부족분</th>
                  <th scope="col" className="num-col">
                    불러오기
                  </th>
                </tr>
              </thead>
              <tbody id="history-tbody">
                {history.map((entry, idx) => {
                  const deficitText =
                    entry.status === 'pass'
                      ? ''
                      : ` · 합격까지 ${formatScore(entry.deficit)}점 부족`;
                  return (
                    <tr key={`${entry.base}-${entry.bonus}-${entry.pass}-${idx}`}>
                      <td className="num-col">{formatScore(entry.base)}</td>
                      <td className="num-col">{formatScore(entry.bonus)}</td>
                      <td className="num-col">{formatScore(entry.pass)}</td>
                      <td className="num-col">
                        <strong>{formatScore(entry.total)}점</strong>
                      </td>
                      <td>
                        <span className="status-tag" data-status={entry.status}>
                          {entry.verdict}
                        </span>
                        {deficitText}
                      </td>
                      <td className="num-col">
                        <button
                          type="button"
                          className="history-load-btn"
                          onClick={() => handleRestoreHistory(entry)}
                        >
                          적용
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="app-footer">
        <span>합격 점수 계산기 (A형) · 입력 검증 및 판정 규칙 준수</span>
        <span>제작자: 안지승</span>
      </footer>
    </div>
  );
}
