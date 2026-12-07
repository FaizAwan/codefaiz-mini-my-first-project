// Media page: list uploaded images and voice notes, filter by kind, delete with fetch.
(async function () {
  var grid = document.getElementById('grid');
  var select = document.getElementById('kindSelect');
  var err = document.getElementById('pageError');
  async function load() {
    err.textContent = '';
    try {
      var res = await window.api('/app/api/media/?kind=' + encodeURIComponent(select.value));
      grid.innerHTML = '';
      if (!res.items.length) { grid.textContent = 'No media found.'; return; }
      res.items.forEach(function (m) {
        var card = document.createElement('div');
        card.className = 'card media-card';
        if (m.kind === 'image') {
          var img = document.createElement('img');
          img.src = m.url; img.alt = 'Image shared in a chat'; img.loading = 'lazy';
          card.appendChild(img);
        } else {
          var audio = document.createElement('audio');
          audio.controls = true; audio.src = m.url;
          card.appendChild(audio);
        }
        var del = document.createElement('button');
        del.className = 'btn btn-ghost danger'; del.type = 'button'; del.textContent = 'Delete';
        del.addEventListener('click', async function () {
          if (!confirm('Delete this file?')) return;
          try { await window.api('/app/api/media/' + m.id + '/delete/', { method: 'POST' }); load(); }
          catch (e) { err.textContent = e.message; }
        });
        card.appendChild(del);
        grid.appendChild(card);
      });
    } catch (e) { err.textContent = e.message; }
  }
  select.addEventListener('change', load);
  load();
})();