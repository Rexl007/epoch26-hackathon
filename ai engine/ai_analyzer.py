#!/usr/bin/env python3
"""
TraceRupee AI Engine - Anomaly Detection for Welfare Fund Transactions
Detects suspicious patterns in fund disbursement chains
"""

import json
import random
from datetime import datetime, timedelta
from typing import Dict, List, Any

class AIFraudDetector:
    def __init__(self):
        # Thresholds for anomaly detection
        self.thresholds = {
            'PM_KISAN': {'max_individual': 6000, 'max_batch': 1000000},
            'MGNREGA': {'max_individual': 50000, 'max_batch': 5000000},
            'AAWAAS_YOJANA': {'max_individual': 150000, 'max_batch': 10000000},
            'OTHER': {'max_individual': 100000, 'max_batch': 5000000}
        }
        
        # Historical patterns (simulated)
        self.historical_patterns = {
            'NGO_001': {'avg_transaction': 2500000, 'std_dev': 500000},
            'FW_001': {'avg_transaction': 50000, 'std_dev': 15000},
            'DIST_001': {'avg_transaction': 10000000, 'std_dev': 3000000}
        }
    
    def analyze_transaction(self, transaction: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze a single transaction for anomalies"""
        flags = []
        risk_score = 0
        
        amount = transaction.get('amount', 0) / 100  # Convert from paise to rupees
        fund_type = transaction.get('fundType', 'OTHER')
        participant_id = transaction.get('toParticipant', '')
        evidence_hash = transaction.get('evidenceHash', '')
        
        # Check 1: Amount threshold violation
        threshold_check = self._check_amount_threshold(amount, fund_type)
        if threshold_check['violated']:
            flags.append({
                'severity': 'HIGH',
                'reason': f"Amount ₹{amount:,.0f} exceeds maximum limit of ₹{threshold_check['limit']:,.0f} for {fund_type}",
                'confidence': 0.92,
                'category': 'AMOUNT_ANOMALY'
            })
            risk_score += 3
        
        # Check 2: Statistical deviation from historical pattern
        if participant_id in self.historical_patterns:
            stat_check = self._check_statistical_deviation(
                amount, 
                self.historical_patterns[participant_id]
            )
            if stat_check['is_anomaly']:
                flags.append({
                    'severity': 'MEDIUM' if stat_check['z_score'] < 2.5 else 'HIGH',
                    'reason': f"Transaction amount deviates {stat_check['z_score']:.2f}σ from historical average for {participant_id}",
                    'confidence': min(0.95, 0.7 + (stat_check['z_score'] - 2) * 0.1),
                    'category': 'STATISTICAL_ANOMALY'
                })
                risk_score += 2 if stat_check['z_score'] < 2.5 else 3
        
        # Check 3: Missing or invalid evidence
        if not evidence_hash or len(evidence_hash) < 20:
            flags.append({
                'severity': 'MEDIUM',
                'reason': 'Missing or incomplete evidence documentation (IPFS hash invalid)',
                'confidence': 0.88,
                'category': 'DOCUMENTATION_MISSING'
            })
            risk_score += 2
        
        # Check 4: Unusual timing pattern
        timing_check = self._check_timing_pattern(transaction)
        if timing_check['is_suspicious']:
            flags.append({
                'severity': 'LOW',
                'reason': timing_check['reason'],
                'confidence': 0.65,
                'category': 'TIMING_ANOMALY'
            })
            risk_score += 1
        
        # Check 5: Role hierarchy violation (simulated)
        role_check = self._check_role_hierarchy(transaction)
        if not role_check['valid']:
            flags.append({
                'severity': 'HIGH',
                'reason': role_check['reason'],
                'confidence': 0.95,
                'category': 'ROLE_VIOLATION'
            })
            risk_score += 3
        
        return {
            'txId': transaction.get('txId', 'UNKNOWN'),
            'isSuspicious': len(flags) > 0,
            'riskScore': risk_score,
            'riskLevel': self._get_risk_level(risk_score),
            'flags': flags,
            'analyzedAt': datetime.utcnow().isoformat() + 'Z',
            'recommendation': self._get_recommendation(risk_score, flags)
        }
    
    def _check_amount_threshold(self, amount: float, fund_type: str) -> Dict[str, Any]:
        """Check if amount exceeds scheme thresholds"""
        if fund_type not in self.thresholds:
            fund_type = 'OTHER'
        
        max_limit = self.thresholds[fund_type]['max_individual']
        return {
            'violated': amount > max_limit,
            'limit': max_limit,
            'amount': amount
        }
    
    def _check_statistical_deviation(self, amount: float, pattern: Dict[str, float]) -> Dict[str, Any]:
        """Check for statistical anomalies using z-score"""
        avg = pattern['avg_transaction']
        std = pattern['std_dev']
        
        if std == 0:
            return {'is_anomaly': False, 'z_score': 0}
        
        z_score = abs(amount - avg) / std
        return {
            'is_anomaly': z_score > 2,
            'z_score': z_score,
            'expected_range': (avg - 2*std, avg + 2*std)
        }
    
    def _check_timing_pattern(self, transaction: Dict[str, Any]) -> Dict[str, Any]:
        """Check for suspicious timing patterns"""
        timestamp = transaction.get('timestamp', 0)
        if timestamp == 0:
            return {'is_suspicious': False}
        
        tx_time = datetime.fromtimestamp(timestamp / 1000)
        
        # Check if transaction happened outside business hours
        if tx_time.hour < 6 or tx_time.hour > 22:
            return {
                'is_suspicious': True,
                'reason': f'Transaction processed at unusual hour ({tx_time.hour}:00)'
            }
        
        # Check if transaction happened on weekend
        if tx_time.weekday() >= 5:
            return {
                'is_suspicious': True,
                'reason': 'Transaction processed on weekend'
            }
        
        return {'is_suspicious': False}
    
    def _check_role_hierarchy(self, transaction: Dict[str, Any]) -> Dict[str, Any]:
        """Validate role-based transfer rules"""
        # Simulated role validation
        from_participant = transaction.get('fromParticipant', '')
        to_participant = transaction.get('toParticipant', '')
        
        # Simple rule: ADMIN can send to anyone, but others have restrictions
        if from_participant.startswith('ADMIN'):
            return {'valid': True}
        
        # District Office should not send directly to Beneficiary
        if from_participant.startswith('DIST') and to_participant.startswith('BEN'):
            return {
                'valid': False,
                'reason': 'District Office cannot transfer directly to Beneficiary (missing intermediary)'
            }
        
        return {'valid': True}
    
    def _get_risk_level(self, risk_score: int) -> str:
        """Convert risk score to level"""
        if risk_score >= 8:
            return 'CRITICAL'
        elif risk_score >= 5:
            return 'HIGH'
        elif risk_score >= 3:
            return 'MEDIUM'
        elif risk_score >= 1:
            return 'LOW'
        return 'NONE'
    
    def _get_recommendation(self, risk_score: int, flags: List[Dict]) -> str:
        """Generate actionable recommendation"""
        if risk_score >= 8:
            return 'IMMEDIATE ACTION: Freeze transaction and initiate audit investigation'
        elif risk_score >= 5:
            return 'URGENT: Flag for manual review by senior auditor within 24 hours'
        elif risk_score >= 3:
            return 'REVIEW: Request additional documentation from concerned parties'
        elif risk_score >= 1:
            return 'MONITOR: Add to watchlist for pattern analysis'
        return 'APPROVE: No anomalies detected'


# Demo data generator
def generate_demo_transactions() -> List[Dict[str, Any]]:
    """Generate sample transactions for demonstration"""
    return [
        {
            'txId': 'TX_DEMO_001',
            'fromParticipant': 'ADMIN_001',
            'toParticipant': 'DIST_001',
            'amount': 500000000,  # ₹50 Lakhs
            'fundType': 'PM_KISAN',
            'schemeName': 'PM-KISAN',
            'description': 'Q1 2024 Fund Allocation',
            'timestamp': int((datetime.now() - timedelta(days=2)).timestamp() * 1000),
            'evidenceHash': 'QmX7Kd9fP3mN2vL8wR5tY6uH4jC1bA9sE0qW3xZ7nM5kF2p'
        },
        {
            'txId': 'TX_DEMO_002',
            'fromParticipant': 'DIST_001',
            'toParticipant': 'NGO_001',
            'amount': 150000000,  # ₹15 Lakhs
            'fundType': 'MGNREGA',
            'schemeName': 'MGNREGA',
            'description': 'Rural Employment Scheme',
            'timestamp': int((datetime.now() - timedelta(days=1)).timestamp() * 1000),
            'evidenceHash': 'QmY8Le0gQ4nO3wM9xS6uI5vJ2dD0cB1tF4rX8yA6oN7lG3q'
        },
        {
            'txId': 'TX_DEMO_003',
            'fromParticipant': 'NGO_001',
            'toParticipant': 'FW_001',
            'amount': 50000000,  # ₹5 Lakhs - SUSPICIOUS (too high for field worker)
            'fundType': 'AAWAAS_YOJANA',
            'schemeName': 'AAWAAS_YOJANA',
            'description': 'Housing construction payment',
            'timestamp': int((datetime.now() - timedelta(hours=1)).timestamp() * 1000),
            'evidenceHash': ''  # Missing evidence - RED FLAG
        },
        {
            'txId': 'TX_DEMO_004',
            'fromParticipant': 'FW_001',
            'toParticipant': 'BEN_001',
            'amount': 600000,  # ₹6,000
            'fundType': 'PM_KISAN',
            'schemeName': 'PM-KISAN',
            'description': 'Direct benefit transfer',
            'timestamp': int((datetime.now() - timedelta(minutes=30)).timestamp() * 1000),
            'evidenceHash': 'QmA0Ng2iS6pQ5yO1zU8wM4xL7fF3eD6vH0tZ2aB9qP5nI8s'
        }
    ]


if __name__ == '__main__':
    print("🤖 TraceRupee AI Fraud Detection Engine")
    print("=" * 50)
    
    detector = AIFraudDetector()
    transactions = generate_demo_transactions()
    
    print(f"\nAnalyzing {len(transactions)} transactions...\n")
    
    for tx in transactions:
        result = detector.analyze_transaction(tx)
        print(f"Transaction: {result['txId']}")
        print(f"  Risk Level: {result['riskLevel']} (Score: {result['riskScore']})")
        print(f"  Suspicious: {'⚠️ YES' if result['isSuspicious'] else '✅ NO'}")
        
        if result['flags']:
            print(f"  Flags ({len(result['flags'])}):")
            for flag in result['flags']:
                print(f"    - [{flag['severity']}] {flag['reason']}")
                print(f"      Confidence: {flag['confidence']:.0%}")
        
        print(f"  Recommendation: {result['recommendation']}")
        print()
    
    print("\n" + "=" * 50)
    print("Analysis complete. Export results to backend API.")
