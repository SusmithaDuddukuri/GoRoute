import test from "node:test";
import assert from "node:assert/strict";
import {feature,validateFeatureRecord,summarizeFeature} from "./11-cab-vehicle-listing.mjs";
const validRecord={vehicleId: "sample", category: "sample", registrationNumber: "sample"};
test("metadata",()=>{assert.equal(feature.id,"cab-vehicle-listing");assert.deepEqual(feature.requiredFields,["vehicleId", "category", "registrationNumber"]);});
test("accepts valid record",()=>{assert.equal(validateFeatureRecord(validRecord).valid,true);});
test("rejects invalid types",()=>{for(const v of [null,[],"invalid",42])assert.equal(validateFeatureRecord(v).valid,false);});
test("reports missing fields",()=>{assert.equal(validateFeatureRecord({}).errors.length,3);});
test("summarizes records",()=>{assert.deepEqual(summarizeFeature([validRecord,{}]),{feature:"cab-vehicle-listing",total:2,valid:1,invalid:1});});

test('createdAt edge cases',()=>{assert.equal(validateFeatureRecord({...validRecord,createdAt:'2026-01-15'}).valid,true);assert.equal(validateFeatureRecord({...validRecord,createdAt:'not-a-date'}).valid,false);assert.equal(validateFeatureRecord(validRecord).valid,true);});
