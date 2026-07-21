"""Tests for contact endpoints."""


class TestCreateContact:
    """Tests for POST /api/v1/contact"""

    def test_create_contact_success(self, client):
        response = client.post("/api/v1/contact/", json={
            "name": "John Doe",
            "email": "john@example.com",
            "service_interest": "Meet & Greet",
            "message": "I would like to know more about your services.",
        })
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "John Doe"
        assert data["email"] == "john@example.com"
        assert data["service_interest"] == "Meet & Greet"
        assert data["is_read"] is False

    def test_create_contact_minimal(self, client):
        """Only name, email, and message are required."""
        response = client.post("/api/v1/contact/", json={
            "name": "Jane Doe",
            "email": "jane@example.com",
            "message": "Just a quick question.",
        })
        assert response.status_code == 201
        data = response.json()
        assert data["service_interest"] is None

    def test_create_contact_invalid_email(self, client):
        response = client.post("/api/v1/contact/", json={
            "name": "Bad Email",
            "email": "not-valid",
            "message": "This should fail.",
        })
        assert response.status_code == 422

    def test_create_contact_missing_fields(self, client):
        response = client.post("/api/v1/contact/", json={
            "name": "No Message",
            "email": "test@example.com",
        })
        assert response.status_code == 422

    def test_create_contact_no_auth_required(self, client):
        """Contact form should work without authentication."""
        response = client.post("/api/v1/contact/", json={
            "name": "Anonymous",
            "email": "anon@example.com",
            "message": "Public inquiry, no login needed.",
        })
        assert response.status_code == 201
