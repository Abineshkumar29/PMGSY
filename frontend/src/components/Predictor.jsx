import React, { useState } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from 'recharts';
import { Play, Sparkles, AlertTriangle, ShieldCheck, HelpCircle } from 'lucide-react';

const STATES = [
  "Bihar", "Uttar Pradesh", "Chhattisgarh", "Jharkhand", 
  "Madhya Pradesh", "Odisha", "Assam", "Rajasthan", "Jammu & Kashmir"
];

const STATUSES = ["Sanctioned", "In Progress", "Completed"];

export default function Predictor({ onPredictionAdded }) {
  const [formData, setFormData] = useState({
    road_length: 8.5,
    bridge_length: 0.0,
    sanction_cost: 5800000, // INR
    expenditure: 3200000, // INR
    physical_progress: 55,
    state: "Bihar",
    project_status: "In Progress"
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [shapData, setShapData] = useState([]);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'state' || name === 'project_status' ? value : parseFloat(value) || 0
    }));
  };

  const handleProgressChange = (e) => {
    const progress = parseFloat(e.target.value) || 0;
    let status = formData.project_status;
    
    // Automatically infer status from progress for convenience
    if (progress === 100) status = "Completed";
    else if (progress === 0) status = "Sanctioned";
    else status = "In Progress";

    setFormData(prev => ({
      ...prev,
      physical_progress: progress,
      project_status: status
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setShapData([]);

    try {
      // 1. Fetch prediction
      const predRes = await fetch('/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!predRes.ok) throw new Error("Prediction API request failed.");
      const predData = await predRes.json();
      
      if (predData.error) throw new Error(predData.error);
      setResult(predData);

      // 2. Fetch SHAP explanation
      const expRes = await fetch('/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (expRes.ok) {
        const expData = await expRes.json();
        // format explanation array for recharts
        if (expData.explanation) {
          // Keep top 8 features for readability
          setShapData(expData.explanation.slice(0, 8));
        }
      }
      
      if (onPredictionAdded) {
        onPredictionAdded();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadgeColor = (risk) => {
    if (risk === 'High') return 'bg-danger text-white';
    if (risk === 'Medium') return 'bg-warning text-dark';
    return 'bg-success text-white';
  };

  const getSchemeBadgeColor = (scheme) => {
    if (scheme === 'PMGSY-I') return '#009d9a';
    if (scheme === 'PMGSY-II') return '#0f62fe';
    if (scheme === 'RCPLWEA') return '#8a3ffc';
    return '#0043ce';
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">AI Classifier Engine</h2>
        <p className="text-muted mb-0">Classify infrastructure projects, assess delay risk, and view model explainability metrics.</p>
      </div>

      <div className="row g-4">
        {/* Form Column */}
        <div className="col-lg-5">
          <div className="glass-panel p-4 h-100">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <Sparkles className="text-teal" style={{ color: '#009d9a' }} size={20} />
              Project Attributes
            </h5>
            
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label text-secondary" style={{ fontSize: '0.9rem' }}>Road Length (km)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  name="road_length" 
                  className="form-control custom-input" 
                  value={formData.road_length} 
                  onChange={handleInputChange} 
                  required 
                  min="0"
                />
              </div>

              <div className="mb-3">
                <label className="form-label text-secondary" style={{ fontSize: '0.9rem' }}>Bridge Length (km)</label>
                <input 
                  type="number" 
                  step="0.001" 
                  name="bridge_length" 
                  className="form-control custom-input" 
                  value={formData.bridge_length} 
                  onChange={handleInputChange} 
                  required 
                  min="0"
                />
              </div>

              <div className="mb-3">
                <label className="form-label text-secondary" style={{ fontSize: '0.9rem' }}>Sanctioned Cost (₹ INR)</label>
                <input 
                  type="number" 
                  name="sanction_cost" 
                  className="form-control custom-input" 
                  value={formData.sanction_cost} 
                  onChange={handleInputChange} 
                  required 
                  min="0"
                />
                <span className="text-muted d-block mt-1" style={{ fontSize: '0.8rem' }}>
                  ≈ ₹ {(formData.sanction_cost / 100000).toFixed(2)} Lakhs (L)
                </span>
              </div>

              <div className="mb-3">
                <label className="form-label text-secondary" style={{ fontSize: '0.9rem' }}>Expenditure to Date (₹ INR)</label>
                <input 
                  type="number" 
                  name="expenditure" 
                  className="form-control custom-input" 
                  value={formData.expenditure} 
                  onChange={handleInputChange} 
                  required 
                  min="0"
                />
                <span className="text-muted d-block mt-1" style={{ fontSize: '0.8rem' }}>
                  Utilization: {formData.sanction_cost > 0 ? ((formData.expenditure / formData.sanction_cost) * 100).toFixed(1) : 0}%
                </span>
              </div>

              <div className="mb-3">
                <label className="form-label text-secondary d-flex justify-content-between" style={{ fontSize: '0.9rem' }}>
                  <span>Physical Progress (%)</span>
                  <span className="text-info fw-bold">{formData.physical_progress}%</span>
                </label>
                <input 
                  type="range" 
                  className="form-range" 
                  min="0" 
                  max="100" 
                  value={formData.physical_progress} 
                  onChange={handleProgressChange}
                />
              </div>

              <div className="mb-3">
                <label className="form-label text-secondary" style={{ fontSize: '0.9rem' }}>State (Geography)</label>
                <select 
                  name="state" 
                  className="form-select custom-select" 
                  value={formData.state} 
                  onChange={handleInputChange}
                >
                  {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="mb-4">
                <label className="form-label text-secondary" style={{ fontSize: '0.9rem' }}>Inferred Status</label>
                <select 
                  name="project_status" 
                  className="form-select custom-select" 
                  value={formData.project_status} 
                  onChange={handleInputChange}
                  disabled
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <button 
                type="submit" 
                className="btn-primary-custom w-100" 
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status"></span>
                    Evaluating Model...
                  </>
                ) : (
                  <>
                    <Play size={16} />
                    Classify PMGSY Project
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Prediction Results & Explanation Column */}
        <div className="col-lg-7">
          {error && (
            <div className="alert alert-danger glass-panel border-danger text-white mb-4 animate-fade-in" role="alert">
              <h5 className="alert-heading fw-bold">Classification Error</h5>
              <p className="mb-0">{error}</p>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="glass-panel p-5 h-100 d-flex flex-column align-items-center justify-content-center text-center">
              <div className="mb-4 p-4 rounded-circle bg-secondary d-flex align-items-center justify-content-center" style={{ width: '80px', height: '80px', backgroundColor: 'rgba(255,255,255,0.03)' }}>
                <Sparkles className="text-secondary" style={{ color: '#6e6e7a' }} size={40} />
              </div>
              <h4 className="fw-bold mb-2">Ready to Classify</h4>
              <p className="text-muted max-width-300" style={{ fontSize: '0.9rem' }}>
                Submit the project attributes form on the left to determine the correct PMGSY scheme classification.
              </p>
            </div>
          )}

          {loading && (
            <div className="glass-panel p-5 h-100 d-flex flex-column align-items-center justify-content-center">
              <div className="spinner-border text-info mb-3" style={{ width: '3rem', height: '3rem' }} role="status"></div>
              <h5 className="fw-bold mb-2">Executing Predict Pipeline</h5>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>Preprocessing, scaling features, predicting scheme, and generating SHAP values...</p>
            </div>
          )}

          {result && (
            <div className="d-flex flex-column gap-4 animate-fade-in h-100">
              {/* Top Result Card */}
              <div className="glass-panel p-4">
                <h5 className="fw-bold mb-4">Classification Results</h5>
                
                <div className="row g-4 align-items-center">
                  <div className="col-md-6 border-end border-secondary">
                    <span className="text-muted d-block mb-1" style={{ fontSize: '0.85rem', textTransform: 'uppercase' }}>Predicted Scheme</span>
                    <div className="d-flex align-items-center gap-3">
                      <span className="fs-3 fw-extrabold px-3 py-1 rounded" style={{
                        backgroundColor: `${getSchemeBadgeColor(result.predicted_scheme)}25`,
                        color: getSchemeBadgeColor(result.predicted_scheme),
                        border: `1px solid ${getSchemeBadgeColor(result.predicted_scheme)}50`,
                      }}>
                        {result.predicted_scheme}
                      </span>
                      <div>
                        <span className="d-block fw-bold fs-5 text-white">{result.confidence}%</span>
                        <span className="text-muted" style={{ fontSize: '0.8rem' }}>Confidence Score</span>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-6">
                    <span className="text-muted d-block mb-1" style={{ fontSize: '0.85rem', textTransform: 'uppercase' }}>Project Delay Risk</span>
                    <div className="d-flex align-items-center gap-3">
                      <span className={`fs-5 fw-bold px-3 py-1.5 rounded ${getRiskBadgeColor(result.delay_risk)}`}>
                        {result.delay_risk} Risk
                      </span>
                      <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                        {result.delay_risk === 'High' 
                          ? 'Immediate intervention recommended' 
                          : result.delay_risk === 'Medium' 
                            ? 'Monitor project closely' 
                            : 'Normal progress profile'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SHAP Explanation Card */}
              <div className="glass-panel p-4 flex-grow-1">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0">Explainable AI (SHAP Feature Influence)</h5>
                  <span className="badge bg-secondary text-info">XAI Mode</span>
                </div>
                <p className="text-muted mb-4" style={{ fontSize: '0.85rem' }}>
                  The horizontal bar chart below shows how each attribute influenced the model to predict <strong>{result.predicted_scheme}</strong>. Positive values (right) pushed the model toward this classification, while negative values (left) pushed it away.
                </p>

                {shapData.length > 0 ? (
                  <div style={{ height: '300px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={shapData}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#2e2e38" />
                        <XAxis type="number" stroke="#a2a2ad" />
                        <YAxis dataKey="feature" type="category" stroke="#a2a2ad" width={120} style={{ fontSize: '0.85rem' }} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1c1c24', border: '1px solid #3e3e4a', color: '#f4f4f7' }}
                          formatter={(value) => [value, 'SHAP Value']}
                        />
                        <ReferenceLine x={0} stroke="#3e3e4a" strokeWidth={2} />
                        <Bar dataKey="shap_value" name="Feature Contribution">
                          {shapData.map((entry, index) => {
                            const isPositive = entry.shap_value >= 0;
                            return (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={isPositive ? '#009d9a' : '#da1e28'} 
                              />
                            );
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="d-flex justify-content-center align-items-center py-5">
                    <p className="text-muted">SHAP values calculation failed or not loaded.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
