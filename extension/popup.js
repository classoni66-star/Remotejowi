const ids = ['name','email','phone','linkedin','github','location','skills'];

chrome.storage.local.get(ids, (data) => {
  ids.forEach(id => { if (data[id]) document.getElementById(id).value = data[id]; });
});

document.getElementById('save').addEventListener('click', () => {
  const data = {};
  ids.forEach(id => data[id] = document.getElementById(id).value.trim());
  chrome.storage.local.set(data, () => {
    document.getElementById('msg').textContent = 'Saved ✓';
    setTimeout(() => document.getElementById('msg').textContent = '', 1500);
  });
});
