// alerts.js - price alerts, weather simulation, admin policy alerts
const Alerts = (() => {
  function showToast(text, bg='#1f8f5a'){
    if (window.Toastify){ Toastify({ text, gravity:'top', position:'right', backgroundColor:bg, duration:3000 }).showToast(); }
  }

  function renderPriceTicker(market){
    const host = document.getElementById('price-ticker'); if (!host) return;
    host.innerHTML = '';
    const latestByCrop = {};
    market.forEach(m=> { latestByCrop[m.crop] = m; });
    Object.values(latestByCrop).forEach(item => {
      const chip = document.createElement('div');
      chip.className = 'price-chip';
      chip.textContent = `${item.crop}: ₹${item.price}`;
      host.appendChild(chip);
    });
  }

  function renderPriceCards(crops){
    const host = document.getElementById('price-cards'); if (!host) return;
    host.innerHTML = '';
    const oilseeds = ['Mustard','Soybean','Groundnut','Sunflower'];
    const maxProfit = Math.max(...crops.map(c => (c.avg_price*c.yield_per_acre - c.cost_per_acre)));
    crops.forEach(c => {
      const profit = c.avg_price*c.yield_per_acre - c.cost_per_acre;
      const div = document.createElement('div');
      const isOil = oilseeds.includes(c.crop);
      div.className = 'price-card ' + (profit >= maxProfit*0.8 ? 'good':'bad');
      div.innerHTML = `<div class="title">${c.crop} ${isOil?'(Oilseed)':''}</div><div class="price">₹${c.avg_price}/qtl</div><div class="muted">Profit/acre: ₹${Math.round(profit)}</div>`;
      host.appendChild(div);
    });
  }

  function simulateWeather(){
    const rain = Math.round(Math.random()*60); // mm
    const temp = Math.round(18 + Math.random()*16); // C
    const advisory = rain>40? 'Delay irrigation; ensure drainage.': temp>30? 'Irrigate during evening; mulch to conserve moisture.' : 'Favorable for sowing and vegetative growth.';
    return { rain, temp, advisory };
  }

  async function reverseGeocode(lat, lon){
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`;
      const res = await fetch(url, { headers: { 'Accept':'application/json' } });
      if (!res.ok) throw new Error('reverse geocode failed');
      const data = await res.json();
      const a = data.address || {};
      return a.city || a.town || a.village || a.hamlet || a.county || data.display_name || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
    } catch(e){
      return `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
    }
  }

  function renderWeatherBox(){
    const box = document.getElementById('weather-box'); if(!box) return;
    const { rain, temp, advisory } = simulateWeather();
    const now = new Date();
    const dateStr = now.toLocaleDateString();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    box.innerHTML = `
      <div class="row"><span>Location</span><strong id="wx-location">Detecting…</strong></div>
      <div class="row"><span>Date & Time</span><strong>${dateStr}, ${timeStr}</strong></div>
      <div class="row"><span>Rainfall (7d)</span><strong>${rain} mm</strong></div>
      <div class="row"><span>Temperature</span><strong>${temp}°C</strong></div>
      <div class="row"><span>Advisory</span><strong>${advisory}</strong></div>
    `;

    const locEl = document.getElementById('wx-location');
    if (!navigator.geolocation){ if (locEl) locEl.textContent = 'Unavailable'; return; }
    navigator.geolocation.getCurrentPosition(async (pos)=>{
      const { latitude, longitude } = pos.coords || {};
      if (locEl){ locEl.textContent = 'Fetching…'; }
      const name = await reverseGeocode(latitude, longitude);
      if (locEl) locEl.textContent = name;
    }, ()=>{ if (locEl) locEl.textContent = 'Permission denied'; }, { enableHighAccuracy:false, timeout:8000, maximumAge:600000 });
  }

  function generatePolicyAlerts(market){
    // Simple heuristic: if latest oilseed price fell vs previous, mark region at risk
    const crops = ['Mustard','Soybean'];
    const alerts = [];
    const regions = ['Jaipur','Indore','Nagpur','Lucknow'];
    crops.forEach((c,i)=>{
      const items = market.filter(m=>m.crop===c);
      if (items.length>=2){
        const last = items[items.length-1].price, prev = items[items.length-2].price;
        const severity = last>=prev? 'Green':'Red';
        alerts.push({ region: regions[i], severity, message: `${c} price ${last>=prev?'stable/up':'down'}: ₹${last}`});
      }
    });
    return alerts;
  }

  return { showToast, renderPriceTicker, renderPriceCards, renderWeatherBox, generatePolicyAlerts };
})();
