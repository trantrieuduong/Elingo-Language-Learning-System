from types import SimpleNamespace

import pytest
import torch

from app.classifier import ViSoBertClassifier
from app.config import Settings


class FakeTokenizer:
    def __init__(self, is_fast: bool = True, num_chunks: int = 1) -> None:
        self.is_fast = is_fast
        self.num_chunks = num_chunks
        self.calls: list[dict] = []

    def __call__(self, text: str, **kwargs):
        self.calls.append({"text": text, **kwargs})
        return {
            "input_ids": torch.ones((self.num_chunks, 4), dtype=torch.long),
            "attention_mask": torch.ones((self.num_chunks, 4), dtype=torch.long),
        }


class FakeModel:
    def __init__(self, num_labels: int = 3, logits_per_chunk: list[list[float]] | None = None) -> None:
        self.config = SimpleNamespace(num_labels=num_labels)
        self.logits_per_chunk = logits_per_chunk or [[5.0, 0.0, 0.0]]
        self.eval_called = False
        self.forward_batch_sizes: list[int] = []
        self._cursor = 0

    def eval(self) -> None:
        self.eval_called = True

    def __call__(self, input_ids: torch.Tensor, attention_mask: torch.Tensor):
        batch = input_ids.shape[0]
        self.forward_batch_sizes.append(batch)
        slice_logits = self.logits_per_chunk[self._cursor : self._cursor + batch]
        self._cursor += batch
        return SimpleNamespace(logits=torch.tensor(slice_logits, dtype=torch.float32))


def test_classifier_ready_and_load_success(monkeypatch):
    fake_tok = FakeTokenizer(is_fast=True, num_chunks=1)
    fake_model = FakeModel(num_labels=3, logits_per_chunk=[[4.0, 0.0, 0.0]])

    monkeypatch.setattr("app.classifier.AutoTokenizer.from_pretrained", lambda *a, **kw: fake_tok)
    monkeypatch.setattr("app.classifier.AutoModelForSequenceClassification.from_pretrained", lambda *a, **kw: fake_model)
    monkeypatch.setattr("app.classifier.torch.set_num_interop_threads", lambda n: (_ for _ in ()).throw(RuntimeError("already set")))

    clf = ViSoBertClassifier(Settings(quantize=False))
    assert clf.ready is False

    clf.load()

    assert clf.ready is True
    assert fake_model.eval_called is True
    assert len(fake_tok.calls) == 1  # warm-up call


def test_classifier_load_with_quantize(monkeypatch):
    fake_tok = FakeTokenizer(is_fast=True, num_chunks=1)
    fake_model = FakeModel(num_labels=3, logits_per_chunk=[[4.0, 0.0, 0.0]])
    quantize_called = []

    def fake_quantize(model, modules, dtype):
        quantize_called.append((modules, dtype))
        return model

    monkeypatch.setattr("app.classifier.AutoTokenizer.from_pretrained", lambda *a, **kw: fake_tok)
    monkeypatch.setattr("app.classifier.AutoModelForSequenceClassification.from_pretrained", lambda *a, **kw: fake_model)
    monkeypatch.setattr("app.classifier.torch.quantization.quantize_dynamic", fake_quantize)

    clf = ViSoBertClassifier(Settings(quantize=True))
    clf.load()

    assert clf.ready is True
    assert quantize_called == [({torch.nn.Linear}, torch.qint8)]


def test_classifier_load_invalid_num_labels_raises(monkeypatch):
    fake_tok = FakeTokenizer()
    fake_model = FakeModel(num_labels=2)

    monkeypatch.setattr("app.classifier.AutoTokenizer.from_pretrained", lambda *a, **kw: fake_tok)
    monkeypatch.setattr("app.classifier.AutoModelForSequenceClassification.from_pretrained", lambda *a, **kw: fake_model)

    clf = ViSoBertClassifier(Settings())
    with pytest.raises(RuntimeError, match="mong đợi 3"):
        clf.load()


def test_classify_picks_worst_chunk_across_batches():
    # 4 chunks từ tokenizer nhưng max_chunks=3, batch_size=2 => 2 batch (2 + 1)
    fake_tok = FakeTokenizer(is_fast=True, num_chunks=4)
    fake_model = FakeModel(
        num_labels=3,
        logits_per_chunk=[
            [5.0, 0.0, 0.0],   # CLEAN
            [0.0, 1.0, 6.0],   # HATE (tệ nhất)
            [0.0, 4.0, 0.0],   # OFFENSIVE
        ],
    )

    clf = ViSoBertClassifier(Settings(max_chunks=3, batch_size=2))
    clf._tokenizer = fake_tok
    clf._model = fake_model

    res = clf.classify("văn bản dài nhiều đoạn")

    assert res.label == "HATE"
    assert res.chunks == 3
    assert res.score == res.scores["HATE"]
    assert fake_model.forward_batch_sizes == [2, 1]
    assert fake_tok.calls[0]["return_overflowing_tokens"] is True


def test_classify_slow_tokenizer_fallback():
    fake_tok = FakeTokenizer(is_fast=False, num_chunks=1)
    fake_model = FakeModel(num_labels=3, logits_per_chunk=[[0.0, 5.0, 0.0]])

    clf = ViSoBertClassifier(Settings())
    clf._tokenizer = fake_tok
    clf._model = fake_model

    res = clf.classify("nội dung")

    assert res.label == "OFFENSIVE"
    assert res.chunks == 1
    assert "return_overflowing_tokens" not in fake_tok.calls[0]
