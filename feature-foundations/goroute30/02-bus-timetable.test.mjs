import test from "node:test";
import assert from "node:assert/strict";
import { feature, validateFeatureRecord, summarizeFeature } from "./02-bus-timetable.mjs";

test("feature metadata is correct", () => {
  assert.equal(feature.id, "bus-timetable");
  assert.deepEqual(feature.requiredFields, ["routeId", "departureTime", "arrivalTime"]);
});

test("accepts a valid timetable record", () => {
  assert.equal(validateFeatureRecord({
    routeId: "R101",
    departureTime: "08:00",
    arrivalTime: "12:00"
  }).valid, true);
});

test("rejects invalid record types", () => {
  for (const value of [null, [], "route", 42]) {
    assert.equal(validateFeatureRecord(value).valid, false);
  }
});

test("reports all missing required fields", () => {
  const result = validateFeatureRecord({});
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 3);
});

test("rejects invalid optional amount and distance", () => {
  const base = { routeId: "R101", departureTime: "08:00", arrivalTime: "12:00" };
  assert.equal(validateFeatureRecord({ ...base, amount: -1 }).valid, false);
  assert.equal(validateFeatureRecord({ ...base, distanceKm: -1 }).valid, false);
});

test("rejects invalid creation date", () => {
  const base = { routeId: "R101", departureTime: "08:00", arrivalTime: "12:00" };
  assert.equal(validateFeatureRecord({ ...base, createdAt: "not-a-date" }).valid, false);
});

test("summarizes records accurately", () => {
  const result = summarizeFeature([
    { routeId: "R101", departureTime: "08:00", arrivalTime: "12:00" },
    {}
  ]);
  assert.deepEqual(result, {
    feature: "bus-timetable",
    total: 2,
    valid: 1,
    invalid: 1
  });
});
