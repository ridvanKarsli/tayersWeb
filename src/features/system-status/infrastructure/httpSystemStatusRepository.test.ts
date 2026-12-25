import { stubApi } from "@/testing/fixtures";
import { describeFailure, describeSource } from "../ui/systemStatusText";
import { createHttpSystemStatusRepository } from "./httpSystemStatusRepository";

it("reads the status with its dates", async () => {
  const body = {
    schemaVersion: "18",
    dataLoaded: true,
    dataSources: [{ source: "osm", downloadedAt: "2026-09-01T00:00:00Z", license: "ODbL" }],
    checkedAt: "2026-10-30T12:00:00Z",
  };
  const repository = createHttpSystemStatusRepository(stubApi({ "/api/v1/system/status": body }));
  const result = await repository.fetchStatus();
  expect(result.ok && result.value.checkedAt).toEqual(new Date("2026-10-30T12:00:00Z"));
});

it("explains failures and keeps unknown source codes", () => {
  expect(describeFailure("unreachable")).toContain("ulaşılamıyor");
  expect(describeFailure("invalid-response")).toContain("beklenmeyen");
  expect(describeSource("yeni")).toBe("yeni");
});
