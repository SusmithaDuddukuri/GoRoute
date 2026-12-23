import test from "node:test";
import assert from "node:assert/strict";
import {feature,validateFeatureRecord,summarizeFeature} from "./24-travel-passenger-details.mjs";
const validRecord={bookingId: "sample", passengerName: "sample", age: 25};
test("metadata",()=>{assert.equal(feature.id,"travel-passenger-details");assert.deepEqual(feature.requiredFields,["bookingId", "passengerName", "age"]);});
test("accepts valid record",()=>{assert.equal(validateFeatureRecord(validRecord).valid,true);});
test("rejects invalid types",()=>{for(const v of [null,[],"invalid",42])assert.equal(validateFeatureRecord(v).valid,false);});
test("reports missing fields",()=>{assert.equal(validateFeatureRecord({}).errors.length,3);});
test("summarizes records",()=>{assert.deepEqual(summarizeFeature([validRecord,{}]),{feature:"travel-passenger-details",total:2,valid:1,invalid:1});});

test('createdAt edge cases',()=>{assert.equal(validateFeatureRecord({...validRecord,createdAt:'2026-01-15'}).valid,true);assert.equal(validateFeatureRecord({...validRecord,createdAt:'not-a-date'}).valid,false);assert.equal(validateFeatureRecord(validRecord).valid,true);});
