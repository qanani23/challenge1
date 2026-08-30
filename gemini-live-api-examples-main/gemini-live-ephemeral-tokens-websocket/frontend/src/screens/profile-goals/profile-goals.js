window.initProfileGoals = function() {
  
  // 1. Handle routing for the bottom navigation
  const navItems = document.querySelectorAll('.profile-screen-wrapper .nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const href = item.getAttribute('href');
      if (href) {
        e.preventDefault();
        window.location.hash = href;
      }
    });
  });

  // 2. Handle Logout Button
  const logoutBtn = document.getElementById('profile-sign-out-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      alert("Sign out clicked! In a real app, this would clear your session.");
      // For demo purposes, route back to Dashboard
      window.location.hash = '#dashboard';
    });
  }

  // 3. Populate Target Role from latest history
  const targetRoleEl = document.getElementById('profile-current-target');
  if (targetRoleEl) {
    try {
      const storedHistory = localStorage.getItem('interviewHistory');
      if (storedHistory) {
        const history = JSON.parse(storedHistory);
        if (history.length > 0 && history[0].title) {
          targetRoleEl.innerHTML = `<span class="profile-status-dot"></span> Targeting: ${history[0].title}`;
        }
      }
    } catch (e) {
      console.error("Failed to parse history for profile", e);
    }
  }

  // 4. Handle Checkboxes and LocalStorage
  const goalCheckboxes = document.querySelectorAll('.profile-goal-input');
  const countDisplay = document.querySelector('.profile-goals-count');
  
  // Load saved goals state
  let savedGoals = {};
  try {
    const stored = localStorage.getItem('profileGoals');
    if (stored) {
      savedGoals = JSON.parse(stored);
    }
  } catch (e) {
    console.error("Failed to parse goals", e);
  }

  const updateCount = () => {
    const total = goalCheckboxes.length;
    const checked = Array.from(goalCheckboxes).filter(cb => cb.checked).length;
    if (countDisplay) {
      countDisplay.textContent = `${checked}/${total} Completed`;
    }
  };

  goalCheckboxes.forEach(cb => {
    const goalId = cb.getAttribute('data-goal-id');
    
    // Set initial state from localStorage if exists
    if (savedGoals[goalId] !== undefined) {
      cb.checked = savedGoals[goalId];
    }

    // Listen for changes
    cb.addEventListener('change', () => {
      savedGoals[goalId] = cb.checked;
      localStorage.setItem('profileGoals', JSON.stringify(savedGoals));
      updateCount();
    });
  });

  // Initial count update
  updateCount();

  // Load preferences
  const reminderToggle = document.getElementById('practice-reminder-toggle');
  if (reminderToggle) {
    let savedReminder = localStorage.getItem('practiceReminder');
    if (savedReminder !== null) {
      reminderToggle.checked = savedReminder === 'true';
    }
    
    reminderToggle.addEventListener('change', () => {
      localStorage.setItem('practiceReminder', reminderToggle.checked);
    });
  }
};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#profile', {
    htmlPath: 'src/screens/profile-goals/profile-goals.html',
    init: () => { if (window.initProfileGoals) window.initProfileGoals(); }
  });
}
