// gamification.js - simple points, levels, and rewards
const Gamification = (() => {
  const KEY = 'oip_points_v1';
  const getPoints = () => parseInt(localStorage.getItem(KEY) || '0');
  const setPoints = (p) => localStorage.setItem(KEY, String(p));

  function award(points, reason){
    const total = getPoints() + points;
    setPoints(total);
    const level = getLevel(total);
    const msg = `${reason} +${points} pts. Total: ${total} (${level})`;
    if (window.Toastify) Toastify({ text: msg, backgroundColor:'#1f8f5a' }).showToast();
    renderProgress();
    addRewardMessages(reason, total);
  }

  function getLevel(points){
    if (points >= 300) return 'Gold Farmer';
    if (points >= 150) return 'Silver Farmer';
    return 'Bronze Farmer';
  }

  function progressPercent(points){
    if (points >= 300) return 100;
    if (points >= 150) return Math.round(((points-150)/150)*100);
    return Math.round((points/150)*100);
  }

  function renderProgress(){
    const bar = document.getElementById('progress-bar'); if (!bar) return;
    const pts = getPoints();
    bar.style.width = progressPercent(pts) + '%';
    const levelText = document.getElementById('level-text');
    if (levelText) levelText.textContent = 'Level: ' + getLevel(pts);
  }

  function addRewardMessages(reason, total){
    const box = document.getElementById('reward-messages'); if (!box) return;
    if (reason){
      const b = document.createElement('div');
      b.className = 'reward-badge';
      b.textContent = reason;
      box.prepend(b);
    }
    if (total >= 50 && !document.getElementById('badge-50')){
      const b = document.createElement('div'); b.id='badge-50'; b.className='reward-badge'; b.textContent='Unlocked: Sustainable Cultivator Badge!'; box.appendChild(b);
    }
    if (total >= 150 && !document.getElementById('badge-150')){
      const b = document.createElement('div'); b.id='badge-150'; b.className='reward-badge'; b.textContent='Unlocked: Soil Steward Badge!'; box.appendChild(b);
    }
  }

  return { award, renderProgress, getPoints };
})();
