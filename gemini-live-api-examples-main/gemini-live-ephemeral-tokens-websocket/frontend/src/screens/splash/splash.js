window.initSplash = function() {
  const logo = document.querySelector('.splash-logo-container');
  const glow = document.querySelector('.splash-glow');

  // Micro-interaction: Subtle parallax on mouse move (desktop only)
  const handleMouseMove = (e) => {
    if (!logo || !glow) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 20;
    const y = (e.clientY / window.innerHeight - 0.5) * 20;
    logo.style.transform = `translate(${x}px, ${y}px)`;
    glow.style.transform = `translate(${x * -2}px, ${y * -2}px)`;
  };

  document.addEventListener('mousemove', handleMouseMove);

  // Transition after 2 seconds
  setTimeout(() => {
    document.removeEventListener('mousemove', handleMouseMove);
    
    // Default routing logic based on Auth
    if (window.AuthService && window.AuthService.isLoggedIn()) {
      window.location.hash = '#dashboard';
    } else {
      // If Welcome screen is not yet registered (Milestone 8), fallback to dashboard for now
      if (window.Router && window.Router.routes['#welcome']) {
        window.location.hash = '#welcome';
      } else {
        console.warn('Welcome screen not found, falling back to dashboard');
        window.location.hash = '#dashboard';
      }
    }
  }, 2000);
};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#splash', {
    htmlPath: 'src/screens/splash/splash.html',
    init: () => { if (window.initSplash) window.initSplash(); }
  });
}
