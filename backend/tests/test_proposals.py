import pytest

@pytest.mark.asyncio
async def test_proposal_lifecycle_and_transactional_approval(client):
    # 1. Register Teacher
    teach_res = await client.post("/api/auth/register", json={
        "email": "prof.watson@uniproject.edu",
        "password": "Password123!",
        "full_name": "Prof. John Watson",
        "role": "TEACHER",
        "faculty_id_number": "FAC-TEST-001"
    })
    assert teach_res.status_code == 200
    teach_data = teach_res.json()
    teach_token = teach_data["access_token"]
    teacher_id = teach_data["user_id"]

    # 2. Register Student
    stud_res = await client.post("/api/auth/register", json={
        "email": "stud.sherlock@uniproject.edu",
        "password": "Password123!",
        "full_name": "Sherlock Holmes",
        "role": "STUDENT",
        "student_id_number": "STU-TEST-002"
    })
    assert stud_res.status_code == 200
    stud_token = stud_res.json()["access_token"]

    # 3. Student creates proposal
    prop_payload = {
        "title": "Quantum Cryptography for IoT Networks",
        "abstract": "Investigating post-quantum lattice-based encryption algorithms on microcontroller hardware.",
        "problem_statement": "Emerging quantum computing architectures threaten conventional RSA-2048 encryption protocols.",
        "proposed_solution": "Lightweight implementation of CRYSTALS-Kyber key encapsulation on STM32 microcontrollers.",
        "objectives": ["Measure clock cycle overhead", "Evaluate memory footprint", "Build reference library"],
        "technologies": ["C", "ARM Assembly", "Python"],
        "expected_outcome": "Working prototype encrypting packets in under 12ms with 99.9% reliability.",
        "preferred_teacher_id": teacher_id
    }
    create_res = await client.post(
        "/api/proposals",
        json=prop_payload,
        headers={"Authorization": f"Bearer {stud_token}"}
    )
    assert create_res.status_code == 200, create_res.text
    prop_data = create_res.json()
    assert prop_data["status"] == "DRAFT"
    proposal_id = prop_data["id"]

    # 4. Student submits proposal
    sub_res = await client.post(
        f"/api/proposals/{proposal_id}/submit",
        headers={"Authorization": f"Bearer {stud_token}"}
    )
    assert sub_res.status_code == 200
    assert sub_res.json()["status"] == "SUBMITTED"

    # 5. Teacher reviews and approves proposal (TRANSACTIONAL APPROVAL)
    rev_payload = {
        "decision": "APPROVED",
        "comments": "Exceptional proposal. Meets high standards of computational rigor. Approved."
    }
    rev_res = await client.post(
        f"/api/proposals/{proposal_id}/review",
        json=rev_payload,
        headers={"Authorization": f"Bearer {teach_token}"}
    )
    assert rev_res.status_code == 200
    assert rev_res.json()["status"] == "APPROVED"

    # 6. Verify that the Project was automatically created and accessible
    projects_res = await client.get("/api/projects", headers={"Authorization": f"Bearer {stud_token}"})
    assert projects_res.status_code == 200
    projects = projects_res.json()
    assert len(projects) == 1
    proj = projects[0]
    assert proj["title"] == "Quantum Cryptography for IoT Networks"
    assert proj["health_score"] == 100.0

    # 7. Verify Team and Roles
    members = proj["members"]
    roles_map = {m["user"]["email"]: m["role"] for m in members}
    assert roles_map["stud.sherlock@uniproject.edu"] == "LEADER"
    assert roles_map["prof.watson@uniproject.edu"] == "SUPERVISOR"
