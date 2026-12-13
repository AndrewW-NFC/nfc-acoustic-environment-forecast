/* A transparent planning index for masking noise, not a calibrated detection model. */
(function(root) {
  'use strict';
  const finite = x => typeof x === 'number' && Number.isFinite(x) && x >= 0;
  const limits = {'Wind noise':7,'Precipitation noise':7,'Leaf rustle':1,'Insect noise':3};
  const roundHalf = x => Math.round(x * 2) / 2;
  function descriptor(score) {
    if(score == null) return 'Unavailable';
    if(score>=9) return 'Excellent';
    if(score>=7) return 'Good';
    if(score>=5) return 'Fair';
    if(score>=3) return 'Poor';
    return 'Very poor';
  }
  function interpolate(x, points) {
    for(let i=1;i<points.length;i++) if(x<=points[i][0]) {
      const [a,b]=points[i-1], [c,d]=points[i];
      return b+(d-b)*(x-a)/(c-a);
    }
    return points.at(-1)[1];
  }
  function analyze(weather, settings) {
    const w=weather?.wind_speed_10m, g=weather?.gust_speed_10m, p=weather?.precipitation;
    if(![w,g,p].every(finite) || ![1,1.15,1.35,1.6].includes(settings?.foliage) || !['ignore','low','moderate','heavy'].includes(settings?.insects))
      return {score_10:null,descriptor:'Unavailable',deductions:null};
    // Speeds are weather-model 10 m values; do not infer wind at the microphone.
    // Gusts and sustained wind share one penalty, avoiding double counting.
    const wind=Math.max(interpolate(w,[[0,0],[1,0],[3,1],[5,2.5],[8,5],[12,7]]),
      interpolate(g,[[0,0],[3,0],[6,1],[10,2.5],[15,5],[20,7]]));
    const rain=interpolate(p,[[0,0],[0.1,0.5],[0.5,2],[1,3.5],[2.5,5.5],[5,7]]);
    const foliage=({1:0,1.15:0.25,1.35:0.6,1.6:1})[settings.foliage];
    const leaves=foliage*interpolate(Math.max(w,g/2),[[0,0],[1,0],[5,1]]);
    const insects=({ignore:0,low:0,moderate:1.5,heavy:3})[settings.insects];
    const deductions={'Wind noise':wind,'Precipitation noise':rain,'Leaf rustle':leaves,'Insect noise':insects};
    const raw=Math.max(0,10-Object.values(deductions).reduce((a,b)=>a+b,0));
    return {raw_score_10:raw,score_10:roundHalf(raw),descriptor:descriptor(roundHalf(raw)),deductions};
  }
  function summarize(hourly, contiguous=true) {
    const valid=hourly.filter(h=>h.recording?.score_10!=null);
    const complete=hourly.length>0 && valid.length===hourly.length && contiguous;
    const deductions=complete?Object.fromEntries(Object.keys(limits).map(k=>[k,valid.reduce((sum,h)=>sum+h.recording.deductions[k],0)/valid.length])):null;
    const raw=complete?valid.reduce((sum,h)=>sum+h.recording.raw_score_10,0)/valid.length:null;
    const score=raw==null?null:roundHalf(raw);
    const sorted=deductions?Object.entries(deductions).sort((a,b)=>b[1]-a[1]):[];
    const factors=sorted.filter(([,v])=>v>=0.25).slice(0,2);
    const phrases={
      'Wind noise':['light wind','wind','strong wind'],
      'Precipitation noise':['light precipitation','precipitation','heavy precipitation'],
      'Leaf rustle':['rustling leaves','rustling leaves','rustling leaves'],
      'Insect noise':['insect sounds','insect sounds','dense insect chorus']
    };
    const names=factors.map(([key,v])=>phrases[key][v>=4 || (key==='Insect noise' && v===3)?2:v>=1?1:0]);
    let outlook=names.join(' and ') || 'Calm and quiet';
    outlook=outlook[0].toUpperCase()+outlook.slice(1);
    let explanation=score>=9?'Little interference is expected from the sources included in the score.':
      score>=7?'Faint sounds may occasionally be harder to hear.':
      score>=5?'Background noise may mask quieter sounds.':
      score>=3?'Significant interference may obscure faint sounds.':'Substantial interference is likely.';
    if(!complete) {
      outlook='Incomplete weather data';
      const missing=[['wind_10m_ms','wind'],['gust_10m_ms','gusts'],['precipitation_mm','precipitation']]
        .map(([key,label])=>[label,hourly.filter(h=>key in h && !finite(h[key])).length])
        .filter(([,count])=>count).map(([label,count])=>label+' ('+count+' h)');
      explanation=(missing.length?'Missing estimates for '+missing.join(', ')+'. ':'')+
        (!contiguous?'The hourly timeline has gaps or repeated times.':'');
      explanation=explanation.trim() || 'Too little information to calculate a score.';
    }
    return {score_10:score,descriptor:descriptor(score),available_hours:valid.length,total_hours:hourly.length,
      deductions,outlook,top_issue:outlook,explanation,expectation:explanation};
  }
  const api={analyze,summarize,descriptor,limits};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  root.RecordingScore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
