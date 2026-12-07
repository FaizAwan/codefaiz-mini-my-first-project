// Groups page: uses the shared CRUD helper. Creating a group also creates its chat on the server.
window.CrudPage({
  listUrl: '/app/api/groups/',
  createUrl: '/app/api/groups/create/',
  updateUrl: function (id) { return '/app/api/groups/' + id + '/update/'; },
  deleteUrl: function (id) { return '/app/api/groups/' + id + '/delete/'; },
  fields: ['name', 'description'],
  columns: ['name', 'description', 'members']
});