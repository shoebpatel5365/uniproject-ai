import pytest

@pytest.mark.asyncio
async def test_register_and_login_flow(client):
    # 1. Register student
    reg_payload = {
        "email": "test.student@uniproject.edu",
        "password": "Password123!",
        "full_name": "Test Student",
        "role": "STUDENT",
        "student_id_number": "STU-TEST-001"
    }
    res = await client.post("/api/auth/register", json=reg_payload)
    assert res.status_code == 200, res.text
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "STUDENT"
    assert data["email"] == "test.student@uniproject.edu"

    # 2. Login with correct password
    login_res = await client.post("/api/auth/login", json={
        "email": "test.student@uniproject.edu",
        "password": "Password123!"
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # 3. Test /api/auth/me
    me_res = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["full_name"] == "Test Student"

    # 4. Login with invalid password
    bad_login = await client.post("/api/auth/login", json={
        "email": "test.student@uniproject.edu",
        "password": "WrongPassword!"
    })
    assert bad_login.status_code == 401
    assert bad_login.json()["error"] == "UNAUTHORIZED"
