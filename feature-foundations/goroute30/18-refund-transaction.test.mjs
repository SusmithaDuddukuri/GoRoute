import test from "node:test";
import assert from "node:assert/strict";
import {feature,validateFeatureRecord,summarizeFeature} from "./18-refund-transaction.mjs";
const validRecord={refundId: "sample", bookingId: "sample", amount: 10, status: "sample"};
test("metadata",()=>{assert.equal(feature.id,"refund-transaction");assert.deepEqual(feature.requiredFields,["refundId", "bookingId", "amount", "status"]);});
test("accepts valid record",()=>{assert.equal(validateFeatureRecord(validRecord).valid,true);});
test("rejects invalid types",()=>{for(const v of [null,[],"invalid",42])assert.equal(validateFeatureRecord(v).valid,false);});
test("reports missing fields",()=>{assert.equal(validateFeatureRecord({}).errors.length,4);});
test("summarizes records",()=>{assert.deepEqual(summarizeFeature([validRecord,{}]),{feature:"refund-transaction",total:2,valid:1,invalid:1});});


test('createdAt edge cases',()=>{assert.equal(validateFeatureRecord({...validRecord,createdAt:'2026-01-15'}).valid,true);assert.equal(validateFeatureRecord({...validRecord,createdAt:'not-a-date'}).valid,false);assert.equal(validateFeatureRecord(validRecord).valid,true);});
