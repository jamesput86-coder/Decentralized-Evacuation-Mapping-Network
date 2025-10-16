# 🚨 Decentralized Evacuation Mapping Network

Welcome to a revolutionary Web3 solution for real-time, collaborative evacuation route management during emergencies! This project addresses the critical real-world problem of unreliable or outdated evacuation information in disasters like wildfires, floods, or urban crises. Centralized systems can fail due to infrastructure damage or single points of failure, but this decentralized platform on the Stacks blockchain allows authorities, first responders, and community members to collaboratively update and verify routes in a tamper-proof manner.

Built with Clarity smart contracts, it ensures transparency, immutability, and trustless collaboration, empowering safer evacuations worldwide.

## ✨ Features

🗺️ Create and manage dynamic maps for specific events or regions  
🔄 Propose and vote on real-time route updates collaboratively  
✅ Verify route integrity and consensus before activation  
👥 Role-based access for contributors (e.g., authorities vs. citizens)  
📡 Integrate external data feeds for automated alerts (via oracles)  
🏆 Reward system to incentivize accurate contributions  
🔒 Immutable history of all updates for post-event audits  
🚀 Scalable for global events with low-cost Stacks transactions  

## 🛠 How It Works

**For Map Creators (e.g., Emergency Agencies)**  
- Deploy a new map for an event using the MapRegistry contract.  
- Define initial routes via the RouteStorage contract.  
- Assign roles to contributors through the AccessControl contract.  

**For Contributors (e.g., First Responders or Locals)**  
- Propose updates (e.g., roadblocks or safer paths) using the UpdateProposal contract.  
- Other participants vote on proposals via the VotingMechanism contract.  
- Once consensus is reached, updates are committed immutably.  

**For Users (e.g., Evacuees)**  
- Query active routes with the RouteQuery contract for real-time guidance.  
- Verify route history and contributor credibility using the Verification contract.  

**Incentives and Security**  
- Earn tokens for validated contributions via the RewardSystem contract.  
- Oracles in the DataOracle contract feed real-world data (e.g., weather APIs) to trigger automated proposals.  
- All actions are audited through the AuditLog contract for accountability.  

This setup involves 8 interconnected Clarity smart contracts, ensuring robust functionality while keeping complexity manageable.

## 📜 Smart Contracts Overview

1. **MapRegistry.clar**  
   - Handles creation and registration of new evacuation maps.  
   - Stores metadata like event name, region, and initial timestamp.  

2. **AccessControl.clar**  
   - Manages user roles (admin, contributor, verifier) with permissions.  
   - Uses principal-based authentication for secure access.  

3. **RouteStorage.clar**  
   - Stores evacuation routes as data maps (e.g., coordinates, paths).  
   - Supports CRUD operations with versioning.  

4. **UpdateProposal.clar**  
   - Allows proposing changes to routes (e.g., add roadblock).  
   - Tracks proposal status and linked data.  

5. **VotingMechanism.clar**  
   - Enables multi-party voting on proposals with thresholds.  
   - Prevents sybil attacks via stake or role requirements.  

6. **Verification.clar**  
   - Provides functions to check route validity and ownership.  
   - Computes hashes for integrity verification.  

7. **DataOracle.clar**  
   - Integrates off-chain data (e.g., via STX oracles) for automated updates.  
   - Triggers events based on external inputs like sensor data.  

8. **RewardSystem.clar**  
   - Distributes STX or custom tokens for approved contributions.  
   - Includes slashing for malicious proposals.  

9. **AuditLog.clar**  
   - Logs all actions immutably for transparency and forensics.  
   - Queryable for historical reviews.  

## 🚀 Getting Started

1. Install the Clarinet toolkit for Clarity development.  
2. Clone this repo and deploy contracts to Stacks testnet.  
3. Interact via Hiro Wallet or CLI: e.g., call `register-map` in MapRegistry.  

Join the decentralized safety revolution—contribute routes, save lives! For full code and deployment guides, check the `/contracts` folder.