const median = values => {const sorted=[...values].filter(Number.isFinite).sort((a,b)=>a-b);if(!sorted.length)return 0;const mid=Math.floor(sorted.length/2);return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;};
const mad = values => {const center=median(values);return median(values.map(value=>Math.abs(value-center)));};
const hourOf = timestamp => new Date(timestamp).getUTCHours();
export function parseTelemetryCSV(text){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(quoted){if(c==='"'&&n==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}else if(c==='"')quoted=true;else if(c===','){row.push(field);field='';}else if(c==='\n'){row.push(field);rows.push(row);row=[];field='';}else if(c!=='\r')field+=c;}
 if(field.length||row.length){row.push(field);rows.push(row);}
 if(!rows.length)return [];
 const headers=rows.shift().map(value=>value.trim().toLowerCase());
 if(!headers.includes('timestamp')||!headers.includes('value'))throw new Error('CSV must contain timestamp and value columns.');
 const parsed=rows.filter(values=>values.some(value=>value.trim())).map(values=>Object.fromEntries(headers.map((header,index)=>[header,values[index]??''])));
 const valid=parsed.filter(row=>Number.isFinite(Date.parse(row.timestamp))&&Number.isFinite(Number(row.value))&&row.value!==''&&Number(row.value)>=0).map(row=>{const unit=String(row.unit||'kWh').trim().toLowerCase(),factor=unit==='wh'?.001:unit==='kwh'?1:unit==='mwh'?1000:NaN;if(!Number.isFinite(factor))throw new Error('Unsupported energy unit: '+unit+'. Use Wh, kWh or MWh.');return {timestamp:new Date(row.timestamp).toISOString(),value:Number(row.value)*factor,site:row.site??'',unit:'kWh'};}).sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp));
 if(valid.length<24)throw new Error('Import at least 24 valid readings for a meaningful hourly profile.');
 return valid;
}
export function analyseTelemetry(input,{threshold=3.5}={}){
 const rows=input.map(row=>({timestamp:new Date(row.timestamp).toISOString(),time:Date.parse(row.timestamp),value:Number(row.value),site:String(row.site??''),unit:String(row.unit??'kWh')})).filter(row=>Number.isFinite(row.time)&&Number.isFinite(row.value)&&row.value>=0).sort((a,b)=>a.time-b.time);
 if(rows.length<24)throw new Error('At least 24 valid readings are required.');
 const buckets=Array.from({length:24},()=>[]);
 for(const row of rows)buckets[hourOf(row.time)].push(row.value);
 const profile=buckets.map((values,index)=>({hour:index,baseline:median(values),spread:1.4826*mad(values),count:values.length}));
 const residuals=rows.map(row=>row.value-profile[hourOf(row.time)].baseline);
 const globalSpread=1.4826*mad(residuals);
 const analysed=rows.map(row=>{
  const hour=hourOf(row.time),base=profile[hour],residual=row.value-base.baseline;
  const scale=Math.max(base.spread,globalSpread*.18,Math.max(.02,base.baseline*.015));
  const robustZ=scale>0?0.6745*residual/scale:0;
  const anomaly=Math.abs(robustZ)>=threshold;
  return {...row,baseline:base.baseline,spread:base.spread,robustZ,anomaly,excess:Math.max(0,residual)};
 });
 const recent=analysed.slice(-72),n=recent.length;
 const meanX=(n-1)/2,meanY=recent.reduce((sum,row)=>sum+(row.value-row.baseline),0)/(n||1);
 const denominator=recent.reduce((sum,_,index)=>sum+(index-meanX)**2,0);
 const slope=denominator?recent.reduce((sum,row,index)=>sum+(index-meanX)*((row.value-row.baseline)-meanY),0)/denominator:0;
 const lastTime=rows.at(-1).time;
 const forecast=Array.from({length:24},(_,index)=>{
  const time=lastTime+(index+1)*3600000,hour=hourOf(time),base=profile[hour];
  const trend=Math.max(-base.baseline*.1,Math.min(base.baseline*.1,slope*(index+1)));
  const value=Math.max(0,base.baseline+trend),spread=base.spread||globalSpread;
  return {time,timestamp:new Date(time).toISOString(),hour,value,lower:Math.max(0,value-1.96*spread),upper:value+1.96*spread};
 });
 const anomalyRows=analysed.filter(row=>row.anomaly).sort((a,b)=>Math.abs(b.robustZ)-Math.abs(a.robustZ));
 const excess=anomalyRows.reduce((sum,row)=>sum+row.excess,0);
 const total=rows.reduce((sum,row)=>sum+row.value,0);
 return {rows:analysed,profile,forecast,anomalies:anomalyRows,summary:{count:rows.length,total,mean:total/rows.length,peak:Math.max(...rows.map(row=>row.value)),anomalyCount:anomalyRows.length,excessKwh:excess,globalSpread}};
}
export function generateSampleTelemetry(){
 let seed=20261217;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const start=Date.UTC(2026,10,1,0,0,0);
 return Array.from({length:336},(_,index)=>{
  const date=new Date(start+index*3600000),hour=date.getUTCHours(),weekday=date.getUTCDay();
  const daily=5.3+1.7*Math.sin((hour-7)/24*Math.PI*2)+1.2*Math.sin((hour-18)/24*Math.PI*2);
  const workday=weekday===0||weekday===6?-.8:.35;
  let value=Math.max(1,daily+workday+index*.002+(random()-.5)*.65);
  if([43,164,278,301].includes(index))value+=[7.5,9.2,6.8,8.1][[43,164,278,301].indexOf(index)];
  return {timestamp:date.toISOString(),value:Number(value.toFixed(3)),site:'Demo facility',unit:'kWh'};
 });
}
export function exportAnomaliesCSV(result){
 const escape=value=>{const text=String(value??'');return /[",\n\r]/.test(text)?`"${text.replaceAll('"','""')}"`:text;};
 const headers=['timestamp','site','unit','value_kwh','seasonal_baseline_kwh','robust_z','excess_kwh','hour_utc'];
 return [headers.join(','),...result.anomalies.map(row=>[row.timestamp,row.site,row.unit,row.value,row.baseline,row.robustZ,row.excess,hourOf(row.time)].map(escape).join(','))].join('\n');
}
