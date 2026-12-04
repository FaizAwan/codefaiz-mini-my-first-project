/* =========================================================
   login.js - Login page logic + Three.js animated background
   ========================================================= */
(async function () {
  await DB.seed();

  // If already logged in, go to dashboard
  if (Auth.current()) {
    window.location.href = 'dashboard.html';
    return;
  }

  /* ---- Three.js background: floating books/spheres ---- */
  const holder = document.getElementById('scene-bg');
  if (window.THREE && holder) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 14;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    holder.appendChild(renderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(3, 5, 5);
    scene.add(light, new THREE.AmbientLight(0xffffff, 0.6));

    const shapes = [];
    const colors = [0x60a5fa, 0x34d399, 0xfbbf24, 0xf472b6, 0xffffff];
    for (let i = 0; i < 30; i++) {
      const geo = i % 2 ? new THREE.BoxGeometry(0.9, 0.9, 0.9) : new THREE.IcosahedronGeometry(0.6, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length], transparent: true, opacity: 0.35, roughness: 0.4
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 6);
      mesh.userData.speed = 0.002 + Math.random() * 0.01;
      scene.add(mesh);
      shapes.push(mesh);
    }

    function animate() {
      requestAnimationFrame(animate);
      shapes.forEach(s => {
        s.rotation.x += s.userData.speed;
        s.rotation.y += s.userData.speed * 1.3;
      });
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  /* ---- Form handling ---- */
  const form = document.getElementById('login-form');
  const err = document.getElementById('login-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const role = document.getElementById('login-role').value;
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    if (!username.trim() || !password) {
      err.textContent = 'Please enter username and password.';
      return;
    }
    const res = await Auth.login(role, username, password);
    if (res.ok) window.location.href = 'dashboard.html';
    else err.textContent = res.msg;
  });
})();