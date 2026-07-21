"""
Test configuration and fixtures.

Uses an in-memory SQLite database for isolated, fast testing.
"""

import pytest
import uuid
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models.user import User, UserRole
from app.models.airport import Airport
from app.utils.security import get_password_hash

# Disable rate limiting during tests. Each router owns its own in-memory Limiter
# whose state persists across the test session, so without this later tests get
# throttled (429) in setup. Not an app bug — purely test-isolation.
from app.main import limiter as _main_limiter
from app.routers import auth as _auth, bookings as _bookings, contact as _contact
for _lim in (_main_limiter, _auth.limiter, _bookings.limiter, _contact.limiter):
    _lim.enabled = False

# In-memory SQLite for tests
SQLALCHEMY_TEST_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_database():
    """Create all tables before each test, drop after."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db_session():
    """Provide a transactional database session for tests."""
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session):
    """FastAPI test client with overridden DB dependency."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def test_user(db_session) -> User:
    """Create a test customer user."""
    # Password: TestPass!123 (has uppercase, lowercase, digit, special char)
    user = User(
        email="testuser@example.com",
        password_hash=get_password_hash("TestPass!123"),
        full_name="Test User",
        phone="+1234567890",
        role=UserRole.CUSTOMER,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def admin_user(db_session) -> User:
    """Create a test admin user."""
    # Password: AdminPass!123
    user = User(
        email="admin@airport.com",
        password_hash=get_password_hash("AdminPass!123"),
        full_name="Admin User",
        phone="+0987654321",
        role=UserRole.ADMIN,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def test_airports(db_session):
    """Seed test airports required by booking tests."""
    airports = [
        Airport(
            id=str(uuid.uuid4()),
            code="DXB",
            name="Dubai International Airport",
            city="Dubai",
            country="United Arab Emirates",
            state_code=None,
            latitude=25.2532,
            longitude=55.3657,
            is_active=True,
        ),
        Airport(
            id=str(uuid.uuid4()),
            code="BOM",
            name="Chhatrapati Shivaji Maharaj International Airport",
            city="Mumbai",
            country="India",
            state_code="27",  # Maharashtra
            latitude=19.0896,
            longitude=72.8656,
            is_active=True,
        ),
        Airport(
            id=str(uuid.uuid4()),
            code="LHR",
            name="London Heathrow Airport",
            city="London",
            country="United Kingdom",
            state_code=None,
            latitude=51.4700,
            longitude=-0.4543,
            is_active=True,
        ),
    ]
    for ap in airports:
        db_session.add(ap)
    db_session.commit()
    return airports


def get_auth_token(client: TestClient, email: str, password: str) -> str:
    """Helper to login and return a Bearer token."""
    response = client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.fixture
def user_token(client, test_user) -> str:
    """Get auth token for the test customer user."""
    return get_auth_token(client, "testuser@example.com", "TestPass!123")


@pytest.fixture
def admin_token(client, admin_user) -> str:
    """Get auth token for the test admin user."""
    return get_auth_token(client, "admin@airport.com", "AdminPass!123")
