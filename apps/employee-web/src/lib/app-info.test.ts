import { describe, expect, it } from "vitest";
import { financeTopics } from "./app-info";

describe("employee application", () => {
  it("shows the six frozen finance topics", () => {
    expect(financeTopics).toHaveLength(6);
    expect(financeTopics).toContain("合同结算");
  });
});
