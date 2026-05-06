// =============================================
//  Network Monitoring Dashboard — dashboard.js
// =============================================

const MAX_POINTS = 30;
let upData     = Array(MAX_POINTS).fill(0);
let downData   = Array(MAX_POINTS).fill(0);
let timeLabels = Array(MAX_POINTS).fill('');
let logEntries = [];

let upChart, downChart;

// ── Build a Chart.js line chart ──────────────
function makeChart(canvasId, color) {
  return new Chart(document.getElementById(canvasId), {
    type: 'line',
    data: {
      labels: [...timeLabels],
      datasets: [{
        data: [],
        borderColor: color,
        backgroundColor: color + '22',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      plugins: { legend: { display: false } },
      scales: {
        x: { display: false },
        y: {
          min: 0,
          ticks: {
            color: '#7a8099',
            font: { size: 11 },
            maxTicksLimit: 5,
            callback: v => v.toFixed(1)
          },
          grid: { color: 'rgba(255,255,255,0.05)' },
          border: { display: false }
        }
      }
    }
  });
}

// ── Append an entry to the activity log ──────
function addLog(msg) {
  const ts = new Date().toLocaleTimeString();
  logEntries.unshift({ t: ts, msg });
  if (logEntries.length > 30) logEntries.pop();

  document.getElementById('logList').innerHTML = logEntries
    .map(e => `<div class="log-entry">
                  <span class="log-ts">${e.t}</span>
                  <span>${e.msg}</span>
               </div>`)
    .join('');
}

// ── Update status dot and label ──────────────
function updateStatus(up, down) {
  const dot  = document.getElementById('statusDot');
  const txt  = document.getElementById('statusText');
  const peak = Math.max(up, down);

  if (peak > 500) {
    dot.className = 'status-dot danger';
    txt.textContent = 'High Traffic';
  } else if (peak > 150) {
    dot.className = 'status-dot warn';
    txt.textContent = 'Moderate';
  } else {
    dot.className = 'status-dot';
    txt.textContent = 'Normal';
  }
}

// ── Fetch live data from Flask API ───────────
async function fetchNetworkData() {
  try {
    const res  = await fetch('/api/network');
    const data = await res.json();

    const up   = data.upload_speed;
    const down = data.download_speed;
    const ts   = data.timestamp;

    // Update metric cards
    document.getElementById('upSpeed').textContent   = up.toFixed(2);
    document.getElementById('downSpeed').textContent = down.toFixed(2);
    document.getElementById('totalSent').textContent = data.total_sent.toFixed(2);
    document.getElementById('totalRecv').textContent = data.total_received.toFixed(2);
    document.getElementById('lastUpdate').textContent = 'Updated: ' + ts;

    // Push to rolling arrays
    upData.push(up);     upData.shift();
    downData.push(down); downData.shift();
    timeLabels.push(ts); timeLabels.shift();

    // Refresh charts
    upChart.data.datasets[0].data   = [...upData];
    upChart.data.labels             = [...timeLabels];
    downChart.data.datasets[0].data = [...downData];
    downChart.data.labels           = [...timeLabels];
    upChart.update();
    downChart.update();

    updateStatus(up, down);

    // Log notable events
    if (down > 500 || up > 200) {
      addLog(`Traffic spike — ↓ ${down.toFixed(1)} KB/s  ↑ ${up.toFixed(1)} KB/s`);
    }

  } catch (err) {
    addLog('Error fetching network data: ' + err.message);
  }
}

// ── Boot ──────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  upChart   = makeChart('upChart',   '#1a8cff');
  downChart = makeChart('downChart', '#00e5a0');

  addLog('Dashboard started. Monitoring network activity...');
  fetchNetworkData();
  setInterval(fetchNetworkData, 1000);
});
