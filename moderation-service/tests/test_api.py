from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.routes import get_classifier
from app.schemas import TextResponse


class FakeClassifier:
    ready = True

    def classify(self, text: str) -> TextResponse:
        return TextResponse(label="CLEAN", score=0.99,
                            scores={"CLEAN": 0.99, "OFFENSIVE": 0.005, "HATE": 0.005}, chunks=1)


class UnreadyClassifier:
    ready = False


def make_client(classifier=None) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_classifier] = lambda: (classifier or FakeClassifier())
    return TestClient(app)  # không dùng `with` => không chạy lifespan (không nạp model thật)


def test_health():
    assert make_client().get("/health").status_code == 200


def test_health_not_ready():
    res = make_client(UnreadyClassifier()).get("/health")
    assert res.status_code == 503


def test_moderate_text():
    res = make_client().post("/v1/moderate/text", json={"text": "xin chào"})
    assert res.status_code == 200
    assert res.json()["label"] == "CLEAN"


def test_rejects_empty_text():
    assert make_client().post("/v1/moderate/text", json={"text": ""}).status_code == 422


def test_rejects_too_long_text():
    assert make_client().post("/v1/moderate/text", json={"text": "a" * 20_001}).status_code == 422


def test_moderate_text_internal_token(monkeypatch):
    monkeypatch.setattr("app.routes.get_settings", lambda: Settings(internal_token="secret-token"))
    client = make_client()

    assert client.post("/v1/moderate/text", json={"text": "xin chào"}).status_code == 401
    assert client.post(
        "/v1/moderate/text",
        json={"text": "xin chào"},
        headers={"X-Internal-Token": "wrong"},
    ).status_code == 401

    ok_res = client.post(
        "/v1/moderate/text",
        json={"text": "xin chào"},
        headers={"X-Internal-Token": "secret-token"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["label"] == "CLEAN"


def test_lifespan_loads_classifier(monkeypatch):
    loaded = []

    def fake_load(self):
        self._model = object()
        loaded.append(True)

    monkeypatch.setattr("app.main.ViSoBertClassifier.load", fake_load)
    app = create_app()
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.json() == {"status": "ok"}

    assert loaded == [True]