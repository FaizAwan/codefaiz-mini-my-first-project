/* =========================================================
   app.js - Dashboard shell and all screens for each role.
   Screens: Dashboard, Students, Classes, Attendance,
   Fees & Challans, Exams, Results / Result Cards, Reports.
   Each feature has list+search, add, edit, delete.
   ========================================================= */
(async function () {
  await DB.seed();
  const session = Auth.requireRole('admin', 'teacher', 'student', 'parent');
  if (!session) return;

  const contentEl = document.getElementById('content');
  const navEl = document.getElementById('nav');
  document.getElementById('user-info').textContent = `${session.name} (${session.role})`;
  document.getElementById('logout-btn').addEventListener('click', () => Auth.logout());
  document.getElementById('menu-toggle').addEventListener('click', () =>
    document.getElementById('sidebar').classList.toggle('open'));

  /* ---------- Role-based menus: each role sees only its own pages ---------- */
  const MENUS = {
    admin: [
      ['dashboard', '📊 Dashboard'], ['students', '🧑‍🎓 Admissions / Students'], ['classes', '🏫 Classes'],
      ['attendance', '🗓 Attendance'], ['fees', '💳 Fees & Challans'], ['exams', '📝 Exams'],
      ['results', '🏅 Results & Result Cards'], ['reports', '🖨 Reports']
    ],
    teacher: [
      ['dashboard', '📊 Dashboard'], ['attendance', '🗓 Attendance'], ['exams', '📝 Exams'],
      ['results', '🏅 Enter Marks & Result Cards'], ['students', '🧑‍🎓 My Students'], ['reports', '🖨 Reports']
    ],
    student: [
      ['dashboard', '📊 My Dashboard'], ['myattendance', '🗓 My Attendance'],
      ['myresults', '🏅 My Result Card'], ['myfees', '💳 My Fees']
    ],
    parent: [
      ['dashboard', '📊 Child Dashboard'], ['myattendance', '🗓 Child Attendance'],
      ['myresults', '🏅 Child Result Card'], ['myfees', '💳 Child Fees & Challans']
    ]
  };

  const ROUTES = {};
  let currentRoute = null;

  function renderNav(active) {
    navEl.innerHTML = MENUS[session.role].map(([key, label]) =>
      `<a href="#${key}" class="${key === active ? 'active' : ''}" data-route="${key}">${label}</a>`
    ).join('');
    navEl.querySelectorAll('a').forEach(a => a.addEventListener('click', () =>
      document.getElementById('sidebar').classList.remove('open')));
  }

  function go() {
    const route = (location.hash || '#dashboard').slice(1);
    const allowed = MENUS[session.role].map(m => m[0]);
    const key = allowed.includes(route) ? route : 'dashboard';
    currentRoute = key;
    renderNav(key);
    contentEl.innerHTML = '';
    ROUTES[key]();
  }
  window.addEventListener('hashchange', go);

  /* Helpers used by many screens */
  const esc = Utils.esc;
  const classById = id => DB.get('classes', id);
  const studentById = id => DB.get('students', id);
  const className = id => { const c = classById(id); return c ? `${c.name}-${c.section}` : '-'; };
  const linkedStudentId = () => (session.role === 'student' || session.role === 'parent') ? session.linkId : null;

  /* Teachers see only students in classes they teach. Students/parents see only their child. */
  function visibleStudents() {
    const all = DB.list('students');
    if (session.role === 'admin') return all;
    if (session.role === 'teacher') {
      const myClassIds = DB.list('classes').filter(c => c.teacher === session.name).map(c => c.id);
      return all.filter(s => myClassIds.includes(s.classId));
    }
    return all.filter(s => s.id === linkedStudentId());
  }
  const canEdit = () => session.role === 'admin' || session.role === 'teacher';

  function page(title, actionsHtml = '') {
    return `<div class="page-head"><h2>${title}</h2><div class="actions">${actionsHtml}</div></div>`;
  }
  function confirmDelete(msg) { return window.confirm(msg || 'Delete this record? This cannot be undone.'); }

  /* Generic list + search table renderer */
  function searchBox(id, placeholder) {
    return `<div class="toolbar no-print"><input id="${id}" type="search" placeholder="${placeholder}"></div>`;
  }
  function wireSearch(inputId, tbodyId, rowsFn) {
    const input = document.getElementById(inputId);
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      document.querySelectorAll(`#${tbodyId} tr[data-search]`).forEach(tr => {
        tr.style.display = tr.dataset.search.includes(q) ? '' : 'none';
      });
    });
  }

  /* =====================================================
     DASHBOARD
     ===================================================== */
  ROUTES.dashboard = function () {
    if (session.role === 'admin' || session.role === 'teacher') return adminDashboard();
    return childDashboard();
  };

  function adminDashboard() {
    const students = visibleStudents();
    const ids = students.map(s => s.id);
    const att = DB.list('attendance').filter(a => ids.includes(a.studentId));
    const fees = DB.list('fees').filter(f => ids.includes(f.studentId));
    const results = DB.list('results').filter(r => ids.includes(r.studentId));
    const totalFee = Utils.sum(fees, f => f.amount);
    const totalPaid = Utils.sum(fees, f => f.paid);
    const totalDue = Utils.sum(fees, f => Utils.feeBalance(f));
    const attPct = Utils.attendancePercent(att);
    const avgMarks = results.length ? Utils.sum(results, r => {
      const exam = DB.get('exams', r.examId);
      return exam ? Utils.percent(r.marks, exam.totalMarks) : 0;
    }) / results.length : 0;

    contentEl.innerHTML = page(`Welcome, ${esc(session.name)}`) + `
      <div class="grid">
        <div class="card stat"><div class="muted">Students</div><div class="value">${students.length}</div></div>
        <div class="card stat green"><div class="muted">Classes</div><div class="value">${DB.list('classes').length}</div></div>
        <div class="card stat orange"><div class="muted">Attendance %</div><div class="value">${attPct}%</div></div>
        <div class="card stat purple"><div class="muted">Avg. Exam %</div><div class="value">${avgMarks.toFixed(1)}%</div></div>
        <div class="card stat"><div class="muted">Total Fees</div><div class="value small">${Utils.money(totalFee)}</div></div>
        <div class="card stat green"><div class="muted">Collected</div><div class="value small">${Utils.money(totalPaid)}</div></div>
        <div class="card stat red"><div class="muted">Outstanding</div><div class="value small">${Utils.money(totalDue)}</div></div>
      </div>
      <div class="card"><h3>Attendance by student</h3>${attendanceBars(students)}</div>`;
  }

  function attendanceBars(students) {
    if (!students.length) return '<div class="empty">No students yet.</div>';
    return students.map(s => {
      const pct = Utils.attendancePercent(DB.list('attendance').filter(a => a.studentId === s.id));
      return `<div style="margin-bottom:.8rem"><div class="small">${esc(s.name)} - <strong>${pct}%</strong></div>
        <div class="bar"><span style="width:${pct}%"></span></div></div>`;
    }).join('');
  }

  function childDashboard() {
    const s = studentById(linkedStudentId());
    if (!s) { contentEl.innerHTML = page('Dashboard') + '<div class="card empty">No linked student record.</div>'; return; }
    const att = DB.list('attendance').filter(a => a.studentId === s.id);
    const fees = DB.list('fees').filter(f => f.studentId === s.id);
    const due = Utils.sum(fees, f => Utils.feeBalance(f));
    contentEl.innerHTML = page(`Hello, ${esc(session.name)}`) + `
      <div class="grid">
        <div class="card stat"><div class="muted">Student</div><div class="value small">${esc(s.name)}</div><div class="small muted">${className(s.classId)} | Roll ${esc(s.rollNo)}</div></div>
        <div class="card stat orange"><div class="muted">Attendance</div><div class="value">${Utils.attendancePercent(att)}%</div></div>
        <div class="card stat red"><div class="muted">Fees Due</div><div class="value small">${Utils.money(due)}</div></div>
      </div>
      <div class="card"><h3>Attendance</h3>
        <div class="bar"><span style="width:${Utils.attendancePercent(att)}%"></span></div></div>`;
  }

  /* =====================================================
     STUDENTS / ADMISSIONS (add, edit, delete, search)
     ===================================================== */
  ROUTES.students = function () {
    if (!canEdit() && session.role !== 'teacher') return;
    const canWrite = session.role === 'admin';
    const rows = visibleStudents();
    contentEl.innerHTML = page('Admissions / Students',
      canWrite ? `<a class="btn btn-primary" href="#students-add">+ New Admission</a>` : '') +
      searchBox('s-search', 'Search by name, roll no, parent or phone...') +
      `<div class="table-wrap"><table><thead><tr>
        <th>Roll</th><th>Name</th><th>Class</th><th>Gender</th><th>Parent</th><th>Phone</th><th>Status</th><th class="no-print">Actions</th>
      </tr></thead><tbody id="s-body">
      ${rows.map(s => `<tr data-search="${esc((s.name + ' ' + s.rollNo + ' ' + s.parent + ' ' + s.phone).toLowerCase())}">
        <td>${esc(s.rollNo)}</td><td>${esc(s.name)}</td><td>${className(s.classId)}</td><td>${esc(s.gender)}</td>
        <td>${esc(s.parent)}</td><td>${esc(s.phone)}</td>
        <td><span class="badge ${s.status === 'Active' ? 'ok' : 'warn'}">${esc(s.status)}</span></td>
        <td class="no-print actions">
          <a class="btn btn-small btn-primary" href="#students-view/${s.id}">View</a>
          ${canWrite ? `<a class="btn btn-small btn-warn" href="#students-edit/${s.id}">Edit</a>
          <button class="btn btn-small btn-danger" data-del="${s.id}">Delete</button>` : ''}
        </td></tr>`).join('') || `<tr><td colspan="8" class="empty">No students found.</td></tr>`}
      </tbody></table></div>`;
    wireSearch('s-search', 's-body');
    contentEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirmDelete('Delete this student and their attendance, fees and results?')) {
        const id = Number(b.dataset.del);
        DB.remove('students', id);
        DB.saveAll('attendance', DB.list('attendance').filter(a => a.studentId !== id));
        DB.saveAll('fees', DB.list('fees').filter(f => f.studentId !== id));
        DB.saveAll('results', DB.list('results').filter(r => r.studentId !== id));
        ROUTES.students();
      }
    }));
  };

  ROUTES['students-add'] = () => studentForm(null);
  ROUTES['students-edit'] = null; // handled by hash parser below
  ROUTES['students-view'] = null;

  function studentForm(s) {
    const isEdit = !!s;
    const classOpts = DB.list('classes').map(c =>
      `<option value="${c.id}" ${s && s.classId === c.id ? 'selected' : ''}>${esc(c.name)}-${esc(c.section)}</option>`).join('');
    contentEl.innerHTML = page(isEdit ? 'Edit Student' : 'New Admission') + `
      <form class="card" id="s-form">
        <div class="form-grid">
          <label>Full name *<input name="name" required value="${esc(s?.name || '')}"></label>
          <label>Roll no *<input name="rollNo" required value="${esc(s?.rollNo || '')}"></label>
          <label>Class *<select name="classId" required>${classOpts}</select></label>
          <label>Gender<select name="gender">
            ${['Male', 'Female'].map(g => `<option ${s?.gender === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
          <label>Date of birth<input type="date" name="dob" value="${esc(s?.dob || '')}"></label>
          <label>Parent name<input name="parent" value="${esc(s?.parent || '')}"></label>
          <label>Phone<input name="phone" value="${esc(s?.phone || '')}"></label>
          <label>Address<input name="address" value="${esc(s?.address || '')}"></label>
          <label>Status<select name="status">
            ${['Active', 'Inactive'].map(g => `<option ${s?.status === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        </div>
        <p class="error" id="s-err"></p>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">${isEdit ? 'Save Changes' : 'Admit Student'}</button>
          <a class="btn" href="#students">Cancel</a>
        </div>
      </form>`;
    document.getElementById('s-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target).entries());
      f.classId = Number(f.classId);
      if (!f.name.trim() || !f.rollNo.trim()) { document.getElementById('s-err').textContent = 'Name and roll no are required.'; return; }
      const dupe = DB.list('students').find(x => x.rollNo === f.rollNo.trim() && x.id !== (s?.id));
      if (dupe) { document.getElementById('s-err').textContent = 'Roll no already exists.'; return; }
      if (isEdit) DB.update('students', s.id, f); else DB.insert('students', f);
      location.hash = '#students';
    });
  }

  function studentView(id) {
    const s = studentById(id);
    if (!s) { contentEl.innerHTML = page('Student') + '<div class="card empty">Not found.</div>'; return; }
    const att = DB.list('attendance').filter(a => a.studentId === s.id);
    contentEl.innerHTML = page(`Student: ${esc(s.name)}`,
      `<button class="btn btn-primary" onclick="window.print()">Print</button>`) + `
      <div class="printable" id="print-area">
        <div class="doc-head"><h2>Student Profile</h2><div class="muted">${esc(s.name)} | Roll ${esc(s.rollNo)}</div></div>
        <table class="doc-table"><tbody>
          <tr><th>Class</th><td>${className(s.classId)}</td><th>Gender</th><td>${esc(s.gender)}</td></tr>
          <tr><th>DOB</th><td>${Utils.fmtDate(s.dob)}</td><th>Status</th><td>${esc(s.status)}</td></tr>
          <tr><th>Parent</th><td>${esc(s.parent)}</td><th>Phone</th><td>${esc(s.phone)}</td></tr>
          <tr><th>Address</th><td colspan="3">${esc(s.address)}</td></tr>
          <tr><th>Attendance</th><td colspan="3">${Utils.attendancePercent(att)}% (${att.length} days recorded)</td></tr>
        </tbody></table>
      </div>`;
  }

  /* =====================================================
     CLASSES (add, edit, delete, search)
     ===================================================== */
  ROUTES.classes = function () {
    if (session.role !== 'admin') return forbidden();
    const rows = DB.list('classes');
    contentEl.innerHTML = page('Classes', `<a class="btn btn-primary" href="#classes-add">+ New Class</a>`) +
      searchBox('c-search', 'Search class, section or teacher...') +
      `<div class="table-wrap"><table><thead><tr><th>Class</th><th>Section</th><th>Teacher</th><th>Room</th><th>Students</th><th class="no-print">Actions</th></tr></thead>
      <tbody id="c-body">${rows.map(c => {
        const count = DB.list('students').filter(s => s.classId === c.id).length;
        return `<tr data-search="${esc((c.name + ' ' + c.section + ' ' + c.teacher).toLowerCase())}">
          <td>${esc(c.name)}</td><td>${esc(c.section)}</td><td>${esc(c.teacher)}</td><td>${esc(c.room)}</td><td>${count}</td>
          <td class="no-print actions"><a class="btn btn-small btn-warn" href="#classes-edit/${c.id}">Edit</a>
          <button class="btn btn-small btn-danger" data-del="${c.id}">Delete</button></td></tr>`;
      }).join('') || `<tr><td colspan="6" class="empty">No classes yet.</td></tr>`}</tbody></table></div>`;
    wireSearch('c-search', 'c-body');
    contentEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      const id = Number(b.dataset.del);
      if (DB.list('students').some(s => s.classId === id)) { alert('Move or delete the students in this class first.'); return; }
      if (confirmDelete('Delete this class?')) { DB.remove('classes', id); ROUTES.classes(); }
    }));
  };

  function classForm(c) {
    const isEdit = !!c;
    contentEl.innerHTML = page(isEdit ? 'Edit Class' : 'New Class') + `
      <form class="card" id="c-form"><div class="form-grid">
        <label>Class name *<input name="name" required value="${esc(c?.name || '')}"></label>
        <label>Section *<input name="section" required value="${esc(c?.section || '')}"></label>
        <label>Class teacher<input name="teacher" value="${esc(c?.teacher || '')}"></label>
        <label>Room<input name="room" value="${esc(c?.room || '')}"></label>
      </div><p class="error" id="c-err"></p>
      <div class="form-actions"><button class="btn btn-primary">${isEdit ? 'Save' : 'Create Class'}</button>
      <a class="btn" href="#classes">Cancel</a></div></form>`;
    document.getElementById('c-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target).entries());
      if (!f.name.trim() || !f.section.trim()) { document.getElementById('c-err').textContent = 'Name and section are required.'; return; }
      if (isEdit) DB.update('classes', c.id, f); else DB.insert('classes', f);
      location.hash = '#classes';
    });
  }

  /* =====================================================
     ATTENDANCE (mark, edit, delete, search, % correct)
     ===================================================== */
  ROUTES.attendance = function () {
    if (session.role === 'parent' || session.role === 'student') return ROUTES.myattendance();
    const students = visibleStudents();
    const rows = DB.list('attendance').filter(a => students.some(s => s.id === a.studentId))
      .sort((a, b) => b.date.localeCompare(a.date));
    contentEl.innerHTML = page('Attendance', `<a class="btn btn-primary" href="#attendance-add">+ Mark Attendance</a>`) +
      searchBox('a-search', 'Search by student name, date or status...') +
      `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Student</th><th>Class</th><th>Status</th><th class="no-print">Actions</th></tr></thead>
      <tbody id="a-body">${rows.map(a => {
        const s = studentById(a.studentId);
        return `<tr data-search="${esc(((s?.name || '') + ' ' + a.date + ' ' + a.status).toLowerCase())}">
          <td>${Utils.fmtDate(a.date)}</td><td>${esc(s?.name || '-')}</td><td>${className(a.classId)}</td>
          <td><span class="badge ${a.status === 'Present' ? 'ok' : a.status === 'Late' ? 'warn' : 'bad'}">${a.status}</span></td>
          <td class="no-print actions"><a class="btn btn-small btn-warn" href="#attendance-edit/${a.id}">Edit</a>
          <button class="btn btn-small btn-danger" data-del="${a.id}">Delete</button></td></tr>`;
      }).join('') || `<tr><td colspan="5" class="empty">No attendance yet.</td></tr>`}</tbody></table></div>
      <div class="card"><h3>Attendance % per student</h3>${attendanceBars(students)}</div>`;
    wireSearch('a-search', 'a-body');
    contentEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirmDelete('Delete this attendance record?')) { DB.remove('attendance', b.dataset.del); ROUTES.attendance(); }
    }));
  };

  function attendanceForm(a) {
    const isEdit = !!a;
    const students = visibleStudents();
    contentEl.innerHTML = page(isEdit ? 'Edit Attendance' : 'Mark Attendance') + `
      <form class="card" id="at-form"><div class="form-grid">
        <label>Student *<select name="studentId" required>${students.map(s =>
          `<option value="${s.id}" ${a?.studentId === s.id ? 'selected' : ''}>${esc(s.name)} (${esc(s.rollNo)})</option>`).join('')}</select></label>
        <label>Date *<input type="date" name="date" required value="${esc(a?.date || new Date().toISOString().slice(0, 10))}"></label>
        <label>Status *<select name="status">${['Present', 'Absent', 'Late'].map(x =>
          `<option ${a?.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      </div><p class="error" id="at-err"></p>
      <div class="form-actions"><button class="btn btn-primary">${isEdit ? 'Save' : 'Save Attendance'}</button>
      <a class="btn" href="#attendance">Cancel</a></div></form>`;
    document.getElementById('at-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target).entries());
      f.studentId = Number(f.studentId);
      const s = studentById(f.studentId);
      f.classId = s.classId;
      const dupe = DB.list('attendance').find(x => x.studentId === f.studentId && x.date === f.date && x.id !== a?.id);
      if (dupe) { document.getElementById('at-err').textContent = 'Attendance for this student on this date already exists.'; return; }
      if (isEdit) DB.update('attendance', a.id, f); else DB.insert('attendance', f);
      location.hash = '#attendance';
    });
  }

  ROUTES.myattendance = function () {
    const sid = linkedStudentId();
    const s = studentById(sid);
    const rows = DB.list('attendance').filter(a => a.studentId === sid).sort((a, b) => b.date.localeCompare(a.date));
    const pct = Utils.attendancePercent(rows);
    const present = rows.filter(r => r.status === 'Present').length;
    const late = rows.filter(r => r.status === 'Late').length;
    const absent = rows.filter(r => r.status === 'Absent').length;
    contentEl.innerHTML = page(`Attendance: ${esc(s?.name || '')}`,
      `<button class="btn btn-primary no-print" onclick="window.print()">Print Report</button>`) + `
      <div class="printable" id="print-area">
        <div class="doc-head"><h2>Attendance Report</h2><div class="muted">${esc(s?.name || '')} | ${className(s?.classId)}</div></div>
        <div class="grid">
          <div class="card stat green"><div class="muted">Present</div><div class="value">${present}</div></div>
          <div class="card stat orange"><div class="muted">Late</div><div class="value">${late}</div></div>
          <div class="card stat red"><div class="muted">Absent</div><div class="value">${absent}</div></div>
          <div class="card stat"><div class="muted">Attendance %</div><div class="value">${pct}%</div></div>
        </div>
        <div class="table-wrap"><table><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>
          ${rows.map(r => `<tr><td>${Utils.fmtDate(r.date)}</td><td>${r.status}</td></tr>`).join('') || '<tr><td colspan="2" class="empty">No records.</td></tr>'}
        </tbody></table></div>
      </div>`;
  };

  /* =====================================================
     FEES & CHALLANS (add, edit, delete, search, totals correct)
     ===================================================== */
  ROUTES.fees = function () {
    if (session.role !== 'admin') return forbidden();
    const fees = DB.list('fees');
    const totalAmount = Utils.sum(fees, f => f.amount);
    const totalPaid = Utils.sum(fees, f => f.paid);
    const totalDue = Utils.sum(fees, f => Utils.feeBalance(f));
    contentEl.innerHTML = page('Fees & Challans', `<a class="btn btn-primary" href="#fees-add">+ New Fee</a>`) +
      `<div class="grid">
        <div class="card stat"><div class="muted">Total billed</div><div class="value small">${Utils.money(totalAmount)}</div></div>
        <div class="card stat green"><div class="muted">Collected</div><div class="value small">${Utils.money(totalPaid)}</div></div>
        <div class="card stat red"><div class="muted">Outstanding</div><div class="value small">${Utils.money(totalDue)}</div></div>
      </div>` +
      searchBox('f-search', 'Search by student, term, fee type or status...') +
      `<div class="table-wrap"><table><thead><tr><th>Student</th><th>Term</th><th>Type</th><th>Amount</th><th>Paid</th><th>Balance</th><th>Status</th><th class="no-print">Actions</th></tr></thead>
      <tbody id="f-body">${fees.map(f => {
        const s = studentById(f.studentId);
        const st = Utils.feeStatus(f);
        return `<tr data-search="${esc(((s?.name || '') + ' ' + f.term + ' ' + f.feeType + ' ' + st).toLowerCase())}">
          <td>${esc(s?.name || '-')}</td><td>${esc(f.term)}</td><td>${esc(f.feeType)}</td>
          <td>${Utils.money(f.amount)}</td><td>${Utils.money(f.paid)}</td><td>${Utils.money(Utils.feeBalance(f))}</td>
          <td><span class="badge ${st === 'Paid' ? 'ok' : st === 'Partial' ? 'warn' : 'bad'}">${st}</span></td>
          <td class="no-print actions">
            <a class="btn btn-small btn-primary" href="#challan/${f.id}">Challan</a>
            <a class="btn btn-small btn-warn" href="#fees-edit/${f.id}">Edit</a>
            <button class="btn btn-small btn-danger" data-del="${f.id}">Delete</button></td></tr>`;
      }).join('') || `<tr><td colspan="8" class="empty">No fee records.</td></tr>`}</tbody></table></div>`;
    wireSearch('f-search', 'f-body');
    contentEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirmDelete('Delete this fee record?')) { DB.remove('fees', b.dataset.del); ROUTES.fees(); }
    }));
  };

  function feeForm(f) {
    const isEdit = !!f;
    const students = DB.list('students');
    contentEl.innerHTML = page(isEdit ? 'Edit Fee' : 'New Fee') + `
      <form class="card" id="fee-form"><div class="form-grid">
        <label>Student *<select name="studentId" required>${students.map(s =>
          `<option value="${s.id}" ${f?.studentId === s.id ? 'selected' : ''}>${esc(s.name)} (${esc(s.rollNo)})</option>`).join('')}</select></label>
        <label>Term *<input name="term" required value="${esc(f?.term || '')}" placeholder="e.g. Feb 2025"></label>
        <label>Fee type *<select name="feeType">${['Tuition', 'Transport', 'Exam', 'Library', 'Other'].map(x =>
          `<option ${f?.feeType === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label>Amount *<input type="number" min="0" name="amount" required value="${f?.amount ?? ''}"></label>
        <label>Paid so far<input type="number" min="0" name="paid" value="${f?.paid ?? 0}"></label>
        <label>Due date<input type="date" name="dueDate" value="${esc(f?.dueDate || '')}"></label>
      </div><p class="error" id="fee-err"></p>
      <div class="form-actions"><button class="btn btn-primary">${isEdit ? 'Save' : 'Create Fee'}</button>
      <a class="btn" href="#fees">Cancel</a></div></form>`;
    document.getElementById('fee-form').addEventListener('submit', e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target).entries());
      d.studentId = Number(d.studentId);
      d.amount = Number(d.amount);
      d.paid = Number(d.paid || 0);
      if (d.amount < 0 || d.paid < 0) { document.getElementById('fee-err').textContent = 'Amounts cannot be negative.'; return; }
      if (d.paid > d.amount) { document.getElementById('fee-err').textContent = 'Paid cannot be more than the amount.'; return; }
      if (isEdit) DB.update('fees', f.id, d); else DB.insert('fees', d);
      location.hash = '#fees';
    });
  }

  /* Challan: a printable fee voucher for one fee record */
  function challan(id) {
    const f = DB.get('fees', id);
    const s = f && studentById(f.studentId);
    if (!f || !s) { contentEl.innerHTML = page('Challan') + '<div class="card empty">Not found.</div>'; return; }
    const balance = Utils.feeBalance(f);
    const back = session.role === 'admin' ? '#fees' : '#myfees';
    contentEl.innerHTML = page('Fee Challan', `<button class="btn btn-primary" id="print-btn">Print Challan</button>
      <a class="btn" href="${back}">Back</a>`) + `
      <div class="printable" id="print-area">
        <div class="doc-head"><h2>Fee Challan</h2><div class="muted">Term: ${esc(f.term)} | Due: ${Utils.fmtDate(f.dueDate)}</div></div>
        <p><strong>Student:</strong> ${esc(s.name)} | <strong>Roll:</strong> ${esc(s.rollNo)} | <strong>Class:</strong> ${className(s.classId)}</p>
        <table class="doc-table"><thead><tr><th>Description</th><th>Amount</th></tr></thead><tbody>
          <tr><td>${esc(f.feeType)} fee</td><td>${Utils.money(f.amount)}</td></tr>
          <tr><td>Paid so far</td><td>${Utils.money(f.paid)}</td></tr>
          <tr class="total-row"><td>Balance payable</td><td>${Utils.money(balance)}</td></tr>
        </tbody></table>
        <p class="small muted">Status: ${Utils.feeStatus(f)}. Please pay before the due date.</p>
      </div>`;
    document.getElementById('print-btn').addEventListener('click', () => window.print());
  }

  /* =====================================================
     EXAMS (add, edit, delete, search)
     ===================================================== */
  ROUTES.exams = function () {
    if (session.role === 'student' || session.role === 'parent') return forbidden();
    const exams = DB.list('exams');
    contentEl.innerHTML = page('Exams', `<a class="btn btn-primary" href="#exams-add">+ New Exam</a>`) +
      searchBox('e-search', 'Search exam name, subject or class...') +
      `<div class="table-wrap"><table><thead><tr><th>Exam</th><th>Subject</th><th>Class</th><th>Total marks</th><th>Date</th><th class="no-print">Actions</th></tr></thead>
      <tbody id="e-body">${exams.map(e => `<tr data-search="${esc((e.name + ' ' + e.subject + ' ' + className(e.classId)).toLowerCase())}">
        <td>${esc(e.name)}</td><td>${esc(e.subject)}</td><td>${className(e.classId)}</td><td>${e.totalMarks}</td><td>${Utils.fmtDate(e.date)}</td>
        <td class="no-print actions"><a class="btn btn-small btn-warn" href="#exams-edit/${e.id}">Edit</a>
        <button class="btn btn-small btn-danger" data-del="${e.id}">Delete</button></td></tr>`).join('') ||
        `<tr><td colspan="6" class="empty">No exams yet.</td></tr>`}</tbody></table></div>`;
    wireSearch('e-search', 'e-body');
    contentEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      const id = Number(b.dataset.del);
      if (confirmDelete('Delete this exam and all its marks?')) {
        DB.remove('exams', id);
        DB.saveAll('results', DB.list('results').filter(r => r.examId !== id));
        ROUTES.exams();
      }
    }));
  };

  function examForm(e) {
    const isEdit = !!e;
    contentEl.innerHTML = page(isEdit ? 'Edit Exam' : 'New Exam') + `
      <form class="card" id="ex-form"><div class="form-grid">
        <label>Exam name *<input name="name" required value="${esc(e?.name || '')}" placeholder="e.g. Mid Term"></label>
        <label>Subject *<input name="subject" required value="${esc(e?.subject || '')}"></label>
        <label>Class *<select name="classId">${DB.list('classes').map(c =>
          `<option value="${c.id}" ${e?.classId === c.id ? 'selected' : ''}>${esc(c.name)}-${esc(c.section)}</option>`).join('')}</select></label>
        <label>Total marks *<input type="number" min="1" name="totalMarks" required value="${e?.totalMarks ?? 100}"></label>
        <label>Date<input type="date" name="date" value="${esc(e?.date || '')}"></label>
      </div><p class="error" id="ex-err"></p>
      <div class="form-actions"><button class="btn btn-primary">${isEdit ? 'Save' : 'Create Exam'}</button>
      <a class="btn" href="#exams">Cancel</a></div></form>`;
    document.getElementById('ex-form').addEventListener('submit', ev => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(ev.target).entries());
      d.classId = Number(d.classId);
      d.totalMarks = Number(d.totalMarks);
      if (d.totalMarks <= 0) { document.getElementById('ex-err').textContent = 'Total marks must be greater than zero.'; return; }
      if (isEdit) DB.update('exams', e.id, d); else DB.insert('exams', d);
      location.hash = '#exams';
    });
  }

  /* =====================================================
     RESULTS (enter marks, edit, delete, search, result cards)
     ===================================================== */
  ROUTES.results = function () {
    if (session.role === 'student' || session.role === 'parent') return ROUTES.myresults();
    const students = visibleStudents();
    const ids = students.map(s => s.id);
    const rows = DB.list('results').filter(r => ids.includes(r.studentId));
    contentEl.innerHTML = page('Results & Result Cards', `<a class="btn btn-primary" href="#results-add">+ Enter Marks</a>`) +
      searchBox('r-search', 'Search by student, exam or subject...') +
      `<div class="table-wrap"><table><thead><tr><th>Student</th><th>Exam</th><th>Subject</th><th>Marks</th><th>%</th><th>Grade</th><th class="no-print">Actions</th></tr></thead>
      <tbody id="r-body">${rows.map(r => {
        const s = studentById(r.studentId), e = DB.get('exams', r.examId);
        const pct = Utils.percent(r.marks, e?.totalMarks);
        return `<tr data-search="${esc(((s?.name || '') + ' ' + (e?.name || '') + ' ' + (e?.subject || '')).toLowerCase())}">
          <td>${esc(s?.name || '-')}</td><td>${esc(e?.name || '-')}</td><td>${esc(e?.subject || '-')}</td>
          <td>${r.marks} / ${e?.totalMarks}</td><td>${pct}%</td><td>${Utils.grade(pct)}</td>
          <td class="no-print actions"><a class="btn btn-small btn-warn" href="#results-edit/${r.id}">Edit</a>
          <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button></td></tr>`;
      }).join('') || `<tr><td colspan="7" class="empty">No marks yet.</td></tr>`}</tbody></table></div>
      <div class="card"><h3>Result cards</h3>
        ${students.map(s => `<a class="btn btn-small btn-primary" href="#resultcard/${s.id}" style="margin:.2rem">${esc(s.name)}</a>`).join('') || 'No students.'}
      </div>`;
    wireSearch('r-search', 'r-body');
    contentEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirmDelete('Delete these marks?')) { DB.remove('results', b.dataset.del); ROUTES.results(); }
    }));
  };

  function resultForm(r) {
    const isEdit = !!r;
    const students = visibleStudents();
    const exams = DB.list('exams');
    contentEl.innerHTML = page(isEdit ? 'Edit Marks' : 'Enter Marks') + `
      <form class="card" id="res-form"><div class="form-grid">
        <label>Student *<select name="studentId">${students.map(s =>
          `<option value="${s.id}" ${r?.studentId === s.id ? 'selected' : ''}>${esc(s.name)} (${esc(s.rollNo)})</option>`).join('')}</select></label>
        <label>Exam *<select name="examId">${exams.map(e =>
          `<option value="${e.id}" ${r?.examId === e.id ? 'selected' : ''}>${esc(e.name)} - ${esc(e.subject)} (out of ${e.totalMarks})</option>`).join('')}</select></label>
        <label>Marks obtained *<input type="number" min="0" name="marks" required value="${r?.marks ?? ''}"></label>
      </div><p class="error" id="res-err"></p>
      <div class="form-actions"><button class="btn btn-primary">${isEdit ? 'Save' : 'Save Marks'}</button>
      <a class="btn" href="#results">Cancel</a></div></form>`;
    document.getElementById('res-form').addEventListener('submit', ev => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(ev.target).entries());
      d.studentId = Number(d.studentId); d.examId = Number(d.examId); d.marks = Number(d.marks);
      const exam = DB.get('exams', d.examId);
      if (d.marks < 0 || d.marks > exam.totalMarks) {
        document.getElementById('res-err').textContent = `Marks must be between 0 and ${exam.totalMarks}.`; return;
      }
      const dupe = DB.list('results').find(x => x.studentId === d.studentId && x.examId === d.examId && x.id !== r?.id);
      if (dupe) { document.getElementById('res-err').textContent = 'Marks for this student and exam already exist.'; return; }
      if (isEdit) DB.update('results', r.id, d); else DB.insert('results', d);
      location.hash = '#results';
    });
  }

  /* Result card: all subjects for one student, totals and overall % */
  function resultCard(studentId) {
    const s = studentById(studentId);
    if (!s) { contentEl.innerHTML = page('Result card') + '<div class="card empty">Not found.</div>'; return; }
    const results = DB.list('results').filter(r => r.studentId === s.id);
    let totalMarks = 0, totalObtained = 0;
    const lines = results.map(r => {
      const e = DB.get('exams', r.examId);
      totalMarks += Number(e.totalMarks);
      totalObtained += Number(r.marks);
      const pct = Utils.percent(r.marks, e.totalMarks);
      return `<tr><td>${esc(e.name)}</td><td>${esc(e.subject)}</td><td>${e.totalMarks}</td><td>${r.marks}</td><td>${pct}%</td><td>${Utils.grade(pct)}</td></tr>`;
    }).join('');
    const overallPct = Utils.percent(totalObtained, totalMarks);
    const back = session.role === 'admin' || session.role === 'teacher' ? '#results' : '#myresults';
    contentEl.innerHTML = page('Result Card', `<button class="btn btn-primary" id="print-btn">Print Result Card</button>
      <a class="btn" href="${back}">Back</a>`) + `
      <div class="printable" id="print-area">
        <div class="doc-head"><h2>Result Card</h2><div class="muted">${esc(s.name)} | Roll ${esc(s.rollNo)} | ${className(s.classId)}</div></div>
        <table class="doc-table"><thead><tr><th>Exam</th><th>Subject</th><th>Total</th><th>Obtained</th><th>%</th><th>Grade</th></tr></thead>
        <tbody>${lines || '<tr><td colspan="6" class="empty">No results yet.</td></tr>'}
          <tr class="total-row"><td colspan="2">Total</td><td>${totalMarks}</td><td>${totalObtained}</td><td>${overallPct}%</td><td>${Utils.grade(overallPct)}</td></tr>
        </tbody></table>
        <p class="small muted">Grading: A+ 90+, A 80+, B 70+, C 60+, D 50+, F below 50.</p>
      </div>`;
    document.getElementById('print-btn').addEventListener('click', () => window.print());
  }

  ROUTES.myresults = function () {
    const s = studentById(linkedStudentId());
    if (!s) return forbidden();
    resultCard(s.id);
  };

  ROUTES.myfees = function () {
    const sid = linkedStudentId();
    const s = studentById(sid);
    const fees = DB.list('fees').filter(f => f.studentId === sid);
    const total = Utils.sum(fees, f => f.amount), paid = Utils.sum(fees, f => f.paid), due = Utils.sum(fees, f => Utils.feeBalance(f));
    contentEl.innerHTML = page(`Fees: ${esc(s?.name || '')}`) + `
      <div class="grid">
        <div class="card stat"><div class="muted">Total</div><div class="value small">${Utils.money(total)}</div></div>
        <div class="card stat green"><div class="muted">Paid</div><div class="value small">${Utils.money(paid)}</div></div>
        <div class="card stat red"><div class="muted">Due</div><div class="value small">${Utils.money(due)}</div></div>
      </div>
      <div class="table-wrap"><table><thead><tr><th>Term</th><th>Type</th><th>Amount</th><th>Paid</th><th>Balance</th><th>Status</th><th class="no-print">Challan</th></tr></thead>
      <tbody>${fees.map(f => `<tr><td>${esc(f.term)}</td><td>${esc(f.feeType)}</td><td>${Utils.money(f.amount)}</td>
        <td>${Utils.money(f.paid)}</td><td>${Utils.money(Utils.feeBalance(f))}</td><td>${Utils.feeStatus(f)}</td>
        <td class="no-print"><a class="btn btn-small btn-primary" href="#challan/${f.id}">View</a></td></tr>`).join('') ||
        '<tr><td colspan="7" class="empty">No fees.</td></tr>'}</tbody></table></div>`;
  };

  /* =====================================================
     REPORTS (printable summary for admin and teacher)
     ===================================================== */
  ROUTES.reports = function () {
    const students = visibleStudents();
    const ids = students.map(s => s.id);
    const att = DB.list('attendance').filter(a => ids.includes(a.studentId));
    const fees = DB.list('fees').filter(f => ids.includes(f.studentId));
    const results = DB.list('results').filter(r => ids.includes(r.studentId));
    contentEl.innerHTML = page('Reports', `<button class="btn btn-primary" id="print-btn">Print Report</button>`) + `
      <div class="printable" id="print-area">
        <div class="doc-head"><h2>School Summary Report</h2><div class="muted">Generated ${new Date().toLocaleDateString('en-GB')}</div></div>
        <table class="doc-table"><thead><tr><th>Student</th><th>Class</th><th>Attendance %</th><th>Fees Billed</th><th>Paid</th><th>Due</th><th>Avg Exam %</th></tr></thead><tbody>
        ${students.map(s => {
          const a = att.filter(x => x.studentId === s.id);
          const f = fees.filter(x => x.studentId === s.id);
          const r = results.filter(x => x.studentId === s.id);
          const avg = r.length ? r.reduce((t, x) => t + Utils.percent(x.marks, DB.get('exams', x.examId).totalMarks), 0) / r.length : 0;
          return `<tr><td>${esc(s.name)}</td><td>${className(s.classId)}</td><td>${Utils.attendancePercent(a)}%</td>
            <td>${Utils.money(Utils.sum(f, x => x.amount))}</td><td>${Utils.money(Utils.sum(f, x => x.paid))}</td>
            <td>${Utils.money(Utils.sum(f, x => Utils.feeBalance(x)))}</td><td>${avg.toFixed(1)}%</td></tr>`;
        }).join('')}
        <tr class="total-row"><td colspan="3">Totals</td>
          <td>${Utils.money(Utils.sum(fees, x => x.amount))}</td><td>${Utils.money(Utils.sum(fees, x => x.paid))}</td>
          <td>${Utils.money(Utils.sum(fees, x => Utils.feeBalance(x)))}</td><td></td></tr>
        </tbody></table>
      </div>`;
    document.getElementById('print-btn').addEventListener('click', () => window.print());
  };

  function forbidden() {
    contentEl.innerHTML = page('Access denied') + '<div class="card empty">You do not have permission to view this page.</div>';
  }

  /* =====================================================
     Hash router for add / edit / view / challan / resultcard
     ===================================================== */
  const baseGo = go;
  function routeWithParams() {
    const hash = (location.hash || '#dashboard').slice(1);
    const [name, id] = hash.split('/');
    const cid = Number(id);
    if (name === 'students-add') return studentForm(null);
    if (name === 'students-edit') return studentForm(studentById(cid));
    if (name === 'students-view') return studentView(cid);
    if (name === 'classes-add') return classForm(null);
    if (name === 'classes-edit') return classForm(DB.get('classes', cid));
    if (name === 'attendance-add') return attendanceForm(null);
    if (name === 'attendance-edit') return attendanceForm(DB.get('attendance', cid));
    if (name === 'fees-add') return feeForm(null);
    if (name === 'fees-edit') return feeForm(DB.get('fees', cid));
    if (name === 'challan') return challan(cid);
    if (name === 'exams-add') return examForm(null);
    if (name === 'exams-edit') return examForm(DB.get('exams', cid));
    if (name === 'results-add') return resultForm(null);
    if (name === 'results-edit') return resultForm(DB.get('results', cid));
    if (name === 'resultcard') return resultCard(cid);
    return baseGo();
  }

  // Override go to support parameterized routes, then re-run
  window.removeEventListener('hashchange', go);
  function go2() {
    const hash = (location.hash || '#dashboard').slice(1);
    const base = hash.split('/')[0];
    const allowedBase = MENUS[session.role].map(m => m[0]);
    const extra = ['students-add','students-edit','students-view','classes-add','classes-edit','attendance-add','attendance-edit',
      'fees-add','fees-edit','challan','exams-add','exams-edit','results-add','results-edit','resultcard'];
    if (!allowedBase.includes(base) && !extra.includes(base)) { location.hash = '#dashboard'; return; }
    if (extra.includes(base)) {
      // Pick nav highlight from related base page
      const parent = base.split('-')[0] === 'challan' ? 'fees' : base.split('-')[0] === 'resultcard' ? 'results' : base.split('-')[0];
      renderNav(parent === 'results' ? 'results' : parent);
      contentEl.innerHTML = '';
      if (!canEdit() && session.role !== 'admin' && /-(add|edit)$/.test(base)) return forbidden();
      routeWithParams();
    } else {
      currentRoute = base;
      renderNav(base);
      contentEl.innerHTML = '';
      ROUTES[base]();
    }
  }
  window.addEventListener('hashchange', go2);
  go2();
})();