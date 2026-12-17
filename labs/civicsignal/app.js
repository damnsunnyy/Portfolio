import { trainClassifier, evaluateClassifier, analyseIssues, makeSampleIssues, parseCSV, exportCSV } from './core.mjs';

const $ = (selector) => document.querySelector(selector);
const model = trainClassifier();
const validation = evaluateClassifier();
let sourceRows = makeSampleIssues();
let analysed = analyseIssues(sourceRows, model);
let selectedId = null;
const selectedIds = new Set();
const CASE_KEY = 'civicsignal.case-workflow.v1';
let caseStore = {};
try { caseStore = JSON.parse(localStorage.getItem(CASE_KEY) || '{}'); } catch { caseStore = {}; }
const caseFor = id => caseStore[id] || {};
sourceRows = sourceRows.map(row => ({ ...row, ...caseFor(row.id) }));
function persistCase(id, patch) { caseStore[id] = { ...caseFor(id), ...patch, updatedAt: new Date().toISOString() }; try { localStorage.setItem(CASE_KEY, JSON.stringify(caseStore)); } catch { notice('Browser storage is unavailable. Export your case report to preserve updates.', true); } }
function updateCaseStatus(id, status) { const row = sourceRows.find(item => item.id === id); if (!row) return; row.status = status; persistCase(id, { status }); }
const categories = ['Roads','Water','Sanitation','Drainage','Streetlights','Noise'];
const esc = (value) => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const notice = (message,error=false) => { $('#notice').textContent=message;$('#notice').classList.toggle('error',error); };
const isResolved = issue => /resolved|closed|completed/i.test(issue.status);
const fmt = value => Number.isFinite(value)?value.toFixed(1):'—';
function refresh() {
  analysed=analyseIssues(sourceRows,model);
  const open=analysed.filter(issue=>!isResolved(issue));
  const high=analysed.filter(issue=>issue.priority.score>=70&&!isResolved(issue));
  const duplicateIds=new Set(analysed.filter(issue=>issue.duplicate).map(issue=>issue.id));
  $('#metric-total').textContent=analysed.length;
  $('#metric-open').textContent=open.length;
  $('#metric-risk').textContent=high.length;
  $('#metric-duplicates').textContent=duplicateIds.size;
  $('#model-accuracy').textContent=`${Math.round(validation.macroF1*100)}%`;
  $('#model-note').textContent=`Macro F1 ${(validation.macroF1*100).toFixed(1)}% · accuracy ${(validation.accuracy*100).toFixed(1)}% · ${validation.samples} held-out examples. Tiny illustrative training set; not a production benchmark.`;
  renderCategories();renderMap();renderRows();
}
function renderCategories(){
  const counts=Object.fromEntries(categories.map(category=>[category,analysed.filter(issue=>issue.prediction.category===category).length]));
  const max=Math.max(1,...Object.values(counts));
  $('#category-bars').innerHTML=categories.map(category=>`<div class="category-row"><span>${category}</span><div class="bar-track"><div class="bar-fill" style="width:${counts[category]/max*100}%"></div></div><b>${counts[category]}</b></div>`).join('');
  const select=$('#category-filter'),current=select.value;
  select.innerHTML='<option value="all">All categories</option>'+categories.map(category=>`<option value="${category}">${category}</option>`).join('');
  select.value=categories.includes(current)?current:'all';
}
function renderMap(){
  const points=analysed.filter(issue=>Number.isFinite(issue.latitude)&&Number.isFinite(issue.longitude));
  if(!points.length){$('#map-points').innerHTML='';$('#map-summary').textContent='No valid coordinates in imported data';return;}
  const lats=points.map(p=>p.latitude),lons=points.map(p=>p.longitude);
  const minLat=Math.min(...lats),maxLat=Math.max(...lats),minLon=Math.min(...lons),maxLon=Math.max(...lons);
  const x=lon=>40+(lon-minLon)/(maxLon-minLon||1)*560,y=lat=>320-(lat-minLat)/(maxLat-minLat||1)*280;
  $('#map-points').innerHTML=points.map(issue=>`<circle class="map-point" data-id="${esc(issue.id)}" cx="${x(issue.longitude)}" cy="${y(issue.latitude)}" r="${issue.priority.score>=70?8:5}" fill="${isResolved(issue)?'#d4b477':'#76d7b1'}" opacity="${isResolved(issue)?.58:.9}"><title>${esc(issue.title)} · ${issue.priority.score}/100</title></circle>`).join('');
  $('#map-points').querySelectorAll('circle').forEach(circle=>circle.addEventListener('click',()=>showDetail(circle.dataset.id)));
  $('#map-summary').textContent=`${points.length} / ${analysed.length} reports have valid coordinates`;
}
function filteredRows(){
  const query=$('#search').value.trim().toLowerCase(),category=$('#category-filter').value,status=$('#status-filter').value,sort=$('#sort-filter').value;
  const rows=analysed.filter(issue=>{
    const matches=[issue.id,issue.title,issue.description,issue.ward].join(' ').toLowerCase().includes(query);
    return matches&&(category==='all'||issue.prediction.category===category)&&(status==='all'||(status==='resolved'?isResolved(issue):!isResolved(issue)));
  });
  if(sort==='newest')rows.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
  if(sort==='oldest')rows.sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
  if(sort==='risk')rows.sort((a,b)=>b.priority.score-a.priority.score);
  return rows;
}
function renderRows(){
  const rows=filteredRows();$('#queue-count').textContent=`${rows.length} RECORDS`;$('#result-count').textContent=`Showing ${rows.length} of ${analysed.length} reports`;
  $('#empty-state').hidden=rows.length>0;
  $('#issue-rows').innerHTML=rows.map(issue=>{
    const riskClass=issue.priority.score>=85?'critical':issue.priority.score>=70?'high':'';
    const age=Math.max(0,Math.floor((Date.now()-Date.parse(issue.created_at))/86400000));
    return `<tr tabindex="0" data-id="${esc(issue.id)}"><td class="check-cell"><input class="row-select" type="checkbox" data-id="${esc(issue.id)}" aria-label="Select ${esc(issue.id)}" ${selectedIds.has(issue.id)?'checked':''}></td><td><strong>${esc(issue.title)}</strong><small>${esc(issue.id)} · ${esc(issue.ward)}</small></td><td>${esc(issue.prediction.category)} <span class="confidence">${Math.round(issue.prediction.confidence*100)}%</span></td><td><span class="pill ${isResolved(issue)?'resolved':''}">${esc(issue.status)}</span></td><td>${age}d</td><td><span class="risk ${riskClass}">${issue.priority.score}/100</span></td></tr>`;
  }).join('');
  $('#issue-rows').querySelectorAll('tr').forEach(row=>{
    row.addEventListener('click',event=>{if(!event.target.closest('input'))showDetail(row.dataset.id);});
    row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showDetail(row.dataset.id);}});
  });
  const visibleIds = rows.map(row=>row.id);
  $('#select-visible').checked = visibleIds.length>0 && visibleIds.every(id=>selectedIds.has(id));
  $('#selection-count').textContent = `${selectedIds.size} selected`;
  $('#apply-bulk').disabled = selectedIds.size===0;
  $('#export-selected').disabled = selectedIds.size===0;
}
function showDetail(id){
  const issue=analysed.find(item=>item.id===id);if(!issue)return;selectedId=id;
  $('#detail-panel').hidden=false;$('#detail-title').textContent=issue.title;$('#detail-category').textContent=`${issue.prediction.category} · ${Math.round(issue.prediction.confidence*100)}% confidence`;
  $('#detail-description').textContent=issue.description;$('#detail-confidence').textContent=`${(issue.prediction.confidence*100).toFixed(1)}% model confidence`;
  $('#detail-score').textContent=`${issue.priority.score} / 100`;$('#detail-duplicates').textContent=issue.duplicate?`${issue.duplicate.size} candidate reports in cluster ${issue.duplicate.cluster}`:'No likely duplicate found';
  $('#detail-id').textContent=issue.id;
  const saved=caseFor(id);$('#detail-status').value=saved.status||issue.status;$('#detail-owner').value=saved.owner||'';$('#detail-note').value=saved.note||'';
  $('#detail-reasons').innerHTML=issue.priority.components.map(item=>`<li>${esc(item.label)}: <strong>${item.value.toFixed(1)} points</strong></li>`).join('');
  $('#detail-panel').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
}
function loadRows(rows,label){
  if(!rows.length)throw new Error('No usable rows were found in this file.');
  if(rows.length>5000)throw new Error('Please import 5,000 rows or fewer for responsive browser analysis.');
  sourceRows=rows.map(row=>({...row,...caseFor(row.id)}));selectedIds.clear();selectedId=null;$('#detail-panel').hidden=true;refresh();notice(label);
}
$('#load-sample').addEventListener('click',()=>{loadRows(makeSampleIssues(),'Loaded 30 synthetic civic reports. These are illustrative records, not real municipal complaints.');});
$('#csv-file').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{const rows=parseCSV(await file.text());loadRows(rows,`Imported ${rows.length} records from ${file.name}. Processing happened locally in this browser.`);}
  catch(error){notice(error.message,true);}finally{event.target.value='';}
});
$('#export-csv').addEventListener('click',()=>{
  const blob=new Blob([exportCSV(analysed)],{type:'text/csv;charset=utf-8'});
  downloadBlob(blob,'civicsignal-priority-queue.csv');
  notice('Ranked analysis exported as CSV. Review the file before sharing.');
});
$('#export-report').addEventListener('click',()=>{
  const report={generated_at:new Date().toISOString(),product:'CivicSignal',model:{type:'Multinomial Naive Bayes',holdout_macro_f1:validation.macroF1,holdout_accuracy:validation.accuracy,holdout_examples:validation.samples,training_data:'Bundled illustrative labelled examples'},methodology:{duplicates:'Jaccard token overlap + geographic proximity + five-day window; candidate matches require human review',priority:'Severity + ageing + repeat reports + unresolved status; transparent heuristic, not a calibrated probability'},summary:{total:analysed.length,open:analysed.filter(issue=>!isResolved(issue)).length,high_priority:analysed.filter(issue=>issue.priority.score>=70&&!isResolved(issue)).length},issues:analysed};
  const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'});downloadBlob(blob,'civicsignal-analysis.json');notice('Analysis report exported. Review the file before sharing; it may contain imported text.');
});
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
$('#close-detail').addEventListener('click',()=>{$('#detail-panel').hidden=true;selectedId=null;});
$('#issue-rows').addEventListener('change',event=>{const checkbox=event.target.closest('.row-select');if(!checkbox)return;if(checkbox.checked)selectedIds.add(checkbox.dataset.id);else selectedIds.delete(checkbox.dataset.id);renderRows();});
$('#select-visible').addEventListener('change',event=>{for(const row of filteredRows())event.target.checked?selectedIds.add(row.id):selectedIds.delete(row.id);renderRows();});
$('#apply-bulk').addEventListener('click',()=>{const status=$('#bulk-status').value;for(const id of selectedIds)updateCaseStatus(id,status);selectedIds.clear();refresh();notice(`Updated selected cases to ${status}. Changes are stored locally.`);});
$('#export-selected').addEventListener('click',()=>{const rows=analysed.filter(issue=>selectedIds.has(issue.id));downloadBlob(new Blob([exportCSV(rows)],{type:'text/csv;charset=utf-8'}),'civicsignal-selected-cases.csv');notice(`Exported ${rows.length} selected cases.`);});
$('#save-case').addEventListener('click',()=>{if(!selectedId)return;const status=$('#detail-status').value;updateCaseStatus(selectedId,status);persistCase(selectedId,{owner:$('#detail-owner').value.trim(),note:$('#detail-note').value.trim()});refresh();showDetail(selectedId);notice(`Case ${selectedId} updated. This record remains in this browser.`);});
['search','category-filter','status-filter','sort-filter'].forEach(id=>$('#'+id).addEventListener(id==='search'?'input':'change',renderRows));
$('#issue-rows').addEventListener('click',event=>{if(event.target.closest('.row-select'))return;const row=event.target.closest('tr[data-id]');if(row)showDetail(row.dataset.id);});
refresh();

const heroVisual=$('.hero-visual');
if(heroVisual && matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 heroVisual.addEventListener('pointermove',event=>{const r=heroVisual.getBoundingClientRect(),x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;heroVisual.style.setProperty('--pointer-x',(x*100)+'%');heroVisual.style.setProperty('--pointer-y',(y*100)+'%');heroVisual.style.transform='perspective(1100px) rotateX('+((.5-y)*5)+'deg) rotateY('+((x-.5)*7)+'deg)';});
 heroVisual.addEventListener('pointerleave',()=>{heroVisual.style.transform='';heroVisual.style.setProperty('--pointer-x','50%');heroVisual.style.setProperty('--pointer-y','50%');});
}
