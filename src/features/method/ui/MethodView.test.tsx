import { render, screen } from "@testing-library/react";
import { riskRules, stubApi } from "@/testing/fixtures";
import { createHttpMethodRepository } from "../infrastructure/httpMethodRepository";
import { MethodView } from "./MethodView";

it("reads the rules and the data dates", async () => {
  const dates = {
    resultsAt: "2026-11-05T09:00:00Z",
    roadsAt: null,
    firesUntil: "2026-11-05",
    populationYear: 2025,
    registeredPlaces: 120,
  };
  const repository = createHttpMethodRepository(
    stubApi({ "/api/v1/risk-rules": riskRules(), "/api/v1/data-dates": dates }),
  );
  await expect(repository.loadRiskRules()).resolves.toEqual({ ok: true, value: riskRules() });
  const loaded = await repository.loadDataDates();
  expect(loaded.ok && loaded.value.resultsAt).toEqual(new Date(dates.resultsAt));
});

describe("MethodView", () => {
  it("explains thresholds with the engine's own numbers", () => {
    render(
      <MethodView
        rules={riskRules()}
        dates={{
          resultsAt: new Date("2026-11-05T09:00:00Z"),
          roadsAt: new Date("2026-11-04T09:00:00Z"),
          firesUntil: "2026-11-05",
          populationYear: 2025,
          registeredPlaces: 120,
        }}
        examined={100}
        siteUrl="https://ornek.org"
      />,
    );
    expect(screen.getByText(/en az 2 km uzakta, 500 m/)).toBeInTheDocument();
    expect(screen.getByText(/51–300 hane için en az 2/)).toBeInTheDocument();
    expect(screen.getByText(/5 Kasım 2026 tarihli hesap, https:\/\/ornek.org/)).toBeInTheDocument();
    expect(screen.getByText(/120 köy ve mahallenin 100 tanesi.*kalan 20 yer/)).toBeInTheDocument();
    expect(screen.getByText("2025 yılı")).toBeInTheDocument();
  });

  it("admits when data is not loaded yet", () => {
    const dates = {
      resultsAt: null,
      roadsAt: null,
      firesUntil: null,
      populationYear: null,
      registeredPlaces: null,
    };
    render(<MethodView rules={riskRules()} dates={dates} examined={0} siteUrl={null} />);
    expect(screen.getAllByText("henüz yüklenmedi")).toHaveLength(4);
  });
});
