import test from "node:test";
import assert from "node:assert/strict";
import { feature, validateFeatureRecord, summarizeFeature } from "./04-seat-reservation.mjs";

const validRecord = { bookingId: "sample", seatIds: "sample", reservedAt: "sample" };

test("metadata and required fields", () => {
  assert.equal(feature.id, "seat-reservation");
  assert.deepEqual(feature.requiredFields, ["bookingId", "seatIds", "reservedAt"]);
});
test("accepts a valid record", () => {
  assert.equal(validateFeatureRecord(validRecord).valid, true);
});
test("rejects invalid record types", () => {
  for (const value of [null, [], "invalid", 42]) assert.equal(validateFeatureRecord(value).valid, false);
});
test("reports missing required fields", () => {
  assert.equal(validateFeatureRecord({}).errors.length, 3);
});
test("rejects negative amount and distance", () => {
  assert.equal(validateFeatureRecord({ ...validRecord, amount: -1 }).valid, false);
  assert.equal(validateFeatureRecord({ ...validRecord, distanceKm: -1 }).valid, false);
});
test("rejects invalid creation date", () => {
  assert.equal(validateFeatureRecord({ ...validRecord, createdAt: "not-a-date" }).valid, false);
});
test("summarizes records", () => {
  assert.deepEqual(summarizeFeature([validRecord, {}]), {
    feature: "seat-reservation", total: 2, valid: 1, invalid: 1
  });
});
