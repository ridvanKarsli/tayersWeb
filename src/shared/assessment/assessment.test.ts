import { point, riskRules } from "@/testing/fixtures";
import { displayScore, exitBucket, exitCountText } from "./assessment";
import { riskPartRules } from "./riskRules";
import { describeExits, describeRisk, isHighRisk, settlementPath } from "./settlement";

describe("assessment vocabulary", () => {
  it("groups exit counts", () => {
    expect([null, 0, 1, 2, 3, 10].map(exitBucket)).toEqual(["none", "none", "1", "2", "3+", "3+"]);
  });

  it("never rounds a score up into the next class", () => {
    expect(displayScore(64.6)).toBe(64);
  });

  it("shows the counting limit as open-ended", () => {
    expect([9, 10].map(exitCountText)).toEqual(["9", "10+"]);
  });
});

describe("settlement texts", () => {
  it("describes exits and risk", () => {
    expect([null, 0, 1, 4].map(describeExits)).toEqual([
      "Çıkış sayısı hesaplanamadı",
      "Yol verisinde çıkış bulunamadı",
      "Tek bağımsız çıkış",
      "4 bağımsız çıkış",
    ]);
    expect(describeRisk(point())).toBe("Yüksek tahliye riski, 53/100");
    expect(
      describeRisk(point({ riskClass: null, riskScore: null, status: "NOT_EVALUATED" })),
    ).toContain("puan verilemedi");
    expect(isHighRisk(point({ riskClass: "Orta" }))).toBe(false);
    expect(settlementPath("mugla", point())).toBe("/yerlesim/mugla/datca/mesudiye");
  });
});

describe("riskPartRules", () => {
  it("derives names and limits from the rules; limits add up to the scale", () => {
    const parts = riskPartRules(riskRules());
    expect(parts.reduce((sum, { max }) => sum + max, 0)).toBe(100);
    expect(parts[0]?.hint).toContain("1 çıkışta 45");
  });
});
