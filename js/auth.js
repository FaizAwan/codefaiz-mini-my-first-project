/* =========================================================
   auth.js - Passwords, login, sessions, role guards
   Passwords are hashed with SHA-256 (Web Crypto API).
   Only the hash is stored. The real password is never saved.
   ========================================================= */
const Auth = {
  async hash(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  },

  async login(role, username, password) {
    await DB.seed();
    const users = DB.list('users');
    const user = users.find(u => u.username === username.trim() && u.role === role);
    if (!user) return { ok: false, msg: 'Wrong username, password or role.' };
    const hash = await this.hash(password);
    if (hash !== user.passwordHash) return { ok: false, msg: 'Wrong username, password or role.' };
    DB.setSession({ userId: user.id, role: user.role, name: user.name, username: user.username, linkId: user.linkId, at: Date.now() });
    return { ok: true };
  },

  logout() {
    DB.clearSession();
    window.location.href = 'index.html';
  },

  current() { return DB.getSession(); },

  /* Each page calls this. If the user has the wrong role, they are sent back. */
  requireRole(...roles) {
    const s = this.current();
    if (!s || !roles.includes(s.role)) {
      window.location.href = 'index.html';
      return null;
    }
    return s;
  }
};