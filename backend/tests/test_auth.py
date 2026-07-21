"""Tests for authentication endpoints."""


class TestRegister:
    """Tests for POST /api/v1/auth/register"""

    def test_register_success(self, client):
        response = client.post("/api/v1/auth/register", json={
            "email": "newuser@example.com",
            "password": "SecurePass!123",
            "full_name": "New User",
            "phone": "+1111111111",
        })
        assert response.status_code == 201
        data = response.json()
        assert data["email"] == "newuser@example.com"
        assert data["full_name"] == "New User"
        assert data["role"] == "customer"
        assert data["is_active"] is True
        assert "password_hash" not in data

    def test_register_duplicate_email(self, client, test_user):
        response = client.post("/api/v1/auth/register", json={
            "email": "testuser@example.com",
            "password": "AnotherPass!123",
            "full_name": "Duplicate User",
        })
        assert response.status_code == 400
        assert "already exists" in response.json()["detail"]

    def test_register_invalid_email(self, client):
        response = client.post("/api/v1/auth/register", json={
            "email": "not-an-email",
            "password": "SecurePass!123",
            "full_name": "Bad Email User",
        })
        assert response.status_code == 422

    def test_register_weak_password(self, client):
        """Test that weak passwords are rejected."""
        response = client.post("/api/v1/auth/register", json={
            "email": "weakpass@example.com",
            "password": "weak",
            "full_name": "Weak Password User",
        })
        assert response.status_code == 422
        # Pydantic V2 returns list of errors with 'msg' field
        detail = response.json()["detail"]
        assert isinstance(detail, list)
        assert any("at least 8 characters" in str(err.get("msg", "")) for err in detail)


class TestLogin:
    """Tests for POST /api/v1/auth/login"""

    def test_login_success(self, client, test_user):
        response = client.post("/api/v1/auth/login", data={
            "username": "testuser@example.com",
            "password": "TestPass!123",
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_login_wrong_password(self, client, test_user):
        response = client.post("/api/v1/auth/login", data={
            "username": "testuser@example.com",
            "password": "wrongpassword",
        })
        assert response.status_code == 401

    def test_login_nonexistent_user(self, client):
        response = client.post("/api/v1/auth/login", data={
            "username": "nobody@example.com",
            "password": "whatever",
        })
        assert response.status_code == 401


class TestMe:
    """Tests for GET /api/v1/auth/me"""

    def test_me_authenticated(self, client, user_token):
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {user_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "testuser@example.com"
        assert data["role"] == "customer"

    def test_me_unauthenticated(self, client):
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401

    def test_me_invalid_token(self, client):
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer invalid_token_here"},
        )
        assert response.status_code == 401
