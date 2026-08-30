window.initSessionReport = async function() {
  const backBtn = document.getElementById('report-back-btn');
  const practiceBtn = document.getElementById('report-practice-btn');
  const overlay = document.getElementById('report-loading-overlay');

  // Navigate back to dashboard
  const goToDashboard = () => {
    window.location.hash = '#dashboard';
  };

  if (backBtn) backBtn.onclick = goToDashboard;
  if (practiceBtn) practiceBtn.onclick = goToDashboard;

  // 1. Fetch transcript from main.js
  const transcriptText = window.transcript ? window.transcript.getFormattedTranscript() : '';

  try {
    // 2. Fetch analysis from backend
    const response = await fetch('/api/analyze-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: transcriptText })
    });

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const data = await response.json();

    // 2.5 Save to localStorage
    const historyItem = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      title: window.currentInterviewTitle || 'AI Interview Session',
      type: 'General',
      ...data
    };
    
    let history = [];
    try {
      const stored = localStorage.getItem('interviewHistory');
      if (stored) {
        history = JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse history from localStorage', e);
    }
    history.unshift(historyItem); // Add to beginning
    localStorage.setItem('interviewHistory', JSON.stringify(history));

    // 3. Populate UI with data
    document.getElementById('report-score-value').textContent = data.score;
    
    let title = "Solid Effort!";
    if (data.score >= 90) title = "Outstanding Performance!";
    else if (data.score >= 80) title = "Impressive Performance!";
    else if (data.score >= 70) title = "Good Work!";
    document.getElementById('report-hero-title').textContent = title;

    // Strengths
    const strengthsContainer = document.getElementById('report-strengths-container');
    strengthsContainer.innerHTML = '';
    (data.strengths || []).forEach(strength => {
      const el = document.createElement('span');
      el.className = 'report-tag';
      el.textContent = strength;
      strengthsContainer.appendChild(el);
    });

    // Growth Opportunities
    const growthContainer = document.getElementById('report-growth-container');
    growthContainer.innerHTML = '';
    (data.growth_opportunities || []).forEach(growth => {
      const li = document.createElement('li');
      li.className = 'report-growth-item';
      
      const dot = document.createElement('div');
      dot.className = 'report-growth-dot';
      
      const text = document.createElement('p');
      text.className = 'report-growth-text';
      text.textContent = growth;
      
      li.appendChild(dot);
      li.appendChild(text);
      growthContainer.appendChild(li);
    });

    // Metrics
    document.getElementById('report-metric-1-val').textContent = data.communication_clarity + '%';
    document.getElementById('report-metric-1-fill').style.width = data.communication_clarity + '%';

    document.getElementById('report-metric-2-val').textContent = data.problem_solving + '%';
    document.getElementById('report-metric-2-fill').style.width = data.problem_solving + '%';

    document.getElementById('report-metric-3-val').textContent = data.domain_expertise + '%';
    document.getElementById('report-metric-3-fill').style.width = data.domain_expertise + '%';

    // Coach Insight
    document.getElementById('report-coach-insight-text').textContent = '"' + data.coach_insight + '"';

  } catch (err) {
    console.error("Failed to analyze session:", err);
    document.getElementById('report-hero-title').textContent = "Analysis Failed";
    document.getElementById('report-score-value').textContent = "--";
  }

  // Hide loading overlay
  if (overlay) {
    overlay.style.opacity = '0';
    setTimeout(() => {
      overlay.style.display = 'none';
      
      // Add entrance animation to the cards only after loaded
      const cards = document.querySelectorAll('.report-card, .report-coach-insight');
      cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
        
        setTimeout(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, index * 100);
      });
      
    }, 500);
  }
};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#session-report', {
    htmlPath: 'src/screens/session-report/session-report.html',
    init: () => { if (window.initSessionReport) window.initSessionReport(); }
  });
}
