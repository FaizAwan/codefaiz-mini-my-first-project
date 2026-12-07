// Sends the contact form to the server as JSON. Saves to the database, no page reload.
(function () {
  var form = document.getElementById('contactForm');
  if (!form) return;
  var status = document.getElementById('contactStatus');
  var button = document.getElementById('contactSubmit');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var data = Object.fromEntries(new FormData(form).entries());
    delete data.csrfmiddlewaretoken;
    status.textContent = '';
    button.disabled = true;
    try {
      var res = await window.api('/api/contact/', { method: 'POST', body: data });
      status.textContent = res.message;
      form.reset();
    } catch (err) {
      status.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  });
})();