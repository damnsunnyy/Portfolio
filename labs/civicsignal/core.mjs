export const CLASSES = ['Roads', 'Water', 'Sanitation', 'Drainage', 'Streetlights', 'Noise'];
const TRAINING = {
  Roads: ['pothole deep crater broken road asphalt damaged surface', 'street pavement cracked road resurfacing traffic lane', 'manhole cover missing road hazard vehicle', 'footpath sidewalk broken tiles pedestrian trip hazard', 'road collapse uneven surface repair crew', 'damaged speed breaker road marking faded'],
  Water: ['water pipe burst leaking main flooding drinking supply', 'no water supply dry tap low pressure household', 'contaminated muddy drinking water foul smell', 'water tanker delayed shortage residential supply', 'leaking public tap continuous water wastage', 'broken pipeline valve water pressure issue'],
  Sanitation: ['garbage waste not collected overflowing bin litter', 'street dumping trash debris foul smell collection', 'public toilet dirty unhygienic blocked facility', 'dead animal waste disposal sanitation complaint', 'missed garbage pickup household waste piles', 'plastic waste scattered roadside cleaning needed'],
  Drainage: ['storm drain blocked stagnant water monsoon flooding', 'sewer overflow manhole sewage water street', 'open drain clogged with silt mosquito breeding', 'rainwater logging low lying road drainage issue', 'broken sewer line wastewater leakage', 'flooded lane after rain blocked gutter'],
  Streetlights: ['street light not working dark road lamp outage', 'broken pole exposed electrical wire public lighting', 'streetlight flickering at night unsafe visibility', 'dark pedestrian crossing lighting failure', 'damaged lamp fixture power supply street', 'multiple lights off in residential lane'],
  Noise: ['loud construction drilling noise late night disturbance', 'amplified music loudspeaker excessive sound', 'industrial machine noise disturbing residents', 'traffic honking noise pollution night', 'generator loud vibration noise complaint', 'unauthorised event sound system disturbance'],
};

const tokenize = (value) => String(value ?? '').toLocaleLowerCase().match(/[a-z0-9]+/g) ?? [];
export function trainClassifier(examples = TRAINING) {
  const vocabulary = new Set();
  const stats = {};
  let total = 0;
  for (const [label, documents] of Object.entries(examples)) {
    const tokenCounts = new Map(); let tokenTotal = 0;
    for (const doc of documents) for (const token of tokenize(doc)) {
      vocabulary.add(token); tokenCounts.set(token, (tokenCounts.get(token) ?? 0) + 1); tokenTotal += 1;
    }
    stats[label] = { documents: documents.length, tokenCounts, tokenTotal };
    total += documents.length;
  }
  return { vocabulary, stats, total, labels: Object.keys(examples) };
}
export function predictCategory(model, text) {
  const tokens = tokenize(text); const unique = [...new Set(tokens)];
  const scores = model.labels.map((label) => {
    const row = model.stats[label];
    let score = Math.log(row.documents / model.total);
    for (const token of unique) score += Math.log(((row.tokenCounts.get(token) ?? 0) + 1) / (row.tokenTotal + model.vocabulary.size));
    return { label, score };
  });
  const max = Math.max(...scores.map((item) => item.score));
  const exps = scores.map((item) => Math.exp(item.score - max)); const sum = exps.reduce((a,b)=>a+b,0);
  const ranked = scores.map((item,index)=>({label:item.label,confidence:exps[index]/sum})).sort((a,b)=>b.confidence-a.confidence);
  return { category: ranked[0]?.label ?? 'Unclassified', confidence: ranked[0]?.confidence ?? 0, alternatives: ranked.slice(1,3) };
}
export function evaluateClassifier(examples = TRAINING) {
  const train = {}; const test = [];
  for (const [label, docs] of Object.entries(examples)) {
    train[label] = docs.filter((_, index) => index % 4 !== 0);
    docs.forEach((text,index)=>{ if(index % 4 === 0) test.push({text,label}); });
  }
  const model = trainClassifier(train); const confusion = Object.fromEntries(Object.keys(examples).map(label=>[label,{}]));
  let correct = 0;
  for (const item of test) {
    const predicted = predictCategory(model,item.text).category;
    confusion[item.label][predicted] = (confusion[item.label][predicted] ?? 0) + 1;
    if (predicted === item.label) correct += 1;
  }
  const f1 = Object.keys(examples).map(label=>{
    const tp=confusion[label][label]??0;
    const fp=Object.entries(confusion).reduce((n,[actual,row])=>n+(actual!==label?(row[label]??0):0),0);
    const fn=Object.entries(confusion[label]).reduce((n,[pred,count])=>n+(pred!==label?count:0),0);
    const precision=tp/(tp+fp||1), recall=tp/(tp+fn||1);
    return 2*precision*recall/(precision+recall||1);
  });
  return { accuracy:correct/(test.length||1), macroF1:f1.reduce((a,b)=>a+b,0)/f1.length, samples:test.length, confusion };
}
export function haversineKm(a,b) {
  if (![a.latitude,a.longitude,b.latitude,b.longitude].every(Number.isFinite)) return Infinity;
  const rad=value=>value*Math.PI/180, dLat=rad(b.latitude-a.latitude), dLon=rad(b.longitude-a.longitude);
  const x=Math.sin(dLat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}
const wordSet = value => new Set(tokenize(value).filter(token=>token.length>2));
function jaccard(a,b) {
  const left=wordSet(a),right=wordSet(b); if(!left.size||!right.size)return 0;
  let intersection=0; for(const word of left) if(right.has(word)) intersection++;
  return intersection/(left.size+right.size-intersection);
}
export function findDuplicateClusters(issues,{similarityThreshold=.42,distanceKm=.8,timeWindowDays=5}={}) {
  const parent=issues.map((_,index)=>index);
  const root=index=>{while(parent[index]!==index){parent[index]=parent[parent[index]];index=parent[index];}return index;};
  const join=(a,b)=>{const ra=root(a),rb=root(b);if(ra!==rb)parent[rb]=ra;};
  const candidates=[];
  for(let i=0;i<issues.length;i++)for(let j=i+1;j<issues.length;j++){
    const a=issues[i],b=issues[j]; const distance=haversineKm(a,b);
    const days=Math.abs((Date.parse(a.created_at)||0)-(Date.parse(b.created_at)||0))/86400000;
    const similarity=jaccard(`${a.title} ${a.description}`,`${b.title} ${b.description}`);
    if(distance<=distanceKm&&days<=timeWindowDays&&similarity>=similarityThreshold){join(i,j);candidates.push({a:a.id,b:b.id,similarity,distanceKm:distance});}
  }
  const groups=new Map();
  issues.forEach((issue,index)=>{const key=root(index);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(issue.id);});
  const clusters=[...groups.values()].filter(group=>group.length>1);
  const byId={};clusters.forEach((group,index)=>group.forEach(id=>{byId[id]={cluster:index+1,size:group.length};}));
  return {clusters,byId,candidates};
}
export function scorePriority(issue,duplicateSize=1,now=Date.now()) {
  const text=`${issue.title} ${issue.description}`.toLowerCase();
  const severityMap={critical:30,high:22,medium:12,low:4};
  const severity=severityMap[String(issue.severity??'').toLowerCase()]??(/danger|injur|exposed wire|collapse|sewage|overflow|burst|flood/i.test(text)?25:/urgent|unsafe|blocked|leak|broken|dark|contaminat/i.test(text)?17:8);
  const ageDays=Math.max(0,(now-(Date.parse(issue.created_at)||now))/86400000);
  const age=Math.min(25,Math.log1p(ageDays)*7);
  const repeat=Math.min(25,Math.max(0,duplicateSize-1)*10);
  const unresolved=/resolved|closed|completed/i.test(issue.status??'')?0:20;
  const components=[{label:'Severity signal',value:severity},{label:'Ageing backlog',value:age},{label:'Repeat reports',value:repeat},{label:'Unresolved status',value:unresolved}];
  const score=Math.min(100,Math.round(components.reduce((sum,item)=>sum+item.value,0)));
  return {score,components,ageDays:Math.round(ageDays*10)/10};
}
export function analyseIssues(rawIssues,model=trainClassifier()) {
  const issues=rawIssues.map((raw,index)=>{
    const text=`${raw.title??''} ${raw.description??''}`.trim();
    const prediction=predictCategory(model,text);
    return {...raw,id:String(raw.id??`CS-${String(index+1).padStart(4,'0')}`),title:String(raw.title??raw.description.slice(0,62)),description:String(raw.description??''),status:String(raw.status??'Open'),ward:String(raw.ward??'Unspecified'),created_at:raw.created_at||new Date().toISOString(),latitude:Number.isFinite(Number(raw.latitude))&&raw.latitude!==''?Number(raw.latitude):NaN,longitude:Number.isFinite(Number(raw.longitude))&&raw.longitude!==''?Number(raw.longitude):NaN,prediction};
  });
  const duplicates=findDuplicateClusters(issues);
  return issues.map(issue=>{
    const duplicate=duplicates.byId[issue.id]; const priority=scorePriority(issue,duplicate?.size??1);
    return {...issue,duplicate,priority};
  }).sort((a,b)=>b.priority.score-a.priority.score);
}
export function parseCSV(text) {
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const char=text[i],next=text[i+1];
    if(quoted){if(char==='"'&&next==='"'){field+='"';i++;}else if(char==='"')quoted=false;else field+=char;}
    else if(char==='"')quoted=true;
    else if(char===','){row.push(field);field='';}
    else if(char==='\n'){row.push(field);rows.push(row);row=[];field='';}
    else if(char!=='\r')field+=char;
  }
  if(field.length||row.length){row.push(field);rows.push(row);}
  if(!rows.length)return [];
  const headers=rows.shift().map(value=>value.trim().toLowerCase());
  if(!headers.includes('description'))throw new Error('CSV must include a description column.');
  return rows.filter(values=>values.some(value=>value.trim())).map(values=>Object.fromEntries(headers.map((header,index)=>[header,values[index]??''])));
}
export function escapeCSV(value) {
  const text=String(value??'');return /[",\n\r]/.test(text)?`"${text.replaceAll('"','""')}"`:text;
}
export function exportCSV(issues) {
  const headers=['id','title','description','category','confidence','status','ward','created_at','latitude','longitude','priority_score','duplicate_cluster_size'];
  return [headers.join(','),...issues.map(issue=>[issue.id,issue.title,issue.description,issue.prediction.category,issue.prediction.confidence.toFixed(3),issue.status,issue.ward,issue.created_at,issue.latitude,issue.longitude,issue.priority.score,issue.duplicate?.size??1].map(escapeCSV).join(','))].join('\n');
}
export function makeSampleIssues() {
  const rows=[
    ['CS-1001','Deep potholes near bus stop','Several deep potholes and broken asphalt are damaging vehicles near the bus stop.','Roads','Open','Aundh',18.559,73.807,12,'high'],
    ['CS-1002','Road surface collapse','A section of road has collapsed and traffic is swerving around the damaged lane.','Roads','In progress','Aundh',18.560,73.808,2,'critical'],
    ['CS-1003','Overflowing community bins','Garbage has not been collected for days and waste is scattered around the public bins.','Sanitation','Open','Baner',18.565,73.776,9,'high'],
    ['CS-1004','Water main leaking','A large water pipe is leaking continuously and reducing supply to nearby homes.','Water','Open','Baner',18.566,73.777,5,'high'],
    ['CS-1005','Street lights are off','Multiple street lights are not working, leaving the pedestrian crossing dark at night.','Streetlights','Open','Pashan',18.539,73.793,14,'medium'],
    ['CS-1006','Blocked storm drain','The storm drain is blocked with silt and rainwater is collecting across the road.','Drainage','In progress','Pashan',18.540,73.794,7,'high'],
    ['CS-1007','Late night loud music','A loudspeaker is playing amplified music late at night and disturbing residents.','Noise','Open','Kothrud',18.507,73.807,1,'medium'],
    ['CS-1008','Sewage overflow at junction','Sewage water is overflowing from an open manhole and creating a health hazard.','Drainage','Open','Kothrud',18.508,73.808,4,'critical'],
    ['CS-1009','Pothole at market entrance','Deep potholes and broken asphalt near the market entrance are damaging two wheelers.','Roads','Open','Aundh',18.5594,73.8074,11,'high'],
    ['CS-1010','Garbage pickup missed','Household waste is piling up because collection was missed this week.','Sanitation','Resolved','Baner',18.568,73.778,6,'medium'],
    ['CS-1011','No drinking water supply','Dry taps and very low water pressure have affected the residential lane since morning.','Water','Open','Wakad',18.598,73.764,3,'high'],
    ['CS-1012','Dark lane after lamp failure','Streetlight outage has left the lane dark and visibility is poor for pedestrians.','Streetlights','Open','Wakad',18.599,73.765,8,'medium'],
    ['CS-1013','Construction drilling at night','Construction drilling and machinery noise continues beyond permitted hours.','Noise','Open','Kothrud',18.509,73.809,2,'medium'],
    ['CS-1014','Drain clogged near school','A blocked drain is causing stagnant water and mosquito breeding near the school.','Drainage','Open','Pashan',18.541,73.795,10,'high'],
    ['CS-1015','Broken footpath tiles','Cracked footpath tiles create a trip hazard for elderly pedestrians.','Roads','In progress','Aundh',18.562,73.809,18,'medium'],
    ['CS-1016','Leaking public tap','A public tap is broken and wasting water throughout the day.','Water','Open','Baner',18.569,73.779,1,'low'],
    ['CS-1017','Waste dumped beside road','Plastic waste and rubbish have been dumped beside the main road.','Sanitation','Open','Wakad',18.601,73.767,4,'medium'],
    ['CS-1018','Street lamp flickering','The street lamp flickers repeatedly and the junction becomes dark at night.','Streetlights','Resolved','Pashan',18.542,73.796,5,'low'],
    ['CS-1019','Road flooded after rain','Rainwater is logged on the low lying road due to a blocked gutter.','Drainage','Open','Kothrud',18.510,73.810,6,'high'],
    ['CS-1020','Loud generator vibration','A generator creates excessive noise and vibration late in the evening.','Noise','In progress','Wakad',18.602,73.768,3,'medium'],
    ['CS-1021','Pipe burst near apartment','A water pipeline burst is flooding the street and interrupting drinking water supply.','Water','Open','Baner',18.5664,73.7773,2,'critical'],
    ['CS-1022','Pothole repair pending','The road has a large pothole that remains unrepaired after earlier reports.','Roads','Open','Aundh',18.5598,73.8078,21,'high'],
    ['CS-1023','Missed garbage collection','Overflowing waste bins and missed garbage collection are causing a foul smell.','Sanitation','In progress','Baner',18.567,73.778,12,'high'],
    ['CS-1024','Open sewer chamber','Sewer water is spilling from a broken chamber cover onto the road.','Drainage','Open','Kothrud',18.5085,73.8085,1,'critical'],
    ['CS-1025','Broken lamp post wiring','Exposed electrical wiring on a damaged streetlight pole is unsafe.','Streetlights','Open','Pashan',18.5395,73.7935,1,'critical'],
    ['CS-1026','Unusually loud event speakers','Amplified sound from an event is disturbing residents after midnight.','Noise','Open','Wakad',18.600,73.766,1,'medium'],
    ['CS-1027','Water pressure extremely low','The tap water supply is weak and intermittent across several homes.','Water','Resolved','Aundh',18.563,73.810,16,'medium'],
    ['CS-1028','Drain full of plastic','Plastic waste has blocked the drain and stagnant water is attracting mosquitoes.','Drainage','Open','Pashan',18.5405,73.7945,13,'high'],
    ['CS-1029','Footpath surface broken','Pedestrian pavement is cracked and loose tiles are causing people to trip.','Roads','Open','Kothrud',18.511,73.811,5,'medium'],
    ['CS-1030','Public bin not emptied','Garbage is overflowing from the public bin and spreading along the footpath.','Sanitation','Open','Wakad',18.603,73.769,2,'medium']
  ];
  return rows.map((r,index)=>({id:r[0],title:r[1],description:r[2],expected_category:r[3],status:r[4],ward:r[5],latitude:r[6],longitude:r[7],created_at:new Date(Date.now()-r[8]*86400000).toISOString(),severity:r[9]}));
}
