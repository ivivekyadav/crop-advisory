// data.js - mock data access layer with caching
const DataAPI = (() => {
  const cache = {};
  const fetchJSON = async (path) => {
    if (cache[path]) return cache[path];
    const res = await fetch(path);
    if (!res.ok) throw new Error('Failed to load ' + path);
    const data = await res.json();
    cache[path] = data;
    return data;
  };
  return {
    getCrops: () => fetchJSON('data/crops.json'),
    getMarket: () => fetchJSON('data/market.json'),
    getUsers: () => fetchJSON('data/users.json'),
    getSchemes: async () => {
      const remote = await fetchJSON('data/schemes.json');
      const local = JSON.parse(localStorage.getItem('schemes_local')||'[]');
      return [...remote, ...local];
    },
    saveLocalScheme: async (scheme) => {
      const existing = JSON.parse(localStorage.getItem('schemes_local')||'[]');
      existing.push(scheme);
      localStorage.setItem('schemes_local', JSON.stringify(existing));
      return true;
    }
  };
})();
