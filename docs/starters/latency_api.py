"""A local nearest-centroid classifier with in-process metrics. Run with --test."""
import sys
from statistics import fmean
from time import perf_counter
from threading import Lock

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()
TRAIN = {"normal": [80, 90, 100], "slow": [390, 400, 410]}
centers = {label: fmean(values) for label, values in TRAIN.items()}
lock = Lock()
metrics = {"predictions": 0, "slow": 0, "inference_ms": 0.0}


class Latency(BaseModel):
    ms: int = Field(ge=0, le=60_000, strict=True)


def ensure_ready():
    if set(centers) != set(TRAIN):
        raise HTTPException(503, "Model unavailable")


@app.get("/ready")
def ready():
    ensure_ready()
    return {"version": "v1", "ready": True}


@app.post("/predict")
def predict(sample: Latency):
    start = perf_counter()
    ensure_ready()
    label = min(centers, key=lambda name: abs(centers[name] - sample.ms))
    elapsed = (perf_counter() - start)*1000
    with lock:
        metrics["predictions"] += 1
        metrics["slow"] += int(label == "slow")
        metrics["inference_ms"] += elapsed
    return {"label": label, "version": "v1"}


@app.get("/metrics")
def snapshot():
    with lock:
        return dict(metrics)


def test():
    from fastapi.testclient import TestClient
    with TestClient(app) as client:
        assert client.get("/ready").status_code == 200
        for ms, expected in [(90, "normal"), (245, "normal"), (246, "slow"), (450, "slow")]:
            result = client.post("/predict", json={"ms": ms})
            assert result.json()["label"] == expected
        assert client.post("/predict", json={"ms": -1}).status_code == 422
        stats = client.get("/metrics").json()
        assert stats["predictions"] == 4 and stats["slow"] == 2
        backup = centers.copy()
        try:
            centers.clear()
            assert client.get("/ready").status_code == 503
            assert client.post("/predict", json={"ms": 90}).status_code == 503
        finally:
            centers.update(backup)
        assert client.get("/ready").status_code == 200
    print("Serving checks passed")


if __name__ == "__main__" and "--test" in sys.argv:
    test()
