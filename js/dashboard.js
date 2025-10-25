(function(){
  function populateSelect(selectId, options){
    const sel = document.getElementById(selectId); if (!sel) return;
    sel.innerHTML='';
    options.forEach(o=>{ const opt=document.createElement('option'); opt.value=o; opt.textContent=o; sel.appendChild(opt); });
  }

  function renderCropSuggestions(crops, market){
    const host = document.getElementById('crop-suggestions');
    const locEl = document.getElementById('suggest-loc');
    if (!host) return;
    host.innerHTML = '';
    // Compute predicted profit per acre per crop
    const ranked = crops.map(c => {
      const profit = Analytics.avgPredictedProfit(crops, market, c.crop);
      return { crop: c.crop, profit };
    }).sort((a,b)=> b.profit - a.profit).slice(0,3);

    ranked.forEach(r => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${r.crop}</strong> — Estimated profit/acre: ₹${Math.round(r.profit).toLocaleString()}`;
      host.appendChild(li);
    });

    // Geolocate and label the section with approximate location
    if (locEl){
      if (!navigator.geolocation){ locEl.textContent = ''; return; }
      navigator.geolocation.getCurrentPosition(async (pos)=>{
        try {
          const { latitude, longitude } = pos.coords || {};
          const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;
          const res = await fetch(url, { headers: { 'Accept':'application/json' } });
          const data = await res.json();
          const a = data.address || {};
          const name = a.city || a.town || a.village || a.hamlet || a.county || '';
          locEl.textContent = name ? `for ${name}` : '';
        } catch(e){ locEl.textContent=''; }
      }, ()=>{ locEl.textContent=''; }, { enableHighAccuracy:false, timeout:8000, maximumAge:600000 });
    }
  }

  function renderSimulationChart(canvasId, data){
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    if (ctx._chart) ctx._chart.destroy();
    // Force fixed canvas dimensions to avoid growth on re-render
    var parent = ctx.parentElement;
    var w = (parent && parent.clientWidth) ? parent.clientWidth : (ctx.clientWidth || 600);
    ctx.setAttribute('width', String(w));
    ctx.setAttribute('height', '220');
    ctx._chart = new Chart(ctx, { 
      type:'bar', 
      data:{ 
        labels:['Revenue/acre','Cost/acre','Profit/acre'], 
        datasets:[{ 
          data:[data.revenuePerAcre, data.revenuePerAcre - data.profitPer, data.profitPer], 
          backgroundColor:['#1f8f5a88','#ffd16688', data.profitPer>=0?'#1f8f5a88':'#ef476f88']
        }] 
      }, 
      options:{ 
        responsive:false, 
        maintainAspectRatio:false, 
        plugins:{ legend:{ display:false }}
      }
    });
  }

  function initMap(){
    const el = document.getElementById('map'); if (!el) return;
    const map = L.map('map').setView([23.5, 78.9], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OSM' }).addTo(map);
    const FPOs = [
      { name:'Jaipur FPO', lat:26.9, lng:75.8 },
      { name:'Indore Oilseed Coop', lat:22.7, lng:75.9 },
      { name:'Nagpur Farmers Club', lat:21.1, lng:79.1 },
      { name:'Lucknow Producer Org', lat:26.8, lng:80.9 },
    ];
    FPOs.forEach(f=>{ L.marker([f.lat,f.lng]).addTo(map).bindPopup(f.name); });
  }

  async function initFarmer(){
    const [crops, market] = await Promise.all([ DataAPI.getCrops(), DataAPI.getMarket() ]);

    Alerts.renderPriceTicker(market);
    Alerts.renderPriceCards(crops);

    // Render crop suggestions based on predicted profit
    renderCropSuggestions(crops, market);

    Analytics.renderComparativeCharts('costVsPriceChart','profitPerAcreChart',crops);

    populateSelect('cropChoice', crops.map(c=>c.crop));
    populateSelect('elig-crop', crops.map(c=>c.crop));

    const simForm = document.getElementById('simulation-form');
    if (simForm){
      simForm.addEventListener('submit', (e)=>{
        e.preventDefault();
        const land = parseFloat(document.getElementById('landArea').value||'0');
        const adj = parseFloat(document.getElementById('yieldAdj').value||'0');
        const choice = document.getElementById('cropChoice').value;
        const result = Analytics.simulateProfit(crops, land, adj, choice);
        if (!result) return;
        renderSimulationChart('simulationChart', result);
        const sum = document.getElementById('simulation-summary');
        if (sum) sum.textContent = `Estimated profit: ₹${Math.round(result.totalProfit).toLocaleString()} for ${land} acres (${choice}).`;
        Gamification.award(10, 'Ran profitability simulation');
      });
    }

    const pred = Analytics.renderPredictionChart('predictionChart', 'Mustard', market);
    const ps = document.getElementById('prediction-summary');
    if (ps){ ps.innerHTML = `Status: <strong style="color:${pred.status==='Profit likely'?'#1f8f5a':'#ef476f'}">${pred.status}</strong>. Next 3M: ₹${pred.preds.join(', ₹')}`; }

    await Schemes.renderList('scheme-list');
    const eligForm = document.getElementById('eligibility-form');
    if (eligForm){
      eligForm.addEventListener('submit', (e)=>{
        e.preventDefault();
        const res = Schemes.checkEligibility(eligForm);
        const out = document.getElementById('elig-result');
        if (out) out.innerHTML = res.eligible ? '<span style="color:#1f8f5a">Eligible for NMEO-OS support.</span>' : `<span style="color:#ef476f">Not eligible: ${res.reason}</span>`;
        Gamification.award(10, 'Checked scheme eligibility');
      });
    }

    initMap();
    Alerts.renderWeatherBox();

    const ins = document.getElementById('insurance-info');
    if (ins){ ins.addEventListener('click', ()=> Alerts.showToast('PMFBY: Enroll during notified window via CSC or bank.', '#118ab2')); }

    Gamification.renderProgress();
  }

  window.addEventListener('DOMContentLoaded', () => {
    if (document.body.id === 'page-farmer') initFarmer();
  });
})();
