import React, { useState, useEffect } from 'react';

// Mock data for demo (will be replaced with API calls)
const mockStats = {
  totalTransactions: 4,
  flaggedTransactions: 1,
  totalDisbursed: 6506000, // ₹65.06 Lakhs
  totalFlaggedAmount: 50000, // ₹50,000
  schemeStats: [
    { name: 'PM-KISAN', disbursed: 5600000, flagged: 0 },
    { name: 'MGNREGA', disbursed: 1500000, flagged: 0 },
    { name: 'AAWAAS_YOJANA', disbursed: 0, flagged: 50000 }
  ]
};

const mockTransactions = [
  {
    txId: 'TX_DEMO_001',
    fromParticipant: 'ADMIN_001',
    toParticipant: 'DIST_001',
    amountInRupees: 5000000,
    fundType: 'PM_KISAN',
    description: 'Q1 2024 Fund Allocation to Mumbai District',
    status: 'COMPLETED',
    isFlagged: false,
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    txId: 'TX_DEMO_002',
    fromParticipant: 'DIST_001',
    toParticipant: 'NGO_001',
    amountInRupees: 1500000,
    fundType: 'MGNREGA',
    description: 'Rural Employment Scheme - Phase 1',
    status: 'COMPLETED',
    isFlagged: false,
    timestamp: new Date(Date.now() - 86400000).toISOString()
  },
  {
    txId: 'TX_DEMO_003',
    fromParticipant: 'NGO_001',
    toParticipant: 'FW_001',
    amountInRupees: 50000,
    fundType: 'AAWAAS_YOJANA',
    description: 'Housing construction payment - Village Kopardi',
    status: 'FLAGGED',
    isFlagged: true,
    flagReason: 'AI Alert: Amount exceeds typical range. No geotagged photos submitted.',
    timestamp: new Date(Date.now() - 3600000).toISOString()
  },
  {
    txId: 'TX_DEMO_004',
    fromParticipant: 'FW_001',
    toParticipant: 'BEN_001',
    amountInRupees: 6000,
    fundType: 'PM_KISAN',
    description: 'Direct benefit transfer to farmer',
    status: 'COMPLETED',
    isFlagged: false,
    timestamp: new Date(Date.now() - 1800000).toISOString()
  }
];

const participantNames = {
  'ADMIN_001': 'System Administrator',
  'DIST_001': 'Mumbai District Office',
  'NGO_001': 'Rural Development Foundation',
  'FW_001': 'Ramesh Patil (Field Worker)',
  'BEN_001': 'Sunita Devi (Beneficiary)',
  'AUD_001': 'Government Auditor'
};

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(mockStats);
  const [transactions, setTransactions] = useState(mockTransactions);
  const [loading, setLoading] = useState(false);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusClass = (status) => {
    return `status-${status.toLowerCase()}`;
  };

  const renderDashboard = () => (
    <div className="main-content">
      {/* Alert Banner */}
      {stats.flaggedTransactions > 0 && (
        <div className="alert-banner">
          <div className="alert-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div className="alert-content">
            <h3>⚠️ {stats.flaggedTransactions} Suspicious Transaction{stats.flaggedTransactions > 1 ? 's' : ''} Detected</h3>
            <p>AI has flagged transactions requiring immediate review. Total flagged amount: {formatCurrency(stats.totalFlaggedAmount)}</p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(stats.totalDisbursed)}</div>
          <div className="stat-change positive">↑ Across all schemes</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Transactions</div>
          <div className="stat-value">{stats.totalTransactions}</div>
          <div className="stat-change">On blockchain</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Flagged Transactions</div>
          <div className="stat-value" style={{color: 'var(--danger)'}}>{stats.flaggedTransactions}</div>
          <div className="stat-change negative">Requires review</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Success Rate</div>
          <div className="stat-value" style={{color: 'var(--success)'}}>
            {((stats.totalTransactions - stats.flaggedTransactions) / stats.totalTransactions * 100).toFixed(0)}%
          </div>
          <div className="stat-change positive">Clean transactions</div>
        </div>
      </div>

      {/* Scheme Distribution */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Fund Distribution by Scheme</h2>
        </div>
        <div className="scheme-bar">
          {stats.schemeStats.map((scheme) => {
            const percentage = stats.totalDisbursed > 0 
              ? (scheme.disbursed / stats.totalDisbursed * 100) 
              : 0;
            const barClass = scheme.name.includes('KISAN') ? 'pm-kisan' 
              : scheme.name.includes('MGNREGA') ? 'mgnrega' 
              : 'aawaas';
            
            return (
              <div key={scheme.name} className="scheme-item">
                <div className="scheme-header">
                  <span>{scheme.name}</span>
                  <span>{formatCurrency(scheme.disbursed)} {scheme.flagged > 0 && `(₹${scheme.flagged.toLocaleString()} flagged)`}</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-fill ${barClass}`} 
                    style={{width: `${percentage}%`}}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Flagged */}
      {transactions.filter(t => t.isFlagged).length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">🚨 Flagged Transactions (AI Detected)</h2>
          </div>
          <div className="transaction-list">
            {transactions.filter(t => t.isFlagged).map((tx) => (
              <div key={tx.txId} className="transaction-item">
                <div className="tx-id">{tx.txId}</div>
                <div className="tx-participants">
                  <div>{participantNames[tx.fromParticipant] || tx.fromParticipant}</div>
                  <div>→ {participantNames[tx.toParticipant] || tx.toParticipant}</div>
                </div>
                <div className="tx-amount">{formatCurrency(tx.amountInRupees)}</div>
                <div><span className={`tx-status ${getStatusClass(tx.status)}`}>{tx.status}</span></div>
                <div className="flag-badge">
                  <span>⚠️ {tx.flagReason}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderTransactions = () => (
    <div className="main-content">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Transactions on Blockchain</h2>
        </div>
        <div className="transaction-list">
          {transactions.map((tx) => (
            <div key={tx.txId} className="transaction-item">
              <div className="tx-id">{tx.txId}</div>
              <div className="tx-participants">
                <div>{participantNames[tx.fromParticipant] || tx.fromParticipant}</div>
                <div>→ {participantNames[tx.toParticipant] || tx.toParticipant}</div>
                <div style={{fontSize: '0.75rem', marginTop: '0.25rem'}}>{tx.description}</div>
              </div>
              <div className="tx-amount">{formatCurrency(tx.amountInRupees)}</div>
              <div><span className={`tx-status ${getStatusClass(tx.status)}`}>{tx.status}</span></div>
              <div>
                {tx.isFlagged ? (
                  <span className="flag-badge">⚠️ AI Flagged</span>
                ) : (
                  <span style={{color: 'var(--success)', fontSize: '0.75rem'}}>✓ Verified</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderFlow = () => (
    <div className="main-content">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Fund Flow Visualization</h2>
        </div>
        <div style={{padding: '2rem', textAlign: 'center'}}>
          <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', flexWrap: 'wrap'}}>
            {['Government', 'District Office', 'NGO/Contractor', 'Field Worker', 'Beneficiary'].map((role, idx) => (
              <React.Fragment key={role}>
                <div style={{
                  padding: '1rem 1.5rem',
                  background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
                  borderRadius: '12px',
                  fontWeight: '600'
                }}>
                  {role}
                </div>
                {idx < 4 && (
                  <div style={{color: 'var(--success)', fontSize: '1.5rem'}}>→</div>
                )}
              </React.Fragment>
            ))}
          </div>
          <div style={{marginTop: '3rem', padding: '1.5rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', border: '1px solid var(--success)'}}>
            <h3 style={{color: 'var(--success)', marginBottom: '0.5rem'}}>✓ Tamper-Proof Blockchain Ledger</h3>
            <p style={{color: 'var(--text-secondary)'}}>Every transaction is immutably recorded and verifiable by citizens, auditors, and government officials.</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="logo">
            <div className="logo-icon">₹</div>
            <span>TraceRupee</span>
          </div>
          <nav className="nav-tabs">
            <button 
              className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              Dashboard
            </button>
            <button 
              className={`nav-tab ${activeTab === 'transactions' ? 'active' : ''}`}
              onClick={() => setActiveTab('transactions')}
            >
              Transactions
            </button>
            <button 
              className={`nav-tab ${activeTab === 'flow' ? 'active' : ''}`}
              onClick={() => setActiveTab('flow')}
            >
              Fund Flow
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'transactions' && renderTransactions()}
      {activeTab === 'flow' && renderFlow()}

      {/* Footer */}
      <footer className="footer">
        <p>TraceRupee — Welfare Fund Accountability Engine | Built for India's Last-Mile Transparency</p>
        <p style={{marginTop: '0.5rem', opacity: 0.7}}>Blockchain • AI-Powered Fraud Detection • Multi-Role Access</p>
      </footer>
    </div>
  );
}

export default App;
