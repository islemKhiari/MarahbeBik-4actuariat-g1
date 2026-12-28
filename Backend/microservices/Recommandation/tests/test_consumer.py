import pytest
from fastapi.testclient import TestClient
from app.config.settings import Settings
from app.consumer.hebergement_consumer import traiter_evenement
from app.main import create_app

P = {'voyageurId': 'voyageur-1', 'destination': 'Tunis', 'budgetMin': 50, 'budgetMax': 300, 'typeHebergement': 'MaisonHote'}


@pytest.fixture
def app():
    instance = create_app(Settings(database_url='sqlite://', eureka_enabled=False, rabbitmq_enabled=False, security_enabled=False))
    with TestClient(instance) as client:
        yield instance, client


def test_maison_supprimee_retire_recommandations(app):
    instance, client = app
    pid = client.post('/api/preferences', json=P).json()['idPreference']
    r1 = client.post('/api/recommandations', json={'idPreference': pid, 'voyageurId': 'voyageur-1', 'hebergementId': 10, 'scoreGlobal': 0.8}).json()['idRecommendation']
    r2 = client.post('/api/recommandations', json={'idPreference': pid, 'voyageurId': 'voyageur-1', 'hebergementId': 10, 'scoreGlobal': 0.9}).json()['idRecommendation']
    r3 = client.post('/api/recommandations', json={'idPreference': pid, 'voyageurId': 'voyageur-1', 'hebergementId': 20, 'scoreGlobal': 0.7}).json()['idRecommendation']

    supprimes = traiter_evenement(
        {'eventId': 'evt-1', 'eventType': 'MAISON_SUPPRIMEE', 'maisonId': 10, 'chambreId': None},
        instance.state.session_factory,
    )
    assert supprimes == 2
    assert client.get(f'/api/recommandations/{r1}').status_code == 404
    assert client.get(f'/api/recommandations/{r2}').status_code == 404
    assert client.get(f'/api/recommandations/{r3}').status_code == 200
    assert client.get(f'/api/preferences/{pid}').status_code == 200


def test_chambre_supprimee_ignoree(app):
    instance, client = app
    pid = client.post('/api/preferences', json=P).json()['idPreference']
    r1 = client.post('/api/recommandations', json={'idPreference': pid, 'voyageurId': 'voyageur-1', 'hebergementId': 10, 'scoreGlobal': 0.8}).json()['idRecommendation']

    supprimes = traiter_evenement(
        {'eventId': 'evt-2', 'eventType': 'CHAMBRE_SUPPRIMEE', 'maisonId': 10, 'chambreId': 5},
        instance.state.session_factory,
    )
    assert supprimes == 0
    assert client.get(f'/api/recommandations/{r1}').status_code == 200


def test_evenement_invalide_leve_erreur(app):
    instance, _ = app
    with pytest.raises(ValueError):
        traiter_evenement({'eventId': 'evt-3', 'eventType': 'INCONNU', 'maisonId': 10}, instance.state.session_factory)
    with pytest.raises(ValueError):
        traiter_evenement({'eventId': 'evt-4', 'eventType': 'MAISON_SUPPRIMEE', 'maisonId': 0}, instance.state.session_factory)
