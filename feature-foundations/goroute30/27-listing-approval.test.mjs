import test from "node:test";
import assert from "node:assert/strict";
import {feature,validateFeatureRecord,summarizeFeature} from "./27-listing-approval.mjs";
const validRecord={listingId: "sample", reviewStatus: "sample", reviewedAt: "sample"};
test("metadata",()=>{assert.equal(feature.id,"listing-approval");assert.deepEqual(feature.requiredFields,["listingId", "reviewStatus", "reviewedAt"]);});
test("accepts valid record",()=>{assert.equal(validateFeatureRecord(validRecord).valid,true);});
test("rejects invalid types",()=>{for(const v of [null,[],"invalid",42])assert.equal(validateFeatureRecord(v).valid,false);});
test("reports missing fields",()=>{assert.equal(validateFeatureRecord({}).errors.length,3);});
test("summarizes records",()=>{assert.deepEqual(summarizeFeature([validRecord,{}]),{feature:"listing-approval",total:2,valid:1,invalid:1});});

test('createdAt edge cases',()=>{assert.equal(validateFeatureRecord({...validRecord,createdAt:'2026-01-15'}).valid,true);assert.equal(validateFeatureRecord({...validRecord,createdAt:'not-a-date'}).valid,false);assert.equal(validateFeatureRecord(validRecord).valid,true);});
