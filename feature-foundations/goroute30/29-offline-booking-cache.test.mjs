import test from "node:test";
import assert from "node:assert/strict";
import {feature,validateFeatureRecord,summarizeFeature} from "./29-offline-booking-cache.mjs";
const validRecord={cacheId: "sample", bookingIds: ["booking-1"], updatedAt: "sample"};
test("metadata",()=>{assert.equal(feature.id,"offline-booking-cache");assert.deepEqual(feature.requiredFields,["cacheId", "bookingIds", "updatedAt"]);});
test("accepts valid record",()=>{assert.equal(validateFeatureRecord(validRecord).valid,true);});
test("rejects invalid types",()=>{for(const v of [null,[],"invalid",42])assert.equal(validateFeatureRecord(v).valid,false);});
test("reports missing fields",()=>{assert.equal(validateFeatureRecord({}).errors.length,3);});
test("summarizes records",()=>{assert.deepEqual(summarizeFeature([validRecord,{}]),{feature:"offline-booking-cache",total:2,valid:1,invalid:1});});

test('createdAt edge cases',()=>{assert.equal(validateFeatureRecord({...validRecord,createdAt:'2026-01-15'}).valid,true);assert.equal(validateFeatureRecord({...validRecord,createdAt:'not-a-date'}).valid,false);assert.equal(validateFeatureRecord(validRecord).valid,true);});
