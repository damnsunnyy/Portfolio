import {analyseTelemetry,generateSampleTelemetry,parseTelemetryCSV,exportAnomaliesCSV} from './core.mjs';
const $=selector=>document.querySelector(selector);let source=generateSampleTelemetry(),result;const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);const num=value=>Number(value).toFixed(1);const notice=(message,error=false)=>{$('#notice').textContent=message;$('#notice').classList.toggle('error',error);};
function refresh(){
 const rate=Math.max(0,Number($('#rate').value)||0),threshold=Number($('#threshold').value),windowSize=Number($('#window').value);
 result=analyseTelemetry(source,{threshold});
 const summary=result.summary;
 $('#total').textContent=`${num(summary.total)} kWh`;$('#anomalies').textContent=summary.anomalyCount;$('#excess').textContent=`${num(summary.excessKwh)} kWh`;$('#cost').textContent=money(summary.excessKwh*rate);
 $('#alert-count').textContent=`${summary.anomalyCount} ALERTS`;
 renderChart(result,windowSize);renderAlerts(result);renderForecast(result);
}
function renderChart(data,windowSize){
 const rows=data.rows.slice(-windowSize),forecast=data.forecast;
 const values=[...rows.map(row=>row.value),...rows.map(row=>row.baseline),...forecast.map(row=>row.value)];
 const min=Math.max(0,Math.min(...values)*.82),max=Math.max(...values)*1.12,range=max-min||1;
 const x=index=>40+index/(rows.length+23)*920,y=value=>315-(value-min)/range*270;
 const path=series=>series.map((row,index)=>`${index?'L':'M'}${x(index).toFixed(1)} ${y(row.value).toFixed(1)}`).join(' ');
 const grid=Array.from({length:5},(_,index)=>{const value=min+(range*index/4),py=y(value);return `<line x1="40" y1="${py}" x2="960" y2="${py}" stroke="#293149" stroke-width="1"/><text x="30" y="${py-6}" text-anchor="end" fill="#8290a8" font-size="10">${value.toFixed(1)}</text>`;}).join('');
 const actual=path(rows),baseline=path(rows.map(row=>({value:row.baseline})));
 const forecastSeries=[{value:rows.at(-1).value},...forecast.map(row=>({value:row.value}))];
 const forecastPath=forecastSeries.map((row,index)=>`${index?'L':'M'}${x(rows.length-1+index)} ${y(row.value)}`).join(' ');
 const points=rows.map((row,index)=>row.anomaly?`<circle cx="${x(index)}" cy="${y(row.value)}" r="5.2" fill="#ff8b84" stroke="#171a2b" stroke-width="2"><title>${new Date(row.time).toISOString()} · ${row.value} kWh · robust z ${row.robustZ.toFixed(2)}</title></circle>`: '').join('');
 $('#chart-grid').innerHTML=grid;
 $('#chart-lines').innerHTML=`<path d="${baseline}" fill="none" stroke="#9b9bbd" stroke-width="2" stroke-dasharray="5 5" opacity=".8"/><path d="${actual}" fill="none" stroke="#73d8c4" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="${forecastPath}" fill="none" stroke="#e4bb76" stroke-width="2.4" stroke-dasharray="7 6"/>${points}<line x1="${x(rows.length-1)}" y1="35" x2="${x(rows.length-1)}" y2="315" stroke="#e4bb76" stroke-dasharray="3 5" opacity=".45"/><text x="50" y="350" fill="#8290a8" font-size="10">${new Date(rows[0].time).toLocaleDateString()}</text><text x="510" y="350" fill="#8290a8" font-size="10" text-anchor="middle">HISTORICAL READINGS</text><text x="950" y="350" fill="#e4bb76" font-size="10" text-anchor="end">+24H OUTLOOK</text>`;
 $('#chart-range').textContent=`${rows.length} readings · ${new Date(rows[0].time).toLocaleString()} → ${new Date(rows.at(-1).time).toLocaleString()}`;
}
function renderAlerts(data){
 const rows=data.anomalies.slice(0,12);$('#no-alerts').hidden=rows.length>0;
 $('#alert-rows').innerHTML=rows.map(row=>`<tr><td>${new Date(row.time).toLocaleString()}</td><td>${row.value.toFixed(2)} kWh</td><td>${row.baseline.toFixed(2)} kWh</td><td class="z-score">${row.robustZ.toFixed(2)}</td><td class="excess">+${row.excess.toFixed(2)}</td></tr>`).join('');
}
function renderForecast(data){
 const total=data.forecast.reduce((sum,row)=>sum+row.value,0);$('#forecast-total').textContent=`${num(total)} kWh`;
 const max=Math.max(...data.forecast.map(row=>row.value),1);
 $('#forecast-bars').innerHTML=data.forecast.filter((row,index)=>index%2===0).map(row=>`<div class="forecast-item"><span>${String(row.hour).padStart(2,'0')}:00</span><div><i style="width:${row.value/max*100}%"></i></div><b>${row.value.toFixed(1)}</b></div>`).join('');
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
$('#sample').addEventListener('click',()=>{source=generateSampleTelemetry();refresh();notice('Loaded 336 synthetic hourly readings across 14 days. Four injected spikes demonstrate anomaly review; no real facility data is represented.');});
$('#file').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{source=parseTelemetryCSV(await file.text());refresh();notice(`Imported ${source.length} valid readings from ${file.name}. Processing stayed in this browser.`);}catch(error){notice(error.message,true);}finally{event.target.value='';}});
$('#rate').addEventListener('input',refresh);$('#threshold').addEventListener('change',refresh);$('#window').addEventListener('change',refresh);
$('#export-csv').addEventListener('click',()=>{download(new Blob([exportAnomaliesCSV(result)],{type:'text/csv;charset=utf-8'}),'gridwatch-anomalies.csv');notice('Anomaly intervals exported to CSV.');});
$('#export-json').addEventListener('click',()=>{const report={generated_at:new Date().toISOString(),product:'GridWatch',method:'Hour-of-day median profile with modified z-score using median absolute deviation',threshold:Number($('#threshold').value),rate_inr_per_kwh:Number($('#rate').value),summary:result.summary,forecast:result.forecast,anomalies:result.anomalies};download(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'gridwatch-analysis.json');notice('Analysis report exported.');});
refresh();
