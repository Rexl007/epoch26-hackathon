const express = require('express');
const cors = require('cors');
const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Load contract ABI and deployment info
let contractAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3'; // Default Hardhat address
let contractABI = [];

try {
  const deploymentPath = path.join(__dirname, '../shared/deployment.json');
  if (fs.existsSync(deploymentPath)) {
    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    contractAddress = deployment.contractAddress;
    console.log('📄 Loaded deployment:', contractAddress);
  }
} catch (e) {
  console.log('⚠️  Using default contract address');
}

try {
  const artifactPath = path.join(__dirname, '../blockchain/artifacts/TraceRupee.sol/TraceRupee.json');
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    contractABI = artifact.abi;
    console.log('📄 Contract ABI loaded');
  }
} catch (e) {
  console.log('⚠️  ABI not found yet - will use after compilation');
}

// In-memory storage for demo purposes (simulates AI analysis results)
const aiAnalysisResults = new Map();
const mockParticipants = [
  { id: 'ADMIN_001', name: 'System Administrator', role: 'ADMIN' },
  { id: 'DIST_001', name: 'Mumbai District Office', role: 'DISTRICT_OFFICE' },
  { id: 'NGO_001', name: 'Rural Development Foundation', role: 'NGO_CONTRACTOR' },
  { id: 'FW_001', name: 'Ramesh Patil (Field Worker)', role: 'FIELD_WORKER' },
  { id: 'BEN_001', name: 'Sunita Devi (Beneficiary)', role: 'BENEFICIARY' },
  { id: 'AUD_001', name: 'Government Auditor', role: 'AUDITOR' }
];

const mockTransactions = [
  {
    txId: 'TX_DEMO_001',
    fromParticipant: 'ADMIN_001',
    toParticipant: 'DIST_001',
    amount: 500000000, // ₹50 Lakhs in paise
    fundType: 'PM_KISAN',
    schemeName: 'PM-KISAN',
    description: 'Q1 2024 Fund Allocation to Mumbai District',
    status: 'COMPLETED',
    isFlagged: false,
    flagReason: '',
    timestamp: Date.now() - 86400000 * 2,
    evidenceHash: 'QmX7Kd9fP3mN2vL8wR5tY6uH4jC1bA9sE0qW3xZ7nM5kF2p'
  },
  {
    txId: 'TX_DEMO_002',
    fromParticipant: 'DIST_001',
    toParticipant: 'NGO_001',
    amount: 150000000, // ₹15 Lakhs
    fundType: 'MGNREGA',
    schemeName: 'MGNREGA',
    description: 'Rural Employment Scheme - Phase 1',
    status: 'COMPLETED',
    isFlagged: false,
    flagReason: '',
    timestamp: Date.now() - 86400000,
    evidenceHash: 'QmY8Le0gQ4nO3wM9xS6uI5vJ2dD0cB1tF4rX8yA6oN7lG3q'
  },
  {
    txId: 'TX_DEMO_003',
    fromParticipant: 'NGO_001',
    toParticipant: 'FW_001',
    amount: 5000000, // ₹50,000
    fundType: 'AAWAAS_YOJANA',
    schemeName: 'AAWAAS_YOJANA',
    description: 'Housing construction payment - Village Kopardi',
    status: 'FLAGGED',
    isFlagged: true,
    flagReason: 'AI Alert: Amount exceeds typical range for this transaction type. No geotagged photos submitted.',
    timestamp: Date.now() - 3600000,
    evidenceHash: 'QmZ9Mf1hR5oP4xN0yT7vK3wL6eE2dC5uG9sY1zA8pO4mH7r'
  },
  {
    txId: 'TX_DEMO_004',
    fromParticipant: 'FW_001',
    toParticipant: 'BEN_001',
    amount: 600000, // ₹6,000
    fundType: 'PM_KISAN',
    schemeName: 'PM-KISAN',
    description: 'Direct benefit transfer to farmer',
    status: 'COMPLETED',
    isFlagged: false,
    flagReason: '',
    timestamp: Date.now() - 1800000,
    evidenceHash: 'QmA0Ng2iS6pQ5yO1zU8wM4xL7fF3eD6vH0tZ2aB9qP5nI8s'
  }
];

// AI Engine simulation endpoint
app.post('/api/ai/analyze', (req, res) => {
  const { transaction } = req.body;
  
  // Simulate AI analysis
  const flags = [];
  
  // Check for unusual amounts
  if (transaction.amount > 10000000 && transaction.fundType === 'AAWAAS_YOJANA') {
    flags.push({
      severity: 'HIGH',
      reason: 'Amount exceeds typical range for this transaction type',
      confidence: 0.87
    });
  }
  
  // Check for missing documentation patterns
  if (!transaction.evidenceHash || transaction.evidenceHash.length < 10) {
    flags.push({
      severity: 'MEDIUM',
      reason: 'Missing or incomplete evidence documentation',
      confidence: 0.92
    });
  }
  
  // Check for timing anomalies
  if (transaction.timestamp && Date.now() - transaction.timestamp < 300000) {
    flags.push({
      severity: 'LOW',
      reason: 'Transaction processed unusually fast',
      confidence: 0.65
    });
  }
  
  const result = {
    txId: transaction.txId,
    isSuspicious: flags.length > 0,
    flags: flags,
    riskScore: flags.reduce((acc, f) => acc + (f.severity === 'HIGH' ? 3 : f.severity === 'MEDIUM' ? 2 : 1), 0),
    analyzedAt: new Date().toISOString()
  };
  
  aiAnalysisResults.set(transaction.txId, result);
  res.json(result);
});

// Get all transactions with optional filtering
app.get('/api/transactions', (req, res) => {
  const { status, flagged, participant } = req.query;
  let filtered = [...mockTransactions];
  
  if (status) {
    filtered = filtered.filter(t => t.status === status.toUpperCase());
  }
  
  if (flagged !== undefined) {
    const isFlagged = flagged === 'true';
    filtered = filtered.filter(t => t.isFlagged === isFlagged);
  }
  
  if (participant) {
    filtered = filtered.filter(t => 
      t.fromParticipant === participant || t.toParticipant === participant
    );
  }
  
  res.json({
    success: true,
    count: filtered.length,
    transactions: filtered.map(t => ({
      ...t,
      amountInRupees: t.amount / 100,
      timestamp: new Date(t.timestamp).toISOString()
    }))
  });
});

// Get single transaction
app.get('/api/transactions/:txId', (req, res) => {
  const tx = mockTransactions.find(t => t.txId === req.params.txId);
  if (!tx) {
    return res.status(404).json({ success: false, error: 'Transaction not found' });
  }
  
  res.json({
    success: true,
    transaction: {
      ...tx,
      amountInRupees: tx.amount / 100,
      timestamp: new Date(tx.timestamp).toISOString()
    }
  });
});

// Get participants
app.get('/api/participants', (req, res) => {
  const { role } = req.query;
  let filtered = [...mockParticipants];
  
  if (role) {
    filtered = filtered.filter(p => p.role === role.toUpperCase());
  }
  
  res.json({
    success: true,
    count: filtered.length,
    participants: filtered
  });
});

// Get dashboard stats
app.get('/api/stats', (req, res) => {
  const totalTransactions = mockTransactions.length;
  const flaggedTransactions = mockTransactions.filter(t => t.isFlagged).length;
  const totalDisbursed = mockTransactions
    .filter(t => t.status === 'COMPLETED')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalFlaggedAmount = mockTransactions
    .filter(t => t.isFlagged)
    .reduce((acc, t) => acc + t.amount, 0);
  
  const schemeStats = {};
  mockTransactions.forEach(t => {
    if (!schemeStats[t.schemeName]) {
      schemeStats[t.schemeName] = { allocated: 0, disbursed: 0, flagged: 0, count: 0 };
    }
    schemeStats[t.schemeName].count++;
    if (t.status === 'COMPLETED') {
      schemeStats[t.schemeName].disbursed += t.amount;
    }
    if (t.isFlagged) {
      schemeStats[t.schemeName].flagged += t.amount;
    }
  });
  
  res.json({
    success: true,
    stats: {
      totalTransactions,
      flaggedTransactions,
      totalDisbursed: totalDisbursed / 100,
      totalFlaggedAmount: totalFlaggedAmount / 100,
      schemeStats: Object.entries(schemeStats).map(([name, data]) => ({
        name,
        ...data,
        disbursed: data.disbursed / 100,
        flagged: data.flagged / 100
      }))
    }
  });
});

// Get AI analysis for a transaction
app.get('/api/ai/analysis/:txId', (req, res) => {
  const result = aiAnalysisResults.get(req.params.txId);
  if (!result) {
    return res.status(404).json({ success: false, error: 'Analysis not found' });
  }
  res.json({ success: true, analysis: result });
});

// Flag a transaction (simulate AI oracle)
app.post('/api/transactions/:txId/flag', (req, res) => {
  const { reason } = req.body;
  const tx = mockTransactions.find(t => t.txId === req.params.txId);
  
  if (!tx) {
    return res.status(404).json({ success: false, error: 'Transaction not found' });
  }
  
  tx.isFlagged = true;
  tx.flagReason = reason;
  tx.status = 'FLAGGED';
  
  res.json({
    success: true,
    message: 'Transaction flagged successfully',
    transaction: tx
  });
});

// Blockchain interaction endpoint (when contract is deployed)
app.get('/api/blockchain/status', (req, res) => {
  res.json({
    success: true,
    contractAddress,
    network: 'Hardhat Local',
    chainId: 31337,
    abiLoaded: contractABI.length > 0
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 TraceRupee Backend running on port ${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api`);
});
