// Contacts page: uses the shared CRUD helper.
window.CrudPage({
  listUrl: '/app/api/contacts/',
  createUrl: '/app/api/contacts/create/',
  updateUrl: function (id) { return '/app/api/contacts/' + id + '/update/'; },
  deleteUrl: function (id) { return '/app/api/contacts/' + id + '/delete/'; },
  fields: ['name', 'phone', 'email'],
  columns: ['name', 'phone', 'email']
});