window.initWelcome = function() {
  const getStartedBtn = document.getElementById('get-started-btn');
  const loginBtn = document.getElementById('log-in-btn');

  if (getStartedBtn) {
    getStartedBtn.addEventListener('click', () => {
      window.location.hash = '#create-account';
    });
  }

  if (loginBtn) {
    loginBtn.addEventListener('click', () => {
      window.location.hash = '#login';
    });
  }
};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#welcome', {
    htmlPath: 'src/screens/welcome/welcome.html',
    init: () => { if (window.initWelcome) window.initWelcome(); }
  });
}
