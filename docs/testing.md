# UniProject AI — Testing Strategy & Quality Assurance

## 1. Test Architecture
UniProject AI employs a multi-tier testing pipeline:
1. **Unit & Domain Tests**: FastAPI endpoints, Pydantic schemas, and mathematical health score formulas.
2. **Integration & Transactional Tests**:
   - Proposal approval transaction (verifying rollback if project creation fails).
   - Team invitation acceptance and role elevation.
   - Weekly report submission and teacher review transitions.
3. **Multi-User Security & Isolation Tests**:
   - Verifying Teacher A cannot view Teacher B's assigned proposals or private project data.
   - Verifying Student A cannot access Project B's documents, tasks, or chat.
   - Enforcing that unauthenticated requests to protected endpoints return `401 Unauthorized`.
4. **End-to-End Workflow Verification**:
   - Registration -> Login -> Proposal creation -> Submission -> Supervisor Approval -> Auto Project Provisioning -> Task Creation -> Weekly Report Review -> Real-time Notification.

---

## 2. Running Automated Tests
```bash
# Backend pytest execution:
cd backend
python -m pytest tests/ -v

# Verification of cross-user isolation:
python -m pytest tests/test_security_isolation.py -v
```
