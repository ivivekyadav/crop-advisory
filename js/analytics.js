// analytics.js - charts, profitability, predictions, admin analytics
const Analytics = (() => {
  // Compute profit per acre
  const profitPerAcre = (crop) => (crop.avg_price * (crop.yield_per_acre||0)) - (crop.cost_per_acre||0);

  // Simple next-3-month prediction using linear trend on last N months per crop
  function predictPrices(market, cropName) {
    const items = market.filter(m => m.crop === cropName);
    // Map month index for trend (assume chronological order in file)
    const points = items.map((m, i) => ({ x:i, y:m.price }));
    if (points.length < 2) {
      const last = points[0]?.y || 0;
      return [last, last, last];
    }
    const n = points.length;
    const meanX = (n-1)/2;
    const meanY = points.reduce((s,p)=>s+p.y,0)/n;
    let num=0, den=0;
    points.forEach(p=>{ num += (p.x-meanX)*(p.y-meanY); den += (p.x-meanX)*(p.x-meanX); });
    const slope = den===0?0:(num/den);
    const lastX = points[points.length-1].x;
    const lastY = points[points.length-1].y;
    return [1,2,3].map(i => Math.max(0, Math.round(lastY + slope * i)));
  }

  // Render comparative charts
  async function renderComparativeCharts(costCanvasId, profitCanvasId, crops) {
    const labels = crops.map(c=>c.crop);
    const cost = crops.map(c=>c.cost_per_acre);
    const selling = crops.map(c=>(c.avg_price * c.yield_per_acre));
    const profit = crops.map(c=> profitPerAcre(c));

    new Chart(document.getElementById(costCanvasId), {
      type:'bar', data:{ labels, datasets:[
        { label:'Cost/acre', data: cost, backgroundColor:'#ef476f88' },
        { label:'Revenue/acre', data: selling, backgroundColor:'#1f8f5a88' }
      ]}, options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' }}}
    });

    new Chart(document.getElementById(profitCanvasId), {
      type:'bar', data:{ labels, datasets:[
        { label:'Net Profit/acre', data: profit, backgroundColor: profit.map(v=> v>=0?'#1f8f5a88':'#ef476f88') }
      ]}, options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false }}}
    });
  }

  // Simulation result
  function simulateProfit(crops, landAcres, yieldAdj, choice) {
    const map = Object.fromEntries(crops.map(c=>[c.crop,c]));
    const c = map[choice]; if (!c) return null;
    const yieldFactor = 1 + (yieldAdj/100);
    const revenuePerAcre = c.avg_price * c.yield_per_acre * yieldFactor;
    const profitPer = revenuePerAcre - c.cost_per_acre;
    const totalProfit = profitPer * landAcres;
    return { revenuePerAcre, profitPer, totalProfit };
  }

  // Predictions chart
  function renderPredictionChart(canvasId, cropName, market) {
    const hist = market.filter(m=>m.crop===cropName).map(m=>({ label:m.month, price:m.price }));
    const preds = predictPrices(market, cropName);
    const labels = [...hist.map(h=>h.label), 'Next 1M', 'Next 2M', 'Next 3M'];
    const data = [...hist.map(h=>h.price), ...preds];

    new Chart(document.getElementById(canvasId), {
      type:'line', data:{ labels, datasets:[ { label:`Price - ${cropName}`, data, borderColor:'#1f8f5a', backgroundColor:'#1f8f5a22'} ] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' }}}
    });
    const trend = preds[2] - preds[0];
    const status = trend >= 0 ? 'Profit likely' : 'Risky crop';
    return { preds, status };
  }

  // Admin: average predicted profit for a crop (per acre)
  function avgPredictedProfit(crops, market, cropName) {
    const c = crops.find(x=>x.crop===cropName) || crops[0];
    const preds = predictPrices(market, c.crop);
    const expectedPrice = (preds[0]+preds[1]+preds[2])/3;
    const revenue = expectedPrice * c.yield_per_acre;
    return revenue - c.cost_per_acre;
  }

  // Admin charts (mock data)
  function renderAdoptionChart(canvasId){
    const labels = ['Jan','Feb','Mar','Apr','May','Jun'];
    const oilseed = [20,24,27,29,32,35];
    new Chart(document.getElementById(canvasId), { type:'line', data:{ labels, datasets:[{ label:'Oilseed Adoption (%)', data:oilseed, borderColor:'#1f8f5a'}] }, options:{ maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' }}} });
  }
  function renderAltCropChart(canvasId){
    const labels = ['Oilseeds','Paddy','Maize','Sugarcane'];
    const values = [35, 30, 22, 13];
    new Chart(document.getElementById(canvasId), { type:'doughnut', data:{ labels, datasets:[{ data:values, backgroundColor:['#1f8f5a','#ffd166','#06d6a0','#118ab2']}] }, options:{ maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' }}} });
  }

  return { profitPerAcre, renderComparativeCharts, simulateProfit, renderPredictionChart, predictPrices, avgPredictedProfit, renderAdoptionChart, renderAltCropChart };
})();
