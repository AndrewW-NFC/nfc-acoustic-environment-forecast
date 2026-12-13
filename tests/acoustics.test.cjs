const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const a=require('../research/conditional-v3.2/acoustics.js');
const air={temp:20,humidity:70,pressure:1013.25};
test('conditional absorption agrees with rounded reference coefficients',()=>{
  for(const [f,expected] of [[1000,5],[2000,9],[4000,22.9],[8000,76.6]])
    assert.ok(Math.abs(a.absorption(f,air)*1000-expected)/expected<0.02);
});
test('missing or out-of-envelope air cannot become zero loss',()=>{
  for(const change of [{temp:null},{humidity:null},{pressure:null},{temp:-30},{humidity:0},{pressure:400}]){
    const result=a.analyze({...air,...change});assert.equal(result.status,'unavailable');
    assert.ok(result.coefficients.every(f=>f.db_per_100m===null));
  }
  assert.equal(a.analyze(null).status,'unavailable');
});
test('active API has no source geometry, inferred microphone wind, rating or bending model',()=>{
  for(const k of ['outlook','windAtHeight','parseProfiles','interpolate']) assert.equal(a[k],undefined);
  const result=a.analyze(air);assert.equal(result.units,'dB/100m');
  assert.equal(result.path_m,undefined);assert.equal(result.directions,undefined);
  assert.equal(result.coefficients[2].db_per_100m,a.absorption(6000,air)*100);
});
test('partial summaries preserve coverage and zero precipitation distinctly from missing',()=>{
  const result=a.summarize([{absorption:a.analyze(air),wind_10m_ms:0,gust_10m_ms:4,precipitation_mm:0},
    {absorption:a.analyze(null),wind_10m_ms:null,gust_10m_ms:null,precipitation_mm:null}]);
  assert.equal(result.absorption[2].available_hours,1);assert.equal(result.absorption[2].total_hours,2);
  assert.equal(result.wind_10m_ms.min,0);assert.equal(result.wind_10m_ms.available_hours,1);
  assert.deepEqual(result.precipitation,{positive_intervals:0,available_intervals:1,total_intervals:2});
  assert.equal(a.summarize([]).absorption[0].min,null);
});
function app(){
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const source=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('const MODEL_VERSION'));
  new vm.Script(source);
  const script=source.slice(0,source.indexOf('els.runBtn.addEventListener')).replace(/^\s*(initLocationMap|initializeHistoricalExportDates|initializeApproximateLocation)\(\);/gm,'');
  const elements=new Map();
  const context=vm.createContext({RecordingScore:require('../recording-score.js'),URL,Date,console,
    document:{getElementById(id){if(!elements.has(id))elements.set(id,{value:id==='foliageWeight'?'1':id==='insectNoise'?'low':'2',selectedOptions:[{textContent:'Selected'}]});return elements.get(id)},createElement(){return {}}},
    localStorage:{getItem(){return null},setItem(){}},});
  vm.runInContext(script,context);return context;
}
test('UI, TXT, JSON and CSV share the recording score and omit unsupported metrics',()=>{
  const c=app();c.night={night_date:'2026-10-07',window_start:new Date('2026-10-07T20:00'),window_end:new Date('2026-10-07T20:00'),
    all_forecasts:[{time:new Date('2026-10-07T20:00'),weather:{wind_speed_10m:0,gust_speed_10m:0,precipitation:0}}]};
  const n=vm.runInContext('serializeNight(night,"Tonight","forecast")',c);
  assert.equal(n.rating.score_10,10);assert.equal(n.rating.descriptor,'Excellent');assert.equal(n.absorption,undefined);
  const csv=vm.runInContext('rowsToCsv(exportRowsForNight(night,true))',c);
  assert.match(csv,/score_10/);assert.match(csv,/Excellent/);
  assert.doesNotMatch(csv,/absorption|caller_m|best_hour|humidity|pressure/);
  const txt=vm.runInContext('generateReport(42,-71,"America/New_York","Test",[night],[])',c);
  assert.match(txt,/10\/10 — Excellent/);assert.doesNotMatch(txt,/dB|coefficient|sharp call|upper band/);
  const card=vm.runInContext('renderNightCard(serializeNight(night,"Tonight","forecast")).innerHTML',c);
  assert.match(card,/class="score">10<small>\/10/);assert.match(card,/Calm and quiet/);assert.match(card,/Hourly conditions/);
  assert.doesNotMatch(card,/Best Hour|ID Cautions|coefficient/);
  c.night.all_forecasts[0].weather.precipitation=null;
  const missing=vm.runInContext('renderNightCard(serializeNight(night,"Tonight","forecast")).innerHTML',c);
  assert.match(missing,/Unavailable/);assert.doesNotMatch(missing,/class="score">10<small>/);
});
test('weather parsing rejects unsupported units and preserves missing data',()=>{
  const c=app();c.payload={hourly_units:{temperature_2m:'°C',relative_humidity_2m:'%',surface_pressure:'hPa',wind_speed_10m:'km/h',wind_gusts_10m:'m/s',precipitation:'mm'},
    hourly:{time:['2026-10-07T20:00'],temperature_2m:[20],relative_humidity_2m:[70],surface_pressure:[1013.25],wind_speed_10m:[36],wind_gusts_10m:[null],precipitation:[0]}};
  let r=vm.runInContext('parseHourlyPayload(payload,false)[0]',c);assert.equal(r.wind_speed_10m,10);assert.equal(r.gust_speed_10m,null);assert.equal(r.precipitation,0);
  c.payload.hourly_units={};r=vm.runInContext('parseHourlyPayload(payload,false)[0]',c);
  assert.equal(r.temp,null);assert.equal(r.pressure,null);assert.equal(r.wind_speed_10m,null);assert.equal(r.precipitation,null);
});

test('a late update excludes earlier hours, retains the evening date and flags missing endpoints',()=>{
  const c=app();
  const date=new Date('2026-12-13T00:00');
  const window={start:new Date('2026-12-13T20:00'),end:new Date('2026-12-14T05:00'),approximate:true};
  const rows=c.periodRows(Array.from({length:9},(_,i)=>({
    timestamp:c.addHours(window.start,i),wind_speed_10m:i<4?12:0,gust_speed_10m:0,precipitation:0
  })));
  const period=c.makePeriod(date,window,rows,new Date('2026-12-13T23:30'));
  const out=c.serializeNight(period,'Rest of tonight','forecast');
  assert.equal(out.window_start,'2026-12-14T00:00');
  assert.equal(out.night_date,'2026-12-13');
  assert.equal(out.hourly.length,6);
  assert.equal(out.hourly[0].recording.score_10,10);
  assert.equal(out.partial,true);
  assert.equal(out.approximate,true);
  assert.equal(out.rating.available_hours,5);
  assert.equal(out.rating.score_10,null);
  assert.equal(c.makePeriod(date,window,rows,new Date('2026-12-14T05:01')),null);
});

test('custom periods wrap midnight and a full day has 24 hourly samples',async()=>{
  const c=app(), date=new Date('2026-07-01T00:00');
  for(const [kind,first,last,count] of [['custom',21,2,6],['custom',7,7,1],['full',0,23,24]]) {
    const window=await c.recordingWindow(42,-71,date,'America/New_York',{kind,first,last});
    assert.equal(c.makePeriod(date,window,new Map()).hours_count,count);
    assert.equal(window.approximate,false);
  }
});

test('solar windows use site time and disclose unavailable solar data',async()=>{
  const c=app(), date=new Date('2026-07-01T00:00');
  c.fetchJson=async (_,params)=>({status:'OK',results:{
    sunrise:params.date+'T09:14:00Z',sunset:params.date+'T23:35:00Z'
  }});
  for(const [kind,first,last,approx] of [['day',5,19,false],['sun',19,5,false],['dawn',4,6,false],['night',20,5,true]]) {
    const window=await c.recordingWindow(42,-71,date,'America/New_York',{kind});
    assert.equal(window.start.getHours(),first);
    assert.equal(window.end.getHours(),last);
    assert.equal(window.approximate,approx);
  }
});

test('comparisons avoid ranking half-point differences and trends require a material change',()=>{
  const c=app(), period=(label,score_10)=>({label,rating:{score_10}});
  const a=period('Tonight',9), b=period('Tomorrow',9.5);
  assert.match(c.comparePeriods([a,b,a]),/Similar/);
  assert.match(c.comparePeriods([a,b,period('Friday',null)]),/Incomplete/);
  assert.match(c.comparePeriods([a,period('Friday',6),period('Saturday',5)]),/Tonight/);
  a.hourly=[4,5,9,9].map(raw_score_10=>({recording:{raw_score_10}}));
  assert.match(c.trend(a),/quieter/);
});
