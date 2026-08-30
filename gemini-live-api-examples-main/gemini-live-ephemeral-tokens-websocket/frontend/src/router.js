/**
 * Simple Vanilla JS SPA Router
 */
const Router = {
  routes: {},

  registerRoute(hash, config) {
    this.routes[hash] = config;
  },
  // Routes are now registered dynamically via Router.registerRoute()


  async navigate(hash) {
    // If no route specified or invalid, default to splash if registered, else dashboard
    if (!hash || !this.routes[hash]) {
      if (this.routes['#splash']) hash = '#splash';
      else if (this.routes['#dashboard']) hash = '#dashboard';
    }
    const route = this.routes[hash];
    
    // Hide header and nav on auth screens
    const appHeader = document.querySelector('.app-header');
    if (appHeader) {
      if (['#splash', '#welcome', '#login', '#create-account'].includes(hash)) {
        appHeader.style.display = 'none';
      } else {
        appHeader.style.display = 'flex';
      }
    }
    
    try {
      // Add cache buster to ensure latest HTML is fetched during development
      const response = await fetch(`${route.htmlPath}?v=${new Date().getTime()}`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const html = await response.text();
      
      document.getElementById('app-root').innerHTML = html;
      
      // Update bottom nav active state if it exists
      const navItems = document.querySelectorAll('.bottom-nav .nav-item');
      if (navItems.length > 0) {
        navItems.forEach(el => {
          el.classList.toggle('active', el.getAttribute('href') === hash);
        });
      }

      // Initialize screen-specific logic
      if (route.init) {
        setTimeout(() => route.init(), 0); // Ensure DOM is fully painted
      }
    } catch (error) {
      console.error("Error loading route:", error);
    }
  },

  init() {
    window.addEventListener('hashchange', () => {
      this.navigate(window.location.hash);
    });
    // Start initial route. 
    // navigate() will handle falling back to #splash or #dashboard.
    this.navigate(window.location.hash);
  }
};
