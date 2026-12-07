// Opens a WebSocket for the selected chat. Reconnects and pulls missed messages (offline sync).
window.RealtimeChat = function (chatId, onMessage, onStatus) {
  var socket = null;
  var retry = 1000;
  var closed = false;

  function url() {
    var proto = location.protocol === 'https:' ? 'wss' : 'ws';
    return proto + '://' + location.host + '/ws/chat/' + chatId + '/';
  }

  function connect() {
    socket = new WebSocket(url());
    socket.onopen = function () {
      retry = 1000;
      onStatus && onStatus('online');
      // Pull anything that arrived while offline.
      window.api('/api/messages/undelivered/').then(function (res) {
        res.items.filter(function (m) { return m.chat_id === chatId; }).forEach(onMessage);
      }).catch(function () {});
    };
    socket.onmessage = function (ev) {
      var data = JSON.parse(ev.data);
      if (data.type === 'message') onMessage(data.message);
      if (data.type === 'status' || data.type === 'read') onStatus && onStatus(data);
    };
    socket.onclose = function () {
      onStatus && onStatus('offline');
      if (closed) return;
      setTimeout(connect, retry);
      retry = Math.min(retry * 2, 15000);
    };
  }

  connect();
  return {
    send: function (body) {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'message', body: body }));
        return true;
      }
      return false;
    },
    markRead: function () {
      if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'read' }));
    },
    close: function () { closed = true; if (socket) socket.close(); }
  };
};