export interface FeedbackCounts {
  solved: number;
  unsolved: number;
  unrated: number;
}

function safeDivide(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

export function evaluationRate(counts: FeedbackCounts): number {
  return safeDivide(
    counts.solved + counts.unsolved,
    counts.solved + counts.unsolved + counts.unrated,
  );
}

export function evaluatedResolutionRate(counts: FeedbackCounts): number {
  return safeDivide(counts.solved, counts.solved + counts.unsolved);
}

export function conservativeResolutionRate(counts: FeedbackCounts): number {
  return safeDivide(counts.solved, counts.solved + counts.unsolved + counts.unrated);
}

export function averageConfirmedResolutionSeconds(values: number[]): number {
  return safeDivide(
    values.reduce((sum, value) => sum + value, 0),
    values.length,
  );
}

export function medianConfirmedResolutionSeconds(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}
