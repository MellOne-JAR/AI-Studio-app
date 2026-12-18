import type { EvaluationResult } from '../types';
import { formatScore } from '../utils/calculator';

interface ScoreMeterProps {
  result: EvaluationResult;
}

export function ScoreMeter({ result }: ScoreMeterProps) {
  const supMin = Math.max(0, result.supplementMin);
  const passLine = result.pass;
  const maxScale = Math.max(passLine * 1.25, result.total * 1.15, passLine + 20, 100);

  const toX = (val: number) => {
    const clamped = Math.max(0, Math.min(val, maxScale));
    return 24 + (clamped / maxScale) * 552;
  };

  const xStart = toX(0);
  const xSup = toX(supMin);
  const xPass = toX(passLine);
  const xEnd = toX(maxScale);
  const xTotal = toX(result.total);

  const failWidth = Math.max(0, xSup - xStart);
  const supWidth = Math.max(0, xPass - xSup);
  const passWidth = Math.max(0, xEnd - xPass);

  const markerColor =
    result.status === 'pass'
      ? 'var(--positive)'
      : result.status === 'supplement'
        ? 'var(--warning)'
        : 'var(--error)';

  const totalLabel = `총점 ${formatScore(result.total)}`;
  const clampedLabelX = Math.max(56, Math.min(xTotal, 544));
  const supLabel = formatScore(result.supplementMin);

  return (
    <div className="meter-container">
      <svg
        className="meter-svg"
        viewBox="0 0 600 124"
        role="img"
        aria-label={`총점 ${formatScore(result.total)}점, 합격 기준 ${formatScore(passLine)}점 구간 막대`}
      >
        <rect x={clampedLabelX - 44} y="4" width="88" height="24" fill={markerColor} />
        <text
          x={clampedLabelX}
          y="20"
          textAnchor="middle"
          fill="var(--on-primary)"
          fontSize="12"
          fontWeight="700"
          fontFamily="var(--font-label)"
        >
          {totalLabel}
        </text>
        <line x1={xTotal} y1="28" x2={xTotal} y2="74" stroke={markerColor} strokeWidth="3" />

        <rect x={xStart} y="42" width={failWidth} height="24" fill="var(--error-container)" />
        <rect x={xSup} y="42" width={supWidth} height="24" fill="var(--warning-container)" />
        <rect x={xPass} y="42" width={passWidth} height="24" fill="var(--positive-container)" />

        <rect
          x={xStart}
          y="42"
          width={xEnd - xStart}
          height="24"
          fill="none"
          stroke="var(--on-surface)"
          strokeWidth="1.5"
        />

        {result.supplementMin > 0 && (
          <line
            x1={xSup}
            y1="38"
            x2={xSup}
            y2="74"
            stroke="var(--on-surface)"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
        )}
        <line x1={xPass} y1="36" x2={xPass} y2="76" stroke="var(--on-surface)" strokeWidth="2" />

        <text
          x={xStart}
          y="92"
          textAnchor="start"
          fill="var(--on-surface-variant)"
          fontSize="11"
          fontWeight="600"
          fontFamily="var(--font-label)"
        >
          0
        </text>
        {result.supplementMin > 0 && xSup - xStart > 48 && xPass - xSup > 42 && (
          <text
            x={xSup}
            y="92"
            textAnchor="middle"
            fill="var(--on-surface)"
            fontSize="11"
            fontWeight="700"
            fontFamily="var(--font-label)"
          >
            보충 {supLabel}
          </text>
        )}
        <text
          x={Math.min(xPass, 560)}
          y="92"
          textAnchor="middle"
          fill="var(--on-surface)"
          fontSize="12"
          fontWeight="800"
          fontFamily="var(--font-label)"
        >
          기준 {formatScore(passLine)}
        </text>

        <text
          x={xStart}
          y="114"
          textAnchor="start"
          fill="var(--on-error-container)"
          fontSize="11"
          fontWeight="700"
          fontFamily="var(--font-label)"
        >
          불합격
        </text>
        {supWidth > 44 && (
          <text
            x={xSup + supWidth / 2}
            y="114"
            textAnchor="middle"
            fill="var(--on-warning-container)"
            fontSize="11"
            fontWeight="700"
            fontFamily="var(--font-label)"
          >
            보충 시험
          </text>
        )}
        <text
          x={xEnd}
          y="114"
          textAnchor="end"
          fill="var(--on-positive-container)"
          fontSize="11"
          fontWeight="700"
          fontFamily="var(--font-label)"
        >
          합격
        </text>
      </svg>
    </div>
  );
}
