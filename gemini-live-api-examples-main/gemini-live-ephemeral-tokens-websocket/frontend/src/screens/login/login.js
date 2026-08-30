window.initLogin = function() {
  const loginForm = document.getElementById('login-form');
  const toggleBtn = document.getElementById('login-toggle-password');
  const passwordInput = document.getElementById('login-password');
  const visibilityIcon = document.getElementById('login-visibility-icon');
  const emailInput = document.getElementById('login-email');
  const shieldIcon = document.getElementById('login-shield-icon');

  // Form submission
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const email = emailInput ? emailInput.value : '';
      const password = passwordInput ? passwordInput.value : '';
      
      if (email && password) {
        // Authenticate via AuthService
        if (window.AuthService) {
          window.AuthService.login({ email });
        }
        
        // Route to dashboard
        window.location.hash = '#dashboard';
      }
    });
  }

  // Password visibility toggle
  if (toggleBtn && passwordInput && visibilityIcon) {
    toggleBtn.addEventListener('click', () => {
      if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        visibilityIcon.textContent = 'visibility_off';
      } else {
        passwordInput.type = 'password';
        visibilityIcon.textContent = 'visibility';
      }
    });
  }

  // Subtle float animation for shield icon
  if (shieldIcon) {
    let startTime = Date.now();
    function animateShield() {
      // Check if we are still on the login page (icon exists in DOM)
      if (!document.body.contains(shieldIcon)) return;
      
      const elapsed = Date.now() - startTime;
      const yOffset = Math.sin(elapsed / 1000) * 3;
      shieldIcon.style.transform = `translateY(${yOffset}px)`;
      requestAnimationFrame(animateShield);
    }
    animateShield();
  }
};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#login', {
    htmlPath: 'src/screens/login/login.html',
    init: () => { if (window.initLogin) window.initLogin(); }
  });
}
