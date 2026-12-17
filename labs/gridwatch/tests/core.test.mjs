import test from 'node:test';import assert from 'node:assert/strict';import {analyseTelemetry,generateSampleTelemetry,parseTelemetryCSV,exportAnomaliesCSV} from '../core.mjs';
test('sample telemetry is deterministic and contains 336 hourly readings',()=>{const a=generateSampleTelemetry(),b=generateSampleTelemetry();assert.equal(a.length,336);assert.deepEqual(a,b);});
test('seasonal baseline detects injected consumption spikes',()=>{const result=analyseTelemetry(generateSampleTelemetry());assert.ok(result.summary.anomalyCount>=3);assert.ok(result.anomalies.some(row=>row.value>12));});
test('next-day forecast contains 24 non-negative values',()=>{const result=analyseTelemetry(generateSampleTelemetry());assert.equal(result.forecast.length,24);assert.ok(result.forecast.every(row=>row.value>=0&&row.lower>=0&&row.upper>=row.value));});
test('higher alert threshold cannot create more anomalies',()=>{const rows=generateSampleTelemetry();const sensitive=analyseTelemetry(rows,{threshold:3}),strict=analyseTelemetry(rows,{threshold:4.5});assert.ok(sensitive.summary.anomalyCount>=strict.summary.anomalyCount);});
test('CSV parser accepts valid readings and sorts timestamps',()=>{
 const records=Array.from({length:24},(_,index)=>`${new Date(Date.UTC(2026,0,1,index)).toISOString()},${(2+index/10).toFixed(2)},North`);
 const rows=parseTelemetryCSV(['timestamp,value,site',...records.reverse()].join('\n'));
 assert.equal(rows.length,24);
 assert.ok(Date.parse(rows[0].timestamp)<Date.parse(rows[1].timestamp));
});
test('CSV parser rejects missing required columns and short histories',()=>{assert.throws(()=>parseTelemetryCSV('date,usage\n2026-01-01,4'),/timestamp and value/);assert.throws(()=>parseTelemetryCSV('timestamp,value\n2026-01-01T00:00:00Z,4'),/24 valid readings/);});
test('anomaly export contains explainable score fields',()=>{const result=analyseTelemetry(generateSampleTelemetry());const csv=exportAnomaliesCSV(result);assert.match(csv,/seasonal_baseline_kwh,robust_z,excess_kwh/);});
