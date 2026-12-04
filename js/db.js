/* =========================================================
   db.js - Data layer using localStorage
   Tables: students, classes, attendance, fees, exams, results
   Also stores users (login accounts) and the active session.
   ========================================================= */
const DB = (() => {
  const KEYS = {
    users: 'sms_users',
    students: 'sms_students',
    classes: 'sms_classes',
    attendance: 'sms_attendance',
    fees: 'sms_fees',
    exams: 'sms_exams',
    results: 'sms_results',
    session: 'sms_session',
    seeded: 'sms_seeded_v1'
  };

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
      return [];
    }
  }
  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
  function nextId(rows) {
    return rows.length ? Math.max(...rows.map(r => Number(r.id))) + 1 : 1;
  }

  /* Generic CRUD for any table */
  function list(table) { return read(KEYS[table]); }
  function get(table, id) { return list(table).find(r => r.id === Number(id)) || null; }
  function insert(table, data) {
    const rows = list(table);
    const row = { ...data, id: nextId(rows), createdAt: new Date().toISOString() };
    rows.push(row);
    write(KEYS[table], rows);
    return row;
  }
  function update(table, id, data) {
    const rows = list(table).map(r => r.id === Number(id) ? { ...r, ...data, id: r.id } : r);
    write(KEYS[table], rows);
  }
  function remove(table, id) {
    write(KEYS[table], list(table).filter(r => r.id !== Number(id)));
  }
  function saveAll(table, rows) { write(KEYS[table], rows); }

  /* Session helpers */
  function getSession() { return read_one(KEYS.session); }
  function setSession(s) { localStorage.setItem(KEYS.session, JSON.stringify(s)); }
  function clearSession() { localStorage.removeItem(KEYS.session); }
  function read_one(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }

  /* Seed demo data once so the system is not empty */
  async function seed() {
    if (localStorage.getItem(KEYS.seeded)) return;

    // Users: passwords are stored as SHA-256 hashes, never plain text
    const users = [
      { id: 1, username: 'admin',   role: 'admin',   name: 'Principal Admin', passwordHash: await Auth.hash('admin123'),   linkId: null },
      { id: 2, username: 'teacher', role: 'teacher', name: 'Ms. Sarah Khan',  passwordHash: await Auth.hash('teacher123'), linkId: null },
      { id: 3, username: 'student', role: 'student', name: 'Ali Raza',        passwordHash: await Auth.hash('student123'), linkId: 1 },
      { id: 4, username: 'parent',  role: 'parent',  name: 'Mr. Raza',        passwordHash: await Auth.hash('parent123'),  linkId: 1 }
    ];
    write(KEYS.users, users);

    const classes = [
      { id: 1, name: 'Grade 8', section: 'A', teacher: 'Ms. Sarah Khan', room: '101' },
      { id: 2, name: 'Grade 9', section: 'B', teacher: 'Mr. Omar Ali',   room: '202' }
    ];
    write(KEYS.classes, classes);

    const students = [
      { id: 1, name: 'Ali Raza',      rollNo: 'S-001', classId: 1, gender: 'Male',   dob: '2011-03-12', parent: 'Mr. Raza',   phone: '0300-1111111', address: 'Lahore', status: 'Active' },
      { id: 2, name: 'Fatima Noor',   rollNo: 'S-002', classId: 1, gender: 'Female', dob: '2011-07-05', parent: 'Mrs. Noor',  phone: '0300-2222222', address: 'Lahore', status: 'Active' },
      { id: 3, name: 'Hamza Tariq',   rollNo: 'S-003', classId: 2, gender: 'Male',   dob: '2010-11-20', parent: 'Mr. Tariq',  phone: '0300-3333333', address: 'Karachi', status: 'Active' }
    ];
    write(KEYS.students, students);

    // Attendance: one row per student per date. status: Present / Absent / Late
    const dates = ['2025-01-06', '2025-01-07', '2025-01-08', '2025-01-09', '2025-01-10'];
    const pattern = {
      1: ['Present', 'Present', 'Absent',  'Present', 'Present'],
      2: ['Present', 'Late',    'Present', 'Present', 'Present'],
      3: ['Absent',  'Present', 'Present', 'Present', 'Late']
    };
    const att = [];
    let aid = 1;
    students.forEach(s => dates.forEach((d, i) => {
      att.push({ id: aid++, studentId: s.id, classId: s.classId, date: d, status: pattern[s.id][i] });
    }));
    write(KEYS.attendance, att);

    // Fees: amount, paid, status derived from paid vs amount
    write(KEYS.fees, [
      { id: 1, studentId: 1, term: 'Jan 2025', feeType: 'Tuition', amount: 5000, paid: 5000, dueDate: '2025-01-15' },
      { id: 2, studentId: 1, term: 'Jan 2025', feeType: 'Transport', amount: 1500, paid: 0, dueDate: '2025-01-15' },
      { id: 3, studentId: 2, term: 'Jan 2025', feeType: 'Tuition', amount: 5000, paid: 2000, dueDate: '2025-01-15' },
      { id: 4, studentId: 3, term: 'Jan 2025', feeType: 'Tuition', amount: 5500, paid: 5500, dueDate: '2025-01-15' }
    ]);

    // Exams: total marks defines the scale for each exam
    write(KEYS.exams, [
      { id: 1, name: 'Mid Term', subject: 'Mathematics', classId: 1, totalMarks: 100, date: '2025-02-10' },
      { id: 2, name: 'Mid Term', subject: 'English',     classId: 1, totalMarks: 100, date: '2025-02-11' },
      { id: 3, name: 'Mid Term', subject: 'Science',     classId: 2, totalMarks: 100, date: '2025-02-12' }
    ]);

    // Results: marks obtained per student per exam
    write(KEYS.results, [
      { id: 1, examId: 1, studentId: 1, marks: 82 },
      { id: 2, examId: 2, studentId: 1, marks: 74 },
      { id: 3, examId: 1, studentId: 2, marks: 91 },
      { id: 4, examId: 2, studentId: 2, marks: 68 },
      { id: 5, examId: 3, studentId: 3, marks: 55 }
    ]);

    localStorage.setItem(KEYS.seeded, '1');
  }

  return { KEYS, list, get, insert, update, remove, saveAll, getSession, setSession, clearSession, seed };
})();