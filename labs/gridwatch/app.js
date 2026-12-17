import {analyseTelemetry,generateSampleTelemetry,parseTelemetryCSV,exportAnomaliesCSV} from './core.mjs';
const $=selector=>document.querySelector(selector);
let source=generateSampleTelemetry(),result;
const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number.isFinite(value)?value:0);
const num=value=>Number(value).toFixed(1);
const notice=(message,error=false)=>{$('#notice').textContent=message;$('#notice').classList.toggle('error',error);};
const uniqueSites=rows=>[...new Set(rows.map(row=>String(row.site||'Unlabelled meter')))].sort();
function populateSites(){
 const select=$('#site-filter'),current=select.value,sites=uniqueSites(source);
 select.innerHTML='<option value="all">All meters / sites</option>'+sites.map(site=>'<option value="'+site.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'">'+site+'</option>').join('');
 select.value=sites.includes(current)?current:'all';
}
function currentRows(){const site=$('#site-filter').value;return site==='all'?source:source.filter(row=>String(row.site||'Unlabelled meter')===site);}
function quality(rows){
 const timestamps=rows.map(row=>Date.parse(row.timestamp)).filter(Number.isFinite).sort((a,b)=>a-b);
 const intervals=[];
 for(let index=1;index<timestamps.length;index++)intervals.push(timestamps[index]-timestamps[index-1]);
 const positiveIntervals=intervals.filter(value=>value>0);
 const sortedIntervals=[...positiveIntervals].sort((a,b)=>a-b);
 const typicalInterval=sortedIntervals.length?sortedIntervals[Math.floor(sortedIntervals.length/2)]:3600000;
 const gapCount=positiveIntervals.filter(value=>value>typicalInterval*1.5).length;
 const duplicateCount=intervals.filter(value=>value===0).length;
 const days=timestamps.length>1?(timestamps.at(-1)-timestamps[0])/86400000:0;
 $('#quality-coverage').textContent=rows.length+' readings · '+days.toFixed(1)+' days';
 $('#quality-gaps').textContent=gapCount+' interval gaps · '+duplicateCount+' duplicates';
 $('#quality-sites').textContent=uniqueSites(rows).length+' meter / site label(s)';
}
function refresh(){
 populateSites();
 const rows=currentRows(),rate=Math.max(0,Number($('#rate').value)||0),threshold=Number($('#threshold').value),windowSize=Number($('#window').value);
 if(rows.length<24){notice('This meter segment has fewer than 24 valid readings. Choose another meter or import more history.',true);return;}
 result=analyseTelemetry(rows,{threshold});const summary=result.summary;
 $('#total').textContent=num(summary.total)+' kWh';$('#anomalies').textContent=summary.anomalyCount;$('#excess').textContent=num(summary.excessKwh)+' kWh';$('#cost').textContent=money(summary.excessKwh*rate);
 $('#alert-count').textContent=summary.anomalyCount+' ALERTS';
 quality(rows);renderChart(result,windowSize);renderAlerts(result);renderForecast(result);renderHourProfile(result);renderScenario(result);
}
function renderChart(data,windowSize){
 const rows=data.rows.slice(-windowSize),forecast=data.forecast,values=[...rows.map(row=>row.value),...rows.map(row=>row.baseline),...forecast.map(row=>row.value),...forecast.map(row=>row.upper)];
 const min=Math.max(0,Math.min(...values)*.82),max=Math.max(...values)*1.12,range=max-min||1;
 const x=index=>40+index/(rows.length+23)*920,y=value=>315-(value-min)/range*270;
 const path=series=>series.map((row,index)=>(index?'L':'M')+x(index).toFixed(1)+' '+y(row.value).toFixed(1)).join(' ');
 const grid=Array.from({length:5},(_,index)=>{const value=min+range*index/4,py=y(value);return '<line x1="40" y1="'+py+'" x2="960" y2="'+py+'" stroke="#293149"/><text x="30" y="'+(py-6)+'" text-anchor="end" fill="#8290a8" font-size="10">'+value.toFixed(1)+'</text>';}).join('');
 const actual=path(rows),baseline=path(rows.map(row=>({value:row.baseline}))),forecastSeries=[{value:rows.at(-1).value},...forecast.map(row=>({value:row.value}))];
 const forecastPath=forecastSeries.map((row,index)=>(index?'L':'M')+x(rows.length-1+index)+' '+y(row.value)).join(' ');
 const upper=forecast.map((row,index)=>'L'+x(rows.length+index)+' '+y(row.upper)),lower=[...forecast].reverse().map((row,index)=>'L'+x(rows.length+forecast.length-1-index)+' '+y(row.lower));
 const band='M'+x(rows.length-1)+' '+y(rows.at(-1).value)+' '+upper.join(' ')+' '+lower.join(' ')+' Z';
 const points=rows.map((row,index)=>row.anomaly?'<circle class="chart-alert" data-index="'+(data.rows.length-rows.length+index)+'" cx="'+x(index)+'" cy="'+y(row.value)+'" r="5.2" fill="#ff8b84" stroke="#171a2b" stroke-width="2" tabindex="0"><title>'+new Date(row.time).toISOString()+' · '+row.value+' kWh · robust z '+row.robustZ.toFixed(2)+'</title></circle>':'').join('');
 $('#chart-grid').innerHTML=grid;
 $('#chart-lines').innerHTML='<path d="'+band+'" fill="#e4bb76" opacity=".09"/><path d="'+baseline+'" fill="none" stroke="#9b9bbd" stroke-width="2" stroke-dasharray="5 5"/><path d="'+actual+'" fill="none" stroke="#73d8c4" stroke-width="2.6" stroke-linejoin="round"/><path d="'+forecastPath+'" fill="none" stroke="#e4bb76" stroke-width="2.4" stroke-dasharray="7 6"/>'+points+'<line x1="'+x(rows.length-1)+'" y1="35" x2="'+x(rows.length-1)+'" y2="315" stroke="#e4bb76" stroke-dasharray="3 5" opacity=".45"/><text x="50" y="350" fill="#8290a8" font-size="10">'+new Date(rows[0].time).toLocaleDateString()+'</text><text x="510" y="350" fill="#8290a8" font-size="10" text-anchor="middle">HISTORICAL READINGS</text><text x="950" y="350" fill="#e4bb76" font-size="10" text-anchor="end">+24H OUTLOOK</text>';
 $('#chart-range').textContent=rows.length+' readings · '+new Date(rows[0].time).toLocaleString()+' → '+new Date(rows.at(-1).time).toLocaleString();
 $('#chart-lines').querySelectorAll('.chart-alert').forEach(point=>{point.addEventListener('click',()=>showInterval(Number(point.dataset.index)));point.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showInterval(Number(point.dataset.index));}});});
}
function renderAlerts(data){
 const rows=data.anomalies.slice(0,20);$('#no-alerts').hidden=rows.length>0;
 $('#alert-rows').innerHTML=rows.map(row=>{const index=data.rows.indexOf(row);return '<tr tabindex="0" data-index="'+index+'"><td>'+new Date(row.time).toLocaleString()+'</td><td>'+row.value.toFixed(2)+' kWh</td><td>'+row.baseline.toFixed(2)+' kWh</td><td class="z-score">'+row.robustZ.toFixed(2)+'</td><td class="excess">+'+row.excess.toFixed(2)+'</td></tr>';}).join('');
 $('#alert-rows').querySelectorAll('tr').forEach(row=>row.addEventListener('click',()=>showInterval(Number(row.dataset.index))));
}
function renderForecast(data){
 const total=data.forecast.reduce((sum,row)=>sum+row.value,0);$('#forecast-total').textContent=num(total)+' kWh';
 const max=Math.max(...data.forecast.map(row=>row.value),1);
 $('#forecast-bars').innerHTML=data.forecast.filter((row,index)=>index%2===0).map(row=>'<div class="forecast-item"><span>'+String(row.hour).padStart(2,'0')+':00</span><div><i style="width:'+row.value/max*100+'%"></i></div><b>'+row.value.toFixed(1)+'</b></div>').join('');
}
function renderHourProfile(data){
 const max=Math.max(...data.profile.map(row=>row.baseline),1);
 $('#hour-profile').innerHTML=data.profile.map(row=>'<button class="hour-cell" data-hour="'+row.hour+'" title="'+String(row.hour).padStart(2,'0')+':00 baseline '+row.baseline.toFixed(2)+'"><span>'+String(row.hour).padStart(2,'0')+'</span><i style="height:'+Math.max(4,row.baseline/max*100)+'%"></i></button>').join('');
 $('#hour-profile').querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>inspectHour(data,Number(button.dataset.hour))));
}
function inspectHour(data,hour){
 const rows=data.rows.filter(row=>new Date(row.time).getUTCHours()===hour),base=data.profile[hour],anomalies=rows.filter(row=>row.anomaly).length;
 $('#hour-detail').textContent=String(hour).padStart(2,'0')+':00 UTC · '+rows.length+' readings · median '+base.baseline.toFixed(2)+' kWh · '+anomalies+' flagged intervals.';
}
function renderScenario(data){
 const target=Number($('#target-reduction').value),rate=Math.max(0,Number($('#rate').value)||0),days=Math.max(1,(data.rows.at(-1).time-data.rows[0].time)/86400000);
 const potential=data.summary.excessKwh*target/100;
 $('#target-label').textContent=target+'%';$('#scenario-kwh').textContent=num(potential)+' kWh';
 $('#scenario-value').textContent=money(potential*rate);$('#scenario-annual').textContent=money(potential*rate/days*365);
}
function showInterval(index){
 const row=result?.rows[index];if(!row)return;
 $('#interval-detail').hidden=false;$('#interval-title').textContent=new Date(row.time).toLocaleString()+' · '+(row.site||'Meter');
 $('#interval-actual').textContent=row.value.toFixed(2)+' kWh';$('#interval-baseline').textContent=row.baseline.toFixed(2)+' kWh';
 $('#interval-z').textContent=row.robustZ.toFixed(2);$('#interval-excess').textContent=row.excess.toFixed(2)+' kWh';
 $('#interval-advice').textContent=row.anomaly?(row.value>=row.baseline?'Usage is materially above its hour-of-day baseline. Check equipment schedules, HVAC operation or concurrent loads before assigning a cause.':'Usage is materially below its baseline. Check meter health, occupancy or planned shutdowns.'):'This interval is within the selected robust threshold. Compare neighbouring readings and site context before taking action.';
 $('#interval-detail').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('#sample').addEventListener('click',()=>{source=generateSampleTelemetry();refresh();notice('Loaded 336 synthetic hourly readings across 14 days. Four injected spikes demonstrate anomaly review; no real facility data is represented.');});
$('#file').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{source=parseTelemetryCSV(await file.text());$('#site-filter').value='all';refresh();notice('Imported '+source.length+' valid readings from '+file.name+'. Meter labels are retained; processing stayed in this browser.');}catch(error){notice(error.message,true);}finally{event.target.value='';}});
$('#rate').addEventListener('input',()=>{refresh();});$('#threshold').addEventListener('change',refresh);$('#window').addEventListener('change',()=>{if(result)renderChart(result,Number($('#window').value));});
$('#site-filter').addEventListener('change',refresh);$('#target-reduction').addEventListener('input',()=>{if(result)renderScenario(result);});
$('#export-csv').addEventListener('click',()=>{download(new Blob([exportAnomaliesCSV(result)],{type:'text/csv;charset=utf-8'}),'gridwatch-anomalies.csv');notice('Anomaly intervals exported to CSV.');});
$('#export-json').addEventListener('click',()=>{const report={generated_at:new Date().toISOString(),product:'GridWatch',method:'Hour-of-day median profile with modified z-score using median absolute deviation',site_filter:$('#site-filter').value,threshold:Number($('#threshold').value),rate_inr_per_kwh:Number($('#rate').value),summary:result.summary,profile:result.profile,forecast:result.forecast,anomalies:result.anomalies};download(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'gridwatch-analysis.json');notice('Analysis report exported.');});
$('#close-interval').addEventListener('click',()=>$('#interval-detail').hidden=true);
refresh();

const heroArt=$('.hero-art');
if(heroArt && matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 heroArt.addEventListener('pointermove',event=>{const r=heroArt.getBoundingClientRect(),x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;heroArt.style.setProperty('--pointer-x',(x*100)+'%');heroArt.style.setProperty('--pointer-y',(y*100)+'%');heroArt.style.transform='perspective(1100px) rotateX('+((.5-y)*5)+'deg) rotateY('+((x-.5)*7)+'deg)';});
 heroArt.addEventListener('pointerleave',()=>{heroArt.style.transform='';heroArt.style.setProperty('--pointer-x','50%');heroArt.style.setProperty('--pointer-y','50%');});
}
