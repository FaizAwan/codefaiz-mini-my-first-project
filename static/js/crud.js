// Shared helper for list pages: load, search, add, edit, delete. Every action uses fetch with CSRF.
window.CrudPage = function (options) {
  var rows = document.getElementById('rows');
  var form = document.getElementById('itemForm');
  var search = document.getElementById('searchBox');
  var errBox = document.getElementById('pageError');
  var addBtn = document.getElementById('addBtn');
  var cancel = document.getElementById('cancelBtn');
  var items = [];

  function show(message) { errBox.textContent = message || ''; }

  function render() {
    rows.innerHTML = '';
    if (!items.length) {
      var empty = document.createElement('tr');
      empty.innerHTML = '<td colspan="' + options.columns.length + 1 + '">No records found.</td>';
      rows.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var tr = document.createElement('tr');
      options.columns.forEach(function (col) {
        var td = document.createElement('td');
        td.textContent = item[col] == null ? '' : item[col];
        tr.appendChild(td);
      });
      var actions = document.createElement('td');
      actions.className = 'actions';
      if (options.canEdit !== false) {
        var edit = document.createElement('button');
        edit.className = 'btn btn-ghost'; edit.type = 'button'; edit.textContent = 'Edit';
        edit.addEventListener('click', function () { openForm(item); });
        actions.appendChild(edit);
      }
      var del = document.createElement('button');
      del.className = 'btn btn-ghost danger'; del.type = 'button'; del.textContent = 'Delete';
      del.addEventListener('click', function () { remove(item); });
      actions.appendChild(del);
      tr.appendChild(actions);
      rows.appendChild(tr);
    });
  }

  function openForm(item) {
    if (!form) return;
    form.hidden = false;
    form.reset();
    form.elements.id.value = item ? item.id : '';
    if (item) options.fields.forEach(function (f) { if (form.elements[f]) form.elements[f].value = item[f] || ''; });
    form.querySelector('input,select,textarea').focus();
  }

  function closeForm() { if (form) form.hidden = true; }

  async function load() {
    show('');
    try {
      var q = search ? search.value.trim() : '';
      var res = await window.api(options.listUrl + (q ? '?q=' + encodeURIComponent(q) : ''));
      items = res.items;
      render();
    } catch (e) { show(e.message); }
  }

  async function save(ev) {
    ev.preventDefault();
    var data = {};
    options.fields.forEach(function (f) { if (form.elements[f]) data[f] = form.elements[f].value; });
    var id = form.elements.id.value;
    try {
      var url = id ? options.updateUrl(id) : options.createUrl;
      await window.api(url, { method: 'POST', body: data });
      closeForm();
      await load();
    } catch (e) { show(e.message); }
  }

  async function remove(item) {
    if (!confirm('Delete this record?')) return;
    try {
      await window.api(options.deleteUrl(item.id), { method: 'POST' });
      await load();
    } catch (e) { show(e.message); }
  }

  if (addBtn) addBtn.addEventListener('click', function () { openForm(null); });
  if (cancel) cancel.addEventListener('click', closeForm);
  if (form) form.addEventListener('submit', save);
  if (search) {
    var timer;
    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(load, 250); });
  }
  load();
  return { reload: load };
};