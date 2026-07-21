"""Tests for service endpoints."""

from app.models.service import Service
import uuid


def _seed_service(db_session) -> Service:
    """Helper to create a test service."""
    service = Service(
        id=str(uuid.uuid4()),
        name="Meet & Greet",
        description="Premium airport meet and greet service",
        price=5499.00,
        currency="INR",
        image_url="/MeetandGreet.png",
        icon="handshake",
        color_theme="yellow",
        is_active=True,
    )
    db_session.add(service)
    db_session.commit()
    db_session.refresh(service)
    return service


class TestListServices:
    """Tests for GET /api/v1/services"""

    def test_list_services_empty(self, client):
        response = client.get("/api/v1/services/")
        assert response.status_code == 200
        assert response.json() == []

    def test_list_services_with_data(self, client, db_session):
        _seed_service(db_session)
        response = client.get("/api/v1/services/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["name"] == "Meet & Greet"
        assert data[0]["dynamic_price"] == 5499.0

    def test_list_services_no_auth_required(self, client, db_session):
        """Services should be publicly accessible."""
        _seed_service(db_session)
        response = client.get("/api/v1/services/")
        assert response.status_code == 200


class TestCreateService:
    """Tests for POST /api/v1/services"""

    def test_create_service_as_admin(self, client, admin_token):
        response = client.post(
            "/api/v1/services/",
            json={
                "name": "Lounge Access",
                "description": "Premium lounge access service",
                "price": 3999.00,
                "currency": "INR",
                "is_active": True,
            },
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Lounge Access"
        assert data["price"] == 3999.0

    def test_create_service_as_customer_forbidden(self, client, user_token):
        response = client.post(
            "/api/v1/services/",
            json={
                "name": "Unauthorized Service",
                "description": "Should fail",
                "price": 999.00,
            },
            headers={"Authorization": f"Bearer {user_token}"},
        )
        assert response.status_code == 403

    def test_create_service_unauthenticated(self, client):
        response = client.post(
            "/api/v1/services/",
            json={
                "name": "No Auth Service",
                "description": "Should fail",
                "price": 999.00,
            },
        )
        assert response.status_code == 401


class TestGetService:
    """Tests for GET /api/v1/services/{id}"""

    def test_get_service_found(self, client, db_session):
        service = _seed_service(db_session)
        response = client.get(f"/api/v1/services/{service.id}")
        assert response.status_code == 200
        assert response.json()["name"] == "Meet & Greet"

    def test_get_service_not_found(self, client):
        fake_id = str(uuid.uuid4())
        response = client.get(f"/api/v1/services/{fake_id}")
        assert response.status_code == 404
