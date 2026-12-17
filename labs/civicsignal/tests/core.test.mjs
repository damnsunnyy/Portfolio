import test from 'node:test';
import assert from 'node:assert/strict';
import {trainClassifier,predictCategory,evaluateClassifier,haversineKm,findDuplicateClusters,scorePriority,parseCSV,exportCSV,analyseIssues,makeSampleIssues} from '../core.mjs';

test('classifier learns the six labelled civic issue classes',()=>{
  const model=trainClassifier();
  assert.equal(predictCategory(model,'deep pothole broken asphalt road surface').category,'Roads');
  assert.equal(predictCategory(model,'sewage overflow blocked storm drain').category,'Drainage');
  assert.equal(predictCategory(model,'street light outage dark lane lamp').category,'Streetlights');
});
test('holdout evaluation returns finite bounded metrics',()=>{
  const result=evaluateClassifier();
  assert.ok(result.samples>0);
  assert.ok(result.macroF1>=0&&result.macroF1<=1);
  assert.ok(result.accuracy>=0&&result.accuracy<=1);
});
test('haversine distance is zero for the same coordinate',()=>{
  assert.equal(haversineKm({latitude:18,longitude:73},{latitude:18,longitude:73}),0);
});
test('duplicate detector groups textually and spatially similar reports',()=>{
  const issues=[{id:'a',title:'Large pothole road',description:'deep broken asphalt pothole',latitude:18,longitude:73,created_at:'2026-01-01'},{id:'b',title:'Road potholes',description:'broken asphalt deep pothole',latitude:18.0005,longitude:73.0005,created_at:'2026-01-02'},{id:'c',title:'No water supply',description:'dry taps no water',latitude:18.1,longitude:73.1,created_at:'2026-01-02'}];
  const result=findDuplicateClusters(issues);
  assert.deepEqual(result.clusters,[['a','b']]);
});
test('priority score is bounded and resolved reports do not receive open-status points',()=>{
  const open=scorePriority({title:'Dangerous sewage overflow',description:'urgent',status:'Open',severity:'critical',created_at:'2026-01-01'},3,Date.parse('2026-01-10'));
  const closed=scorePriority({title:'Dangerous sewage overflow',description:'urgent',status:'Resolved',severity:'critical',created_at:'2026-01-01'},3,Date.parse('2026-01-10'));
  assert.ok(open.score<=100&&open.score>=0);
  assert.ok(open.score>closed.score);
});
test('CSV parser handles quoted commas, escaped quotes and newlines',()=>{
  const rows=parseCSV('id,description,ward\na,"pipe burst, urgent","North"\nb,"said ""help""\nagain","South"');
  assert.equal(rows.length,2);
  assert.equal(rows[0].description,'pipe burst, urgent');
  assert.equal(rows[1].description,'said "help"\nagain');
});
test('CSV parser rejects missing description field',()=>{
  assert.throws(()=>parseCSV('id,title\n1,hello'),/description/);
});
test('analysis assigns stable ids and finite scores to sample records',()=>{
  const result=analyseIssues(makeSampleIssues());
  assert.equal(result.length,30);
  assert.ok(result.every(issue=>issue.id&&issue.prediction.category&&issue.priority.score>=0&&issue.priority.score<=100));
});
test('CSV export includes predictions and priority scores',()=>{
  const rows=analyseIssues(makeSampleIssues());
  const csv=exportCSV(rows);
  assert.match(csv,/category,confidence/);
  assert.match(csv,/priority_score/);
});
