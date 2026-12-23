import test from "node:test";
import assert from "node:assert/strict";
import { feature, validateFeatureRecord, summarizeFeature } from "./01-bus-route-search.mjs";

test("feature metadata is correct", () => {
  assert.equal(feature.id, "bus-route-search");
  assert.deepEqual(feature.requiredFields, ["origin", "destination", "travelDate"]);
});

test("accepts a valid bus route search", () => {
  assert.equal(validateFeatureRecord({
    origin: "Hyderabad",
    destination: "Vijayawada",
    travelDate: "2026-12-24"
  }).valid, true);
});

test("rejects invalid record types", () => {
  for (const value of [null, [], "route", 42]) {
    assert.equal(validateFeatureRecord(value).valid, false);
  }
});

test("reports missing required fields", () => {
  const result = validateFeatureRecord({});
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 3);
});

test("rejects invalid optional amount and distance", () => {
  const base = { origin: "A", destination: "B", travelDate: "2026-12-24" };
  assert.equal(validateFeatureRecord({ ...base, amount: -1 }).valid, false);
  assert.equal(validateFeatureRecord({ ...base, distanceKm: -1 }).valid, false);
});

test("rejects invalid creation date", () => {
  const base = { origin: "A", destination: "B", travelDate: "2026-12-24" };
  assert.equal(validateFeatureRecord({ ...base, createdAt: "not-a-date" }).valid, false);
});

test("summarizes valid and invalid records", () => {
  const result = summarizeFeature([
    { origin: "A", destination: "B", travelDate: "2026-12-24" },
    {}
  ]);
  assert.deepEqual(result, {
    feature: "bus-route-search",
    total: 2,
    valid: 1,
    invalid: 1
  });
});
