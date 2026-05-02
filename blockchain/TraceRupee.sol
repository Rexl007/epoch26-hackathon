// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract TraceRupee {
    enum Role { ADMIN, DISTRICT_OFFICE, NGO_CONTRACTOR, FIELD_WORKER, BENEFICIARY, AUDITOR, PUBLIC }
    enum TransactionStatus { PENDING, APPROVED, REJECTED, FLAGGED, COMPLETED }
    enum FundType { PM_KISAN, MGNREGA, AAWAAS_YOJANA, OTHER }

    struct Participant {
        string id;
        string name;
        Role role;
        bool isActive;
        uint256 createdAt;
    }

    struct Transaction {
        string txId;
        string fromParticipant;
        string toParticipant;
        uint256 amount; // in paise (to avoid floating point)
        FundType fundType;
        string schemeName;
        string description;
        TransactionStatus status;
        bool isFlagged;
        string flagReason;
        uint256 timestamp;
        string evidenceHash; // IPFS hash of documents
        uint256 blockNumber;
    }

    struct FundAllocation {
        string schemeId;
        uint256 totalAllocated;
        uint256 totalDisbursed;
        uint256 totalFlagged;
        uint256 transactionCount;
    }

    // State variables
    mapping(string => Participant) public participants;
    mapping(string => Transaction) public transactions;
    mapping(string => FundAllocation) public fundAllocations;
    mapping(string => string[]) public participantTransactions;
    string[] public allTransactionIds;
    
    address public owner;
    uint256 public totalTransactions;
    uint256 public flaggedCount;

    // Events
    event ParticipantRegistered(string indexed participantId, Role role, string name);
    event FundTransferred(string indexed txId, string from, string to, uint256 amount, FundType fundType);
    event TransactionFlagged(string indexed txId, string reason);
    event TransactionApproved(string indexed txId);
    event TransactionRejected(string indexed txId);
    event AuditLog(string indexed action, string actor, string details);

    modifier onlyAdmin() {
        require(participants[msg.sender].role == Role.ADMIN, "Only admin can perform this action");
        _;
    }

    modifier onlyAuditor() {
        require(
            participants[msg.sender].role == Role.AUDITOR || 
            participants[msg.sender].role == Role.ADMIN,
            "Only auditor or admin can perform this action"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
        // Register initial admin
        participants[msg.sender] = Participant({
            id: "ADMIN_001",
            name: "System Administrator",
            role: Role.ADMIN,
            isActive: true,
            createdAt: block.timestamp
        });
        
        // Initialize fund schemes
        fundAllocations["PM_KISAN"] = FundAllocation("PM_KISAN", 0, 0, 0, 0);
        fundAllocations["MGNREGA"] = FundAllocation("MGNREGA", 0, 0, 0, 0);
        fundAllocations["AAWAAS_YOJANA"] = FundAllocation("AAWAAS_YOJANA", 0, 0, 0, 0);
        fundAllocations["OTHER"] = FundAllocation("OTHER", 0, 0, 0, 0);
    }

    // Register new participant (Admin only)
    function registerParticipant(
        string memory _id,
        string memory _name,
        Role _role
    ) external onlyAdmin returns (bool) {
        require(participants[_id].id.length == 0, "Participant already exists");
        
        participants[_id] = Participant({
            id: _id,
            name: _name,
            role: _role,
            isActive: true,
            createdAt: block.timestamp
        });
        
        emit ParticipantRegistered(_id, _role, _name);
        emit AuditLog("PARTICIPANT_REGISTERED", msg.sender, _id);
        return true;
    }

    // Allocate funds to a scheme
    function allocateFunds(
        string memory _schemeId,
        uint256 _amount
    ) external onlyAdmin returns (bool) {
        require(fundAllocations[_schemeId].totalAllocated > 0 || _amount > 0, "Invalid scheme");
        fundAllocations[_schemeId].totalAllocated += _amount;
        
        emit AuditLog("FUNDS_ALLOCATED", msg.sender, 
            string(abi.encodePacked(_schemeId, ": ", vm.toString(_amount))));
        return true;
    }

    // Transfer funds between participants
    function transferFunds(
        string memory _toParticipant,
        uint256 _amount,
        FundType _fundType,
        string memory _schemeName,
        string memory _description,
        string memory _evidenceHash
    ) external returns (string memory) {
        require(participants[msg.sender].isActive, "Sender not active");
        require(participants[_toParticipant].isActive, "Recipient not active");
        require(participants[_toParticipant].id.length > 0, "Recipient does not exist");
        
        // Validate role hierarchy
        require(
            isValidTransfer(participants[msg.sender].role, participants[_toParticipant].role),
            "Invalid transfer between roles"
        );

        string memory txId = generateTxId();
        
        transactions[txId] = Transaction({
            txId: txId,
            fromParticipant: participants[msg.sender].id,
            toParticipant: _toParticipant,
            amount: _amount,
            fundType: _fundType,
            schemeName: _schemeName,
            description: _description,
            status: TransactionStatus.PENDING,
            isFlagged: false,
            flagReason: "",
            timestamp: block.timestamp,
            evidenceHash: _evidenceHash,
            blockNumber: block.number
        });

        participantTransactions[participants[msg.sender].id].push(txId);
        participantTransactions[_toParticipant].push(txId);
        allTransactionIds.push(txId);
        
        fundAllocations[_schemeName].totalDisbursed += _amount;
        fundAllocations[_schemeName].transactionCount++;
        
        totalTransactions++;

        emit FundTransferred(txId, participants[msg.sender].id, _toParticipant, _amount, _fundType);
        
        return txId;
    }

    // Auto-flag suspicious transactions (called by AI oracle or admin)
    function flagTransaction(
        string memory _txId,
        string memory _reason
    ) external onlyAuditor returns (bool) {
        require(transactions[_txId].txId.length > 0, "Transaction does not exist");
        require(!transactions[_txId].isFlagged, "Already flagged");
        
        transactions[_txId].isFlagged = true;
        transactions[_txId].flagReason = _reason;
        transactions[_txId].status = TransactionStatus.FLAGGED;
        
        flaggedCount++;
        fundAllocations[transactions[_txId].schemeName].totalFlagged++;
        
        emit TransactionFlagged(_txId, _reason);
        emit AuditLog("TRANSACTION_FLAGGED", msg.sender, _txId);
        
        return true;
    }

    // Approve a pending transaction
    function approveTransaction(string memory _txId) external onlyAdmin returns (bool) {
        require(transactions[_txId].txId.length > 0, "Transaction does not exist");
        require(transactions[_txId].status == TransactionStatus.PENDING, "Not pending");
        
        transactions[_txId].status = TransactionStatus.COMPLETED;
        
        emit TransactionApproved(_txId);
        emit AuditLog("TRANSACTION_APPROVED", msg.sender, _txId);
        
        return true;
    }

    // Reject a transaction
    function rejectTransaction(
        string memory _txId,
        string memory _reason
    ) external onlyAdmin returns (bool) {
        require(transactions[_txId].txId.length > 0, "Transaction does not exist");
        
        transactions[_txId].status = TransactionStatus.REJECTED;
        transactions[_txId].flagReason = _reason;
        
        emit TransactionRejected(_txId);
        emit AuditLog("TRANSACTION_REJECTED", msg.sender, _txId);
        
        return true;
    }

    // Get transaction details
    function getTransaction(string memory _txId) external view returns (
        string memory txId,
        string memory fromParticipant,
        string memory toParticipant,
        uint256 amount,
        FundType fundType,
        string memory schemeName,
        string memory description,
        TransactionStatus status,
        bool isFlagged,
        string memory flagReason,
        uint256 timestamp,
        string memory evidenceHash,
        uint256 blockNumber
    ) {
        Transaction storage tx = transactions[_txId];
        return (
            tx.txId,
            tx.fromParticipant,
            tx.toParticipant,
            tx.amount,
            tx.fundType,
            tx.schemeName,
            tx.description,
            tx.status,
            tx.isFlagged,
            tx.flagReason,
            tx.timestamp,
            tx.evidenceHash,
            tx.blockNumber
        );
    }

    // Get all transactions for a participant
    function getParticipantTransactions(string memory _participantId) 
        external view returns (string[] memory) 
    {
        return participantTransactions[_participantId];
    }

    // Get all transaction IDs (for public view)
    function getAllTransactions() external view returns (string[] memory) {
        return allTransactionIds;
    }

    // Get fund allocation stats
    function getFundStats(string memory _schemeId) external view returns (
        string memory schemeId,
        uint256 totalAllocated,
        uint256 totalDisbursed,
        uint256 totalFlagged,
        uint256 transactionCount
    ) {
        FundAllocation storage fa = fundAllocations[_schemeId];
        return (_schemeId, fa.totalAllocated, fa.totalDisbursed, fa.totalFlagged, fa.transactionCount);
    }

    // Helper: Validate role hierarchy for transfers
    function isValidTransfer(Role from, Role to) internal pure returns (bool) {
        // Admin can transfer to anyone
        if (from == Role.ADMIN) return true;
        // District Office -> NGO/Contractor
        if (from == Role.DISTRICT_OFFICE && (to == Role.NGO_CONTRACTOR || to == Role.FIELD_WORKER)) return true;
        // NGO/Contractor -> Field Worker
        if (from == Role.NGO_CONTRACTOR && (to == Role.FIELD_WORKER || to == Role.BENEFICIARY)) return true;
        // Field Worker -> Beneficiary
        if (from == Role.FIELD_WORKER && to == Role.BENEFICIARY) return true;
        return false;
    }

    // Helper: Generate unique transaction ID
    function generateTxId() internal view returns (string memory) {
        return string(abi.encodePacked(
            "TX_",
            vm.toString(block.timestamp),
            "_",
            vm.toString(totalTransactions)
        ));
    }
}
