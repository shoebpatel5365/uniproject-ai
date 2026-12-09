import pytest

@pytest.mark.asyncio
async def test_cross_user_and_tenant_isolation(client):
    # 1. Register Teacher A and Teacher B
    t_a = (await client.post("/api/auth/register", json={
        "email": "teacher.a@uniproject.edu", "password": "Password123!", "full_name": "Teacher Alpha", "role": "TEACHER"
    })).json()
    t_b = (await client.post("/api/auth/register", json={
        "email": "teacher.b@uniproject.edu", "password": "Password123!", "full_name": "Teacher Beta", "role": "TEACHER"
    })).json()

    # 2. Register Student A and Student B
    s_a = (await client.post("/api/auth/register", json={
        "email": "student.a@uniproject.edu", "password": "Password123!", "full_name": "Student Alpha", "role": "STUDENT"
    })).json()
    s_b = (await client.post("/api/auth/register", json={
        "email": "student.b@uniproject.edu", "password": "Password123!", "full_name": "Student Beta", "role": "STUDENT"
    })).json()

    # 3. Student A creates and submits proposal assigned to Teacher A
    prop_res = await client.post(
        "/api/proposals",
        json={
            "title": "Alpha Research Project",
            "abstract": "Abstract content of Alpha project for deep evaluation.",
            "problem_statement": "Problem statement for project Alpha.",
            "proposed_solution": "Proposed solution for project Alpha.",
            "expected_outcome": "Expected outcome for project Alpha.",
            "preferred_teacher_id": t_a["user_id"]
        },
        headers={"Authorization": f"Bearer {s_a['access_token']}"}
    )
    prop_id = prop_res.json()["id"]

    await client.post(
        f"/api/proposals/{prop_id}/submit",
        headers={"Authorization": f"Bearer {s_a['access_token']}"}
    )

    # 4. Teacher B attempts to review Teacher A's proposal -> MUST BE 403 FORBIDDEN
    unauthorized_review = await client.post(
        f"/api/proposals/{prop_id}/review",
        json={"decision": "APPROVED", "comments": "I am teacher B trying to approve Teacher A's work"},
        headers={"Authorization": f"Bearer {t_b['access_token']}"}
    )
    assert unauthorized_review.status_code == 403
    assert unauthorized_review.json()["error"] == "FORBIDDEN"

    # 5. Teacher A legitimately approves proposal -> Project A created
    legit_review = await client.post(
        f"/api/proposals/{prop_id}/review",
        json={"decision": "APPROVED", "comments": "Approved by legitimate supervisor Teacher A."},
        headers={"Authorization": f"Bearer {t_a['access_token']}"}
    )
    assert legit_review.status_code == 200

    # Get Project A ID
    projects_res = await client.get("/api/projects", headers={"Authorization": f"Bearer {s_a['access_token']}"})
    proj_a_id = projects_res.json()[0]["id"]

    # 6. Student B attempts to access Project A's tasks -> MUST BE 403 FORBIDDEN
    unauthorized_project_access = await client.get(
        f"/api/projects/{proj_a_id}/tasks",
        headers={"Authorization": f"Bearer {s_b['access_token']}"}
    )
    assert unauthorized_project_access.status_code == 403
    assert unauthorized_project_access.json()["error"] == "FORBIDDEN"

    # 7. Unauthenticated request to /api/projects -> MUST BE 401 UNAUTHORIZED
    unauth_req = await client.get(f"/api/projects/{proj_a_id}/tasks")
    assert unauth_req.status_code == 401
    assert unauth_req.json()["error"] == "UNAUTHORIZED"
