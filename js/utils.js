/* =========================================================
   utils.js - Calculations and helpers
   All "correct math" lives here so it is easy to check.
   ========================================================= */
const Utils = {
  /* Attendance % = (Present + Late) / total days * 100
     Late counts as attended. Absent does not. */
  attendancePercent(records) {
    if (!records.length) return 0;
    const attended = records.filter(r => r.status === 'Present' || r.status === 'Late').length;
    return Math.round((attended / records.length) * 1000) / 10; // one decimal
  },

  /* Fee math: balance = amount - paid. Never below zero. */
  feeBalance(fee) {
    return Math.max(0, Number(fee.amount) - Number(fee.paid));
  },
  feeStatus(fee) {
    if (Number(fee.paid) >= Number(fee.amount)) return 'Paid';
    if (Number(fee.paid) > 0) return 'Partial';
    return 'Unpaid';
  },
  sum(list, fn) { return list.reduce((t, x) => t + Number(fn(x) || 0), 0); },

  /* Exam percentage and grade */
  percent(marks, total) {
    if (!total) return 0;
    return Math.round((Number(marks) / Number(total)) * 1000) / 10;
  },
  grade(pct) {
    if (pct >= 90) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 70) return 'B';
    if (pct >= 60) return 'C';
    if (pct >= 50) return 'D';
    return 'F';
  },

  money(n) { return 'PKR ' + Number(n || 0).toLocaleString('en-PK'); },
  fmtDate(d) { return d ? new Date(d).toLocaleDateString('en-GB') : '-'; },
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  /* Print only a given element by opening a clean window */
  printElement(html, title) {
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>${this.esc(title)}</title>
      <link rel="stylesheet" href="css/style.css"></head>
      <body style="padding:1rem;background:#fff">${html}</body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  }
};