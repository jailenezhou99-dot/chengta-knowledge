import { describe, expect, it } from "vitest";
import {
  averageConfirmedResolutionSeconds,
  conservativeResolutionRate,
  evaluatedResolutionRate,
  evaluationRate,
} from "./index";

describe("analytics formulas", () => {
  const counts = { solved: 6, unsolved: 2, unrated: 2 };

  it("calculates evaluation rate", () => expect(evaluationRate(counts)).toBe(0.8));
  it("calculates evaluated resolution rate", () =>
    expect(evaluatedResolutionRate(counts)).toBe(0.75));
  it("calculates conservative resolution rate", () =>
    expect(conservativeResolutionRate(counts)).toBe(0.6));
  it("handles empty confirmed times", () => expect(averageConfirmedResolutionSeconds([])).toBe(0));
});
