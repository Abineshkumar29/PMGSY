import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { LayoutDashboard, Shield, BarChart3, MessageSquareCode, Clock, Server, Layers, Landmark } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Predictor from './components/Predictor';
import StateIntelligence from './components/StateIntelligence';
import ChatAssistant from './components/ChatAssistant';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [historyData, setHistoryData] = useState([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/analytics');
      if (!res.ok) throw new Error("Failed to fetch analytics statistics.");
      const data = await res.json();
      setAnalyticsData(data);
    } catch (err) {
      console.error("Error fetching analytics:", err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/history?limit=15');
      if (!res.ok) throw new Error("Failed to fetch history logs.");
      const data = await res.json();
      setHistoryData(data);
    } catch (err) {
      console.error("Error fetching history:", err);
    }
  };

  const loadData = async () => {
    setLoadingAnalytics(true);
    await Promise.all([fetchAnalytics(), fetchHistory()]);
    setLoadingAnalytics(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePredictionAdded = () => {
    // Refresh history and analytics when a prediction is made
    fetchAnalytics();
    fetchHistory();
  };

  const getSchemeColor = (scheme) => {
    if (scheme === 'PMGSY-I') return '#009d9a';
    if (scheme === 'PMGSY-II') return '#0f62fe';
    if (scheme === 'RCPLWEA') return '#8a3ffc';
    return '#a2a2ad';
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Layers className="text-info" size={24} />
          <span className="sidebar-brand-title">PMGSY AI-Ops</span>
        </div>
        
        <ul className="nav-links">
          <li>
            <div 
              className={`nav-item-link ${activePage === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActivePage('dashboard')}
            >
              <LayoutDashboard size={18} />
              <span className="nav-text">Dashboard</span>
            </div>
          </li>
          <li>
            <div 
              className={`nav-item-link ${activePage === 'predictor' ? 'active' : ''}`}
              onClick={() => setActivePage('predictor')}
            >
              <Shield size={18} />
              <span className="nav-text">Classifier Engine</span>
            </div>
          </li>
          <li>
            <div 
              className={`nav-item-link ${activePage === 'states' ? 'active' : ''}`}
              onClick={() => setActivePage('states')}
            >
              <BarChart3 size={18} />
              <span className="nav-text">State Intelligence</span>
            </div>
          </li>
          <li>
            <div 
              className={`nav-item-link ${activePage === 'chat' ? 'active' : ''}`}
              onClick={() => setActivePage('chat')}
            >
              <MessageSquareCode size={18} />
              <span className="nav-text">Granite Chat Q&A</span>
            </div>
          </li>
        </ul>

        {/* System Health Footer in Sidebar */}
        <div className="p-3 mt-auto border-top border-secondary bg-dark bg-opacity-25" style={{ fontSize: '0.8rem' }}>
          <div className="d-flex align-items-center gap-2 mb-1 text-white-50">
            <Server size={14} />
            <span>IBM Services Status</span>
          </div>
          <div className="d-flex flex-column gap-1 text-muted" style={{ fontSize: '0.75rem' }}>
            <div className="d-flex justify-content-between">
              <span>Cloudant NoSQL:</span>
              <span className="text-success fw-bold">ONLINE</span>
            </div>
            <div className="d-flex justify-content-between">
              <span>Watson WML:</span>
              <span className="text-info">LOCAL FALLBACK</span>
            </div>
            <div className="d-flex justify-content-between">
              <span>Watsonx.ai LLM:</span>
              <span className="text-success">READY</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        {activePage === 'dashboard' && (
          <Dashboard data={analyticsData} loading={loadingAnalytics} />
        )}
        
        {activePage === 'predictor' && (
          <Predictor onPredictionAdded={handlePredictionAdded} />
        )}

        {activePage === 'states' && (
          <StateIntelligence data={analyticsData} loading={loadingAnalytics} />
        )}

        {activePage === 'chat' && (
          <ChatAssistant />
        )}

        {/* History Log Panel at the bottom of Dashboard Page */}
        {activePage === 'dashboard' && !loadingAnalytics && (
          <div className="glass-panel mt-4 animate-fade-in">
            <div className="glass-card-header d-flex justify-content-between align-items-center bg-secondary bg-opacity-10">
              <h5 className="mb-0 fw-bold d-flex align-items-center gap-2">
                <Clock size={18} className="text-info" />
                Recent Prediction Audits
              </h5>
              <span className="badge bg-dark border border-secondary text-info">Cloudant Records: {historyData.length}</span>
            </div>
            <div className="p-3">
              {historyData.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-dark table-hover table-striped mb-0 align-middle" style={{ fontSize: '0.85rem' }}>
                    <thead>
                      <tr className="border-bottom border-secondary text-secondary">
                        <th style={{ padding: '12px' }}>Timestamp</th>
                        <th style={{ padding: '12px' }}>State</th>
                        <th style={{ padding: '12px' }} className="text-end">Road Length (km)</th>
                        <th style={{ padding: '12px' }} className="text-end">Sanction Cost (₹)</th>
                        <th style={{ padding: '12px' }} className="text-end">Physical Progress</th>
                        <th style={{ padding: '12px' }} className="text-center">Predicted Scheme</th>
                        <th style={{ padding: '12px' }} className="text-end">Confidence</th>
                        <th style={{ padding: '12px' }} className="text-center">Delay Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyData.map((h) => (
                        <tr key={h.id || h.timestamp} className="border-bottom border-secondary">
                          <td style={{ padding: '10px' }} className="text-muted">
                            {new Date(h.timestamp).toLocaleString()}
                          </td>
                          <td style={{ padding: '10px' }} className="text-white fw-semibold">{h.state}</td>
                          <td style={{ padding: '10px' }} className="text-end text-white">{h.road_length.toFixed(2)}</td>
                          <td style={{ padding: '10px' }} className="text-end text-white">
                            ₹ {(h.sanction_cost / 100000).toFixed(1)} L
                          </td>
                          <td style={{ padding: '10px' }} className="text-end">
                            <span className={h.physical_progress === 100 ? 'text-success' : 'text-info'}>
                              {h.physical_progress}%
                            </span>
                          </td>
                          <td style={{ padding: '10px' }} className="text-center">
                            <span className="badge" style={{
                              backgroundColor: `${getSchemeColor(h.predicted_scheme)}20`,
                              color: getSchemeColor(h.predicted_scheme),
                              border: `1px solid ${getSchemeColor(h.predicted_scheme)}40`
                            }}>
                              {h.predicted_scheme}
                            </span>
                          </td>
                          <td style={{ padding: '10px' }} className="text-end text-info">{h.confidence.toFixed(1)}%</td>
                          <td style={{ padding: '10px' }} className="text-center">
                            <span className={`badge ${h.delay_risk === 'High' ? 'bg-danger text-white' : (h.delay_risk === 'Medium' ? 'bg-warning text-dark' : 'bg-success text-white')}`}>
                              {h.delay_risk}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-4 text-muted">
                  No prediction history has been recorded yet. Navigate to the Classifier Engine to run predictions.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
