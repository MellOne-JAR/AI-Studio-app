export type ScoreFieldKey = 'base' | 'bonus' | 'pass';

export type VerdictStatus = 'pass' | 'supplement' | 'fail';

export type AppMode = 'example' | 'calculated' | 'empty' | 'error';

export interface EvaluationResult {
  base: number;
  bonus: number;
  pass: number;
  total: number;
  supplementMin: number;
  status: VerdictStatus;
  verdict: string;
  tagText: string;
  deficit: number;
}

export interface PersistedAppState {
  base: string;
  bonus: string;
  pass: string;
  mode: AppMode;
  history: EvaluationResult[];
}
