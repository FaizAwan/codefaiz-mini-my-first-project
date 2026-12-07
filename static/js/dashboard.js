// Loads totals from the dashboard JSON endpoint and fills the cards.
(async function () {
  var err = document.getElementById('dashError');
  try {
    var res = await window.api('/app/api/dashboard/');
    var d = res.data;
    var map = {
      's-users': d.users, 's-contacts': d.contacts, 's-groups': d.groups, 's-chats': d.chats,
      's-messages': d.messages_total, 's-today': d.messages_today, 's-read': d.messages_read, 's-media': d.media_total
    };
    Object.keys(map).forEach(function (id) {
      document.getElementById(id).textContent = map[id];
    });
  } catch (e) {
    err.textContent = e.message;
  }
})();