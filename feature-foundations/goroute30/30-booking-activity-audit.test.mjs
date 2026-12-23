import test from "node:test";
import assert from "node:assert/strict";
import {
  feature,
  validateFeatureRecord,
  summarizeFeature
} from "./30-booking-activity-audit.mjs";

const validRecord = {
  eventId: "evt-001",
  bookingId: "book-001",
  eventType: "booking-created",
  createdAt: "2026-12-23T10:00:00.000Z",
  amount: 250,
  distanceKm: 12
};

test("feature metadata exposes the expected identity", () => {
  assert.equal(feature.id, "booking-activity-audit");
  assert.deepEqual(feature.requiredFields, [
    "eventId", "bookingId", "eventType", "createdAt"
  ]);
});

test("accepts a valid activity record", () => {
  assert.deepEqual(validateFeatureRecord(validRecord), {
    valid: true,
    errors: []
  });
});

test("rejects null, arrays and primitive records", () => {
  for (const value of [null, [], "event", 42]) {
    assert.equal(validateFeatureRecord(value).valid, false);
  }
});

test("reports every missing required field", () => {
  const result = validateFeatureRecord({});
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 4);
});

test("rejects negative and non-finite amounts", () => {
  for (const amount of [-1, NaN, Infinity]) {
    const result = validateFeatureRecord({ ...validRecord, amount });
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.startsWith("amount")));
  }
});

test("rejects negative and non-finite distances", () => {
  for (const distanceKm of [-1, NaN, Infinity]) {
    const result = validateFeatureRecord({ ...validRecord, distanceKm });
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.startsWith("distanceKm")));
  }
});

test("rejects invalid creation dates", () => {
  const result = validateFeatureRecord({
    ...validRecord,
    createdAt: "not-a-date"
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes("createdAt")));
});

test("summarizes valid and invalid records accurately", () => {
  const summary = summarizeFeature([
    validRecord,
    { ...validRecord, amount: -5 },
    null
  ]);

  assert.deepEqual(summary, {
    feature: feature.id,
    total: 3,
    valid: 1,
    invalid: 2
  });
});

test("summarizes non-array input as an empty collection", () => {
  assert.deepEqual(summarizeFeature(null), {
    feature: feature.id,
    total: 0,
    valid: 0,
    invalid: 0
  });
});

