window.initHistoryAnalytics = function() {
  
  // 1. Handle routing for the bottom navigation
  const navItems = document.querySelectorAll('.history-screen-wrapper .nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const href = item.getAttribute('href');
      if (href) {
        e.preventDefault();
        window.location.hash = href;
      }
    });
  });

  // 2. Load History Data
  let history = [];
  try {
    const stored = localStorage.getItem('interviewHistory');
    if (stored) {
      history = JSON.parse(stored);
    }
  } catch(e) {
    console.error("Failed to parse history", e);
  }

  // 3. Populate Summary Cards
  const avgScoreEl = document.querySelector('.history-summary-value');
  const sessionsEl = document.querySelectorAll('.history-summary-value')[1]; // Second one is sessions
  
  if (history.length > 0) {
    const totalScore = history.reduce((acc, curr) => acc + (curr.score || 0), 0);
    const avgScore = Math.round(totalScore / history.length);
    if (avgScoreEl) avgScoreEl.textContent = avgScore;
    if (sessionsEl) sessionsEl.textContent = history.length;
  } else {
    if (avgScoreEl) avgScoreEl.textContent = '--';
    if (sessionsEl) sessionsEl.textContent = '0';
  }

  // 4. Populate SVG Chart
  // We'll take the last 5 scores (or fewer) and map them to Y coords
  // SVG viewBox is 0 0 100 50. X goes from 0 to 100. Y goes from 50 (score 0) to 10 (score 100)
  // Let's say we plot 5 points: x = 20, 40, 60, 80, 100.
  if (history.length > 0) {
    const recentScores = history.slice(0, 5).reverse(); // oldest of the 5 first
    const points = [];
    
    // Create baseline if less than 5
    while (recentScores.length < 5) {
      recentScores.unshift(null);
    }

    const mapScoreToY = (score) => {
      if (score === null || score === undefined) return 50; // bottom
      // Map 0-100 to 50-10
      // 100 -> 10, 0 -> 50
      return 50 - (score / 100) * 40;
    };

    let pathD = "M 0 45 ";
    let areaD = "M 0 45 ";

    const xCoords = [20, 40, 60, 80, 100];
    
    // We need to construct a smooth curve. For simplicity, we'll use L (line) for exact points
    // or Q/T for curves. A simple polyline is easiest.
    let polylineStr = `M 0 50 `;
    
    const svgContainer = document.querySelector('.history-chart-svg');
    if (svgContainer) {
      // Remove old data points and paths
      svgContainer.querySelectorAll('.chart-data-point, .chart-line-path, .chart-area-path').forEach(el => el.remove());

      // Create new line path
      let dStr = `M 0 ${mapScoreToY(recentScores[0] || 0)} `;
      
      for(let i=0; i<5; i++) {
        const y = mapScoreToY(recentScores[i]);
        const x = xCoords[i];
        dStr += `L ${x} ${y} `;
        
        if (recentScores[i] !== null) {
          const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circle.setAttribute('cx', x);
          circle.setAttribute('cy', y);
          circle.setAttribute('r', '1.5');
          circle.setAttribute('class', i === 4 ? 'chart-data-point pulse-point' : 'chart-data-point');
          svgContainer.appendChild(circle);
        }
      }

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', dStr);
      path.setAttribute('class', 'chart-line-path');
      svgContainer.insertBefore(path, svgContainer.querySelector('circle') || null);

      const areaPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      areaPath.setAttribute('d', `${dStr} L 100 50 L 0 50 Z`);
      areaPath.setAttribute('class', 'chart-area-path');
      areaPath.setAttribute('fill', 'url(#chart-gradient)');
      svgContainer.insertBefore(areaPath, path);
    }
  }

  // 5. Populate Activity List
  const activityList = document.querySelector('.history-activity-list');
  if (activityList) {
    activityList.innerHTML = '';
    
    if (history.length === 0) {
      activityList.innerHTML = '<p style="color: var(--color-text-muted); text-align: center; padding: 2rem 0;">No sessions yet.</p>';
    }

    history.forEach((session, index) => {
      // Format Date
      let dateStr = 'Unknown';
      if (session.date) {
        const d = new Date(session.date);
        dateStr = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
      }
      
      const score = session.score || 0;
      let dotColor = 'var(--color-outline)';
      if (score >= 80) dotColor = 'var(--color-accent)';
      else if (score < 65) dotColor = 'var(--color-danger)';

      const card = document.createElement('div');
      card.className = 'history-activity-card';
      card.innerHTML = `
        <div class="activity-card-top">
          <div class="activity-card-info">
            <h3 class="activity-card-title">${session.title || 'Interview Session'}</h3>
            <span class="activity-card-date">
              <span class="material-symbols-outlined">calendar_today</span>
              ${dateStr}
            </span>
          </div>
          <div class="activity-card-score">
            <span class="activity-score-dot" style="background-color: ${dotColor}"></span>
            ${score}
          </div>
        </div>
        <div class="activity-card-bottom">
          <div class="activity-tags">
            <span class="activity-tag tag-primary">${session.type || 'General'}</span>
          </div>
          <button class="activity-report-btn">
            Report
            <span class="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      `;
      activityList.appendChild(card);
    });
  }

  // Add staggered entrance animations to the activity cards
  const cards = document.querySelectorAll('.history-activity-card');
  cards.forEach((card, index) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(10px)';
    card.style.transition = 'all 0.4s ease-out';
    
    setTimeout(() => {
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, 100 + (index * 100)); // Stagger by 100ms
  });

};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#history', {
    htmlPath: 'src/screens/history-analytics/history-analytics.html',
    init: () => { if (window.initHistoryAnalytics) window.initHistoryAnalytics(); }
  });
}
