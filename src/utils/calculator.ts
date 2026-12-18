import type { EvaluationResult, ScoreFieldKey } from '../types';

export const DEFAULT_INPUTS = {
  base: 68,
  bonus: 7,
  pass: 80,
} as const;

export const MAX_HISTORY = 5;

export const FIELD_LABELS: Record<ScoreFieldKey, string> = {
  base: '기본 점수',
  bonus: '가산점',
  pass: '합격 기준 점수',
};

export function cleanNumber(num: number): number {
  return Math.round((num + Number.EPSILON) * 10000) / 10000;
}

export function formatScore(num: number): string {
  const cleaned = cleanNumber(num);
  return String(cleaned);
}

export interface ValidationOutcome {
  valid: boolean;
  invalidFields: string[];
  fieldErrors: Partial<Record<ScoreFieldKey, string>>;
  values: Partial<Record<ScoreFieldKey, number>>;
}

export function validateScoreInputs(
  inputs: Record<ScoreFieldKey, string>,
  badInputs?: Partial<Record<ScoreFieldKey, boolean>>
): ValidationOutcome {
  const keys: ScoreFieldKey[] = ['base', 'bonus', 'pass'];
  const invalidFields: string[] = [];
  const fieldErrors: Partial<Record<ScoreFieldKey, string>> = {};
  const values: Partial<Record<ScoreFieldKey, number>> = {};

  for (const key of keys) {
    const label = FIELD_LABELS[key];
    const raw = inputs[key].trim();
    const hasBadInput = Boolean(badInputs?.[key]);

    if (raw === '' || hasBadInput) {
      fieldErrors[key] = `${label}: 값을 확인해 주세요 (빈칸이거나 숫자가 아닙니다).`;
      invalidFields.push(label);
      continue;
    }

    const val = Number(raw);
    if (Number.isNaN(val) || !Number.isFinite(val) || val < 0) {
      fieldErrors[key] = `${label}: 값을 확인해 주세요 (0 이상의 값을 입력해야 합니다).`;
      invalidFields.push(label);
      continue;
    }

    values[key] = cleanNumber(val);
  }

  return {
    valid: invalidFields.length === 0,
    invalidFields,
    fieldErrors,
    values,
  };
}

export function evaluateScores(
  base: number,
  bonus: number,
  pass: number
): EvaluationResult {
  const total = cleanNumber(base + bonus);
  const supplementMin = cleanNumber(pass - 10);

  if (total >= pass) {
    return {
      base,
      bonus,
      pass,
      total,
      supplementMin,
      status: 'pass',
      verdict: '합격',
      tagText: '기준 점수 달성',
      deficit: 0,
    };
  }

  if (total >= supplementMin) {
    return {
      base,
      bonus,
      pass,
      total,
      supplementMin,
      status: 'supplement',
      verdict: '보충 시험',
      tagText: '기준 - 10 이상',
      deficit: cleanNumber(pass - total),
    };
  }

  return {
    base,
    bonus,
    pass,
    total,
    supplementMin,
    status: 'fail',
    verdict: '불합격',
    tagText: '기준 - 10 미만',
    deficit: cleanNumber(pass - total),
  };
}
