import pytest
from fastapi.testclient import TestClient
from app.config import security
from app.config.settings import Settings
from app.main import create_app

P = {'voyageurId': 'voyageur-1', 'destination': 'Tunis', 'budgetMin': 50, 'budgetMax': 300, 'typeHebergement': 'MaisonHote'}


@pytest.fixture
def client():
    app = create_app(Settings(database_url='sqlite://', eureka_enabled=False, rabbitmq_enabled=False, security_enabled=True))
    with TestClient(app) as c:
        yield c


def test_sans_token_retourne_401(client):
    assert client.get('/api/preferences').status_code == 401
    assert client.post('/api/preferences', json=P).status_code == 401


def test_health_est_public(client):
    assert client.get('/actuator/health').status_code == 200
    assert client.get('/actuator/info').status_code == 200


def test_roles_autorises_et_refuses(client, monkeypatch):
    monkeypatch.setattr(security, 'decode_token', lambda token, settings: {
        'preferred_username': 'testuser',
        'sub': 'user-1',
        'realm_access': {'roles': [token]},
    })

    # HOTE peut lire mais ne peut pas creer de preference
    assert client.get('/api/preferences', headers={'Authorization': 'Bearer HOTE'}).status_code == 200
    assert client.post('/api/preferences', json=P, headers={'Authorization': 'Bearer HOTE'}).status_code == 403

    # VOYAGEUR peut creer et lire
    assert client.post('/api/preferences', json=P, headers={'Authorization': 'Bearer VOYAGEUR'}).status_code == 201
