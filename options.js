// options.js
const $ = id => document.getElementById(id);

const renderList = (channels) => {
  const tbody = $('list');
  tbody.innerHTML = '';
  const keys = Object.keys(channels).sort();
  if (keys.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="3"><em>No channels configured.</em></td>';
    tbody.appendChild(tr);
    return;
  }
  keys.forEach(id => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${id}</td><td>${channels[id]}</td><td><button data-id="${id}" class="remove">Remove</button></td>`;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('.remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      chrome.storage.sync.get({ channels: {} }, (res) => {
        const ch = res.channels || {};
        delete ch[id];
        chrome.storage.sync.set({ channels: ch }, () => {
          renderList(ch);
        });
      });
    });
  });
};

document.addEventListener('DOMContentLoaded', () => {
  // load settings
  chrome.storage.sync.get({ defaultSpeed: 1.75, channels: {} }, (res) => {
    $('globalSpeed').value = res.defaultSpeed;
    renderList(res.channels || {});
  });

  $('saveGlobal').addEventListener('click', () => {
    const val = parseFloat($('globalSpeed').value);
    if (isNaN(val) || val <= 0) return alert('Enter a valid speed.');
    chrome.storage.sync.set({ defaultSpeed: val }, () => {
      alert('Global default saved.');
    });
  });

  $('addChannel').addEventListener('click', () => {
    const raw = $('channelInput').value.trim();
    const speed = parseFloat($('channelSpeed').value);
    if (!raw) return alert('Enter channel ID or URL.');
    if (isNaN(speed) || speed <= 0) return alert('Enter a valid speed.');

    let id = raw;
    try {
      if (raw.startsWith('http')) {
        const u = new URL(raw);
        const parts = u.pathname.split('/').filter(Boolean);
        if (parts[0] === 'channel' && parts[1]) {
          id = parts[1];
        } else {
          id = raw;
        }
      }
    } catch (e) {
      id = raw;
    }

    chrome.storage.sync.get({ channels: {} }, (res) => {
      const ch = res.channels || {};
      ch[id] = speed;
      chrome.storage.sync.set({ channels: ch }, () => {
        renderList(ch);
        $('channelInput').value = '';
        $('channelSpeed').value = '';
      });
    });
  });
});

