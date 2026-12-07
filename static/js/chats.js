// Chats page: list the user's chats and delete a chat. Creating chats happens in Messages.
(async function () {
  var rows = document.getElementById('rows');
  var err = document.getElementById('pageError');
  async function load() {
    try {
      var res = await window.api('/app/api/chats/');
      rows.innerHTML = '';
      if (!res.items.length) {
        rows.innerHTML = '<tr><td colspan="3">No chats yet.</td></tr>';
        return;
      }
      res.items.forEach(function (c) {
        var tr = document.createElement('tr');
        tr.innerHTML = '<td></td><td></td><td class="actions"></td>';
        tr.children[0].textContent = c.kind === 'group' ? 'Group' : 'One-to-one';
        tr.children[1].textContent = new Date(c.updated_at).toLocaleString();
        var del = document.createElement('button');
        del.className = 'btn btn-ghost danger'; del.type = 'button'; del.textContent = 'Delete';
        del.addEventListener('click', async function () {
          if (!confirm('Delete this chat and its messages?')) return;
          try { await window.api('/app/api/chats/' + c.id + '/delete/', { method: 'POST' }); load(); }
          catch (e) { err.textContent = e.message; }
        });
        tr.children[2].appendChild(del);
        rows.appendChild(tr);
      });
    } catch (e) { err.textContent = e.message; }
  }
  load();
})();