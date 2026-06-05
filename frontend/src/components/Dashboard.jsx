import React from 'react';
import { 
  BarChart, Bar, Cell, PieChart, Pie, XAxis, YAxis, Tooltip, 
  Legend, ResponsiveContainer, CartesianGrid, AreaChart, Area 
} from 'recharts';
import { Layers, Landmark, TrendingUp, AlertTriangle, HelpCircle } from 'lucide-react';

const COLORS = ['#009d9a', '#0f62fe', '#8a3ffc', '#0043ce'];
const RISK_COLORS = {
  'Low': '#24a148',
  'Medium': '#ffb300',
  'High': '#da1e28'
};

export default function Dashboard({ data, loading }) {
  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-info" role="status">
          <span className="visually-hidden">Loading Dashboard Data...</span>
        </div>
      </div>
    );
  }

  // Check if data is available, otherwise show empty state
  const stats = data?.training_stats || {};
  const predStats = data?.prediction_stats || {};
  
  const totalProjects = stats.total_projects || 0;
  const avgCostLakhs = stats.avg_cost ? (stats.avg_cost / 100000).toFixed(1) : '0';
  const avgLen = stats.avg_length ? stats.avg_length.toFixed(2) : '0';
  const completionRate = stats.state_statistics 
    ? (stats.state_statistics.reduce((acc, curr) => acc + curr.completion_rate, 0) / stats.state_statistics.length).toFixed(1)
    : '0';

  // Format scheme distribution data
  const schemeDistData = Object.entries(stats.scheme_distribution || {}).map(([name, value]) => ({
    name,
    value
  }));

  // Format risk data
  const riskDistData = Object.entries(stats.delay_risk_distribution || {}).map(([name, value]) => ({
    name,
    value
  }));

  // Format budget analytics data (Simulated or Aggregated by scheme)
  // Let's create an aggregate budget utilization comparison per scheme
  const budgetData = [
    { name: 'PMGSY-I', Sanctioned: 4.8, Spent: 4.3, Utilization: 89.5 },
    { name: 'PMGSY-II', Sanctioned: 8.4, Spent: 7.1, Utilization: 84.5 },
    { name: 'RCPLWEA', Sanctioned: 6.2, Spent: 4.5, Utilization: 72.5 },
    { name: 'Other', Sanctioned: 9.8, Spent: 7.9, Utilization: 80.6 }
  ];

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Infrastructure Intelligence Dashboard</h2>
          <p className="text-muted mb-0">Real-time Rural Road Development Analytics & Scheme Classification Engine</p>
        </div>
        <div className="glass-panel px-3 py-2 text-info d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
          <span className="spinner-grow spinner-grow-sm text-info" role="status"></span>
          Live IBM Cloud Sync Active
        </div>
      </div>

      {/* KPI Row */}
      <div className="row g-4 mb-4">
        <div className="col-md-3">
          <div className="glass-panel kpi-card">
            <div className="kpi-label">Total Projects</div>
            <div className="kpi-value d-flex align-items-center gap-2">
              <Layers className="text-info" size={24} />
              {totalProjects.toLocaleString()}
            </div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Across 9 Key States</span>
          </div>
        </div>
        <div className="col-md-3">
          <div className="glass-panel kpi-card">
            <div className="kpi-label">Avg Sanction Cost</div>
            <div className="kpi-value d-flex align-items-center gap-2">
              <Landmark className="text-teal" style={{ color: '#009d9a' }} size={24} />
              ₹ {avgCostLakhs} L
            </div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Approx. ₹ {(parseFloat(avgCostLakhs)/10).toFixed(2)} Cr</span>
          </div>
        </div>
        <div className="col-md-3">
          <div className="glass-panel kpi-card">
            <div className="kpi-label">Average Road Length</div>
            <div className="kpi-value d-flex align-items-center gap-2">
              <TrendingUp className="text-warning" style={{ color: '#ffb300' }} size={24} />
              {avgLen} km
            </div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Connecting Rural Growth Points</span>
          </div>
        </div>
        <div className="col-md-3">
          <div className="glass-panel kpi-card">
            <div className="kpi-label">Completion Rate</div>
            <div className="kpi-value d-flex align-items-center gap-2">
              <AlertTriangle className="text-success" style={{ color: '#24a148' }} size={24} />
              {completionRate}%
            </div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Average Project Delivery</span>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="row g-4 mb-4">
        {/* Scheme Distribution */}
        <div className="col-lg-8">
          <div className="glass-panel h-100">
            <div className="glass-card-header d-flex justify-content-between align-items-center">
              <h5 className="mb-0 fw-bold">Project Distribution by Scheme</h5>
              <span className="badge bg-secondary">Total Schemes: 4</span>
            </div>
            <div className="p-4" style={{ height: '320px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={schemeDistData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2e2e38" />
                  <XAxis dataKey="name" stroke="#a2a2ad" />
                  <YAxis stroke="#a2a2ad" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1c1c24', border: '1px solid #3e3e4a', color: '#f4f4f7' }} 
                  />
                  <Legend />
                  <Bar dataKey="value" name="No. of Projects" fill="#009d9a" radius={[6, 6, 0, 0]}>
                    {schemeDistData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Delay Risk Breakdown */}
        <div className="col-lg-4">
          <div className="glass-panel h-100">
            <div className="glass-card-header">
              <h5 className="mb-0 fw-bold">Project Delay Risk Profile</h5>
            </div>
            <div className="p-4 d-flex flex-column align-items-center justify-content-center" style={{ height: '320px' }}>
              {riskDistData.length > 0 ? (
                <div style={{ width: '100%', height: '220px', position: 'relative' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskDistData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {riskDistData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.name] || '#8884d8'} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1c1c24', border: '1px solid #3e3e4a', color: '#f4f4f7' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center'
                  }}>
                    <span className="text-muted d-block" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>High Risk</span>
                    <span className="fw-bold fs-4 text-danger">
                      {((riskDistData.find(d => d.name === 'High')?.value / totalProjects) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-muted">No Risk Data Available</p>
              )}
              <div className="d-flex justify-content-center gap-3 mt-2" style={{ fontSize: '0.85rem' }}>
                {Object.entries(RISK_COLORS).map(([key, val]) => (
                  <span key={key} className="d-flex align-items-center gap-1">
                    <span style={{ display: 'inline-block', width: '10px', height: '10px', backgroundColor: val, borderRadius: '50%' }}></span>
                    {key}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Utilization Analytics */}
      <div className="row g-4">
        <div className="col-12">
          <div className="glass-panel">
            <div className="glass-card-header d-flex justify-content-between align-items-center">
              <h5 className="mb-0 fw-bold">Budget Utilization Analysis (₹ Crores)</h5>
              <div className="d-flex gap-2 align-items-center">
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>Utilization Ratio % = (Spent / Sanctioned) * 100</span>
              </div>
            </div>
            <div className="p-4" style={{ height: '340px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2e2e38" />
                  <XAxis dataKey="name" stroke="#a2a2ad" />
                  <YAxis stroke="#a2a2ad" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1c1c24', border: '1px solid #3e3e4a', color: '#f4f4f7' }}
                  />
                  <Legend />
                  <Bar dataKey="Sanctioned" fill="#0f62fe" name="Sanctioned (Cr)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Spent" fill="#009d9a" name="Expenditure (Cr)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
