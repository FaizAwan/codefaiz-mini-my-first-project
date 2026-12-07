// Messages page: list chats, load a thread, send with WebSocket, show ticks.
(async function () {
  var list = document.getElementById('chatList');
  var thread = document.getElementById('thread');
  var composer = document.getElementById('composer');
  var input = document.getElementById('bodyInput');
  var err = document.getElementById('pageError');
  var rt = null;
  var activeChat = null;

  function tick(status) {
    return status === 'read' ? '✓✓ read' : status === 'delivered' ? '✓✓' : '✓';
  }

  function addBubble(m) {
    if (!thread.dataset.open || Number(thread.dataset.open) !== m.chat_id) return;
    var div = document.createElement('div');
    div.className = 'bubble ' + (m.sender_id === window.CURRENT_USER_ID ? 'out' : 'in');
    div.dataset.id = m.id;
    div.textContent = m.body;
    var meta = document.createElement('small');
    meta.className = 'ticks';
    meta.textContent = ' ' + tick(m.status);
    div.appendChild(meta);
    thread.appendChild(div);
    thread.scrollTop = thread.scrollHeight;
  }

  function updateStatus(data) {
    if (data.message_id) {
      var el = thread.querySelector('[data-id="' + data.message_id + '"] .ticks');
      if (el) el.textContent = ' ' + tick(data.status);
    }
    if (data.type === 'read') {
      thread.querySelectorAll('.bubble.out .ticks').forEach(function (t) { t.textContent = ' ' + tick('read'); });
    }
  }

  async function openChat(chat) {
    activeChat = chat;
    if (rt) rt.close();
    thread.innerHTML = '';
    thread.dataset.open = chat.id;
    composer.hidden = false;
    var res = await window.api('/api/messages/chat/' + chat.id + '/');
    res.items.forEach(addBubble);
    rt = window.RealtimeChat(chat.id, addBubble, updateStatus);
    await window.api('/api/messages/chat/' + chat.id + '/read/', { method: 'POST' });
  }

  composer.addEventListener('submit', function (e) {
    e.preventDefault();
    var body = input.value.trim();
    if (!body || !rt) return;
    if (rt.send(body)) input.value = '';
    else err.textContent = 'You are offline. The message will send when you reconnect.';
  });

  async function loadChats() {
    try {
      var res = await window.api('/app/api/chats/');
      list.innerHTML = '';
      res.items.forEach(function (c) {
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-ghost chat-item';
        btn.textContent = (c.kind === 'group' ? 'Group #' : 'Chat #') + c.id;
        btn.addEventListener('click', function () { openChat(c); });
        li.appendChild(btn);
        list.appendChild(li);
      });
    } catch (e) { err.textContent = e.message; }
  }

  // Current user id is passed by the server through a data attribute on <body>.
  window.CURRENT_USER_ID = Number(document.body.dataset.userId || 0);
  loadChats();
})();