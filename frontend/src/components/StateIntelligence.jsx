import React, { useState } from 'react';
import { Compass, ArrowUpDown, ShieldAlert, Award } from 'lucide-react';

export default function StateIntelligence({ data, loading }) {
  const [sortField, setSortField] = useState('total_projects');
  const [sortAsc, setSortAsc] = useState(false);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-info" role="status">
          <span className="visually-hidden">Loading Intelligence Data...</span>
        </div>
      </div>
    );
  }

  const stats = data?.training_stats || {};
  const stateStats = stats.state_statistics || [];

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  // Sort State Data
  const sortedStates = [...stateStats].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];
    
    if (typeof valA === 'string') {
      return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    
    return sortAsc ? valA - valB : valB - valA;
  });

  return (
    <div className="animate-fade-in">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">State Infrastructure Intelligence</h2>
        <p className="text-muted mb-0">Geographical analysis of PMGSY projects, funding allocations, and completion performance metrics.</p>
      </div>

      <div className="row g-4 mb-4">
        {/* Highlight Stats */}
        <div className="col-md-6">
          <div className="glass-panel p-4 d-flex align-items-center gap-4">
            <div className="p-3 rounded-circle bg-success bg-opacity-10 text-success">
              <Award size={36} />
            </div>
            <div>
              <h5 className="fw-bold mb-1">Top Performing Region</h5>
              {stateStats.length > 0 ? (
                <>
                  <h4 className="fw-bold text-success mb-1">
                    {[...stateStats].sort((a, b) => b.completion_rate - a.completion_rate)[0]?.state}
                  </h4>
                  <span className="text-muted" style={{ fontSize: '0.85rem' }}>
                    Highest project completion rate (
                    {[...stateStats].sort((a, b) => b.completion_rate - a.completion_rate)[0]?.completion_rate.toFixed(1)}
                    %)
                  </span>
                </>
              ) : (
                <span className="text-muted">Calculating...</span>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="glass-panel p-4 d-flex align-items-center gap-4">
            <div className="p-3 rounded-circle bg-danger bg-opacity-10 text-danger">
              <ShieldAlert size={36} />
            </div>
            <div>
              <h5 className="fw-bold mb-1">Highest Delay Risk Region</h5>
              {stateStats.length > 0 ? (
                <>
                  <h4 className="fw-bold text-danger mb-1">
                    {[...stateStats].sort((a, b) => b.high_risk_rate - a.high_risk_rate)[0]?.state}
                  </h4>
                  <span className="text-muted" style={{ fontSize: '0.85rem' }}>
                    Highest density of delayed projects (
                    {[...stateStats].sort((a, b) => b.high_risk_rate - a.high_risk_rate)[0]?.high_risk_rate.toFixed(1)}
                    %)
                  </span>
                </>
              ) : (
                <span className="text-muted">Calculating...</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Intelligence Table */}
      <div className="glass-panel">
        <div className="glass-card-header d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fw-bold">State-wise Infrastructure Metrics</h5>
          <span className="text-info d-flex align-items-center gap-1" style={{ fontSize: '0.85rem' }}>
            <Compass size={16} /> Interactive Geographic Matrix
          </span>
        </div>
        
        <div className="table-responsive">
          <table className="table table-dark table-hover table-striped mb-0 align-middle">
            <thead>
              <tr className="border-bottom border-secondary text-secondary" style={{ fontSize: '0.85rem', textTransform: 'uppercase' }}>
                <th style={{ cursor: 'pointer', padding: '16px 20px' }} onClick={() => handleSort('state')}>
                  State Name <ArrowUpDown size={14} className="ms-1" />
                </th>
                <th className="text-center" style={{ cursor: 'pointer', padding: '16px 20px' }} onClick={() => handleSort('total_projects')}>
                  Total Projects <ArrowUpDown size={14} className="ms-1" />
                </th>
                <th className="text-end" style={{ cursor: 'pointer', padding: '16px 20px' }} onClick={() => handleSort('avg_cost')}>
                  Avg Sanction Cost <ArrowUpDown size={14} className="ms-1" />
                </th>
                <th className="text-end" style={{ cursor: 'pointer', padding: '16px 20px' }} onClick={() => handleSort('avg_len')}>
                  Avg Road Length <ArrowUpDown size={14} className="ms-1" />
                </th>
                <th style={{ cursor: 'pointer', padding: '16px 20px', width: '25%' }} onClick={() => handleSort('completion_rate')}>
                  Completion Rate <ArrowUpDown size={14} className="ms-1" />
                </th>
                <th className="text-center" style={{ cursor: 'pointer', padding: '16px 20px' }} onClick={() => handleSort('high_risk_rate')}>
                  High Delay Risk <ArrowUpDown size={14} className="ms-1" />
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedStates.map((row) => (
                <tr key={row.state} className="border-bottom border-secondary">
                  <td className="fw-semibold text-white" style={{ padding: '14px 20px' }}>{row.state}</td>
                  <td className="text-center text-info" style={{ padding: '14px 20px' }}>{row.total_projects}</td>
                  <td className="text-end text-white" style={{ padding: '14px 20px' }}>
                    ₹ {(row.avg_cost / 100000).toFixed(1)} Lakhs
                  </td>
                  <td className="text-end text-white" style={{ padding: '14px 20px' }}>
                    {row.avg_len.toFixed(2)} km
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <div className="d-flex align-items-center gap-2">
                      <div className="progress flex-grow-1" style={{ height: '6px', backgroundColor: '#2e2e38' }}>
                        <div 
                          className="progress-bar" 
                          role="progressbar" 
                          style={{ 
                            width: `${row.completion_rate}%`, 
                            backgroundColor: row.completion_rate > 70 ? '#24a148' : (row.completion_rate > 40 ? '#ffb300' : '#da1e28'),
                            borderRadius: '3px' 
                          }}
                        ></div>
                      </div>
                      <span style={{ fontSize: '0.85rem' }} className="fw-bold">{row.completion_rate.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="text-center" style={{ padding: '14px 20px' }}>
                    <span className={`badge ${row.high_risk_rate > 25 ? 'bg-danger text-white' : (row.high_risk_rate > 12 ? 'bg-warning text-dark' : 'bg-success text-white')}`} style={{ fontSize: '0.8rem' }}>
                      {row.high_risk_rate.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
              {sortedStates.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">No state intelligence data available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
