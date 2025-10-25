// schemes.js - scheme listing and eligibility
const Schemes = (() => {
  async function renderList(listId){
    const list = document.getElementById(listId); if (!list) return;
    const schemes = await DataAPI.getSchemes();
    list.innerHTML = '';
    schemes.forEach(s => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${s.name}</strong><br><span>${s.objective}</span><br><em>Benefit:</em> ${s.benefit}`;
      list.appendChild(li);
    });
  }

  async function loadAdminList(listId){ await renderList(listId); }
  async function saveScheme(scheme){ return DataAPI.saveLocalScheme(scheme); }

  function checkEligibility(form){
    const name = form.querySelector('#elig-name').value.trim();
    const district = form.querySelector('#elig-district').value.trim();
    const land = parseFloat(form.querySelector('#elig-land').value||'0');
    const crop = form.querySelector('#elig-crop').value;
    const isOilseed = ['Mustard','Soybean','Groundnut','Sunflower','Sesame'].includes(crop);
    const eligible = isOilseed && land >= 1 && !!name && !!district;
    const reason = !isOilseed ? 'Crop not in oilseeds.' : land<1 ? 'Minimum 1 acre required.' : 'Meets basic criteria.';
    return { eligible, reason };
  }

  return { renderList, loadAdminList, saveScheme, checkEligibility };
})();
