import pytest

from app.services.pipeline import run_pipeline

ASSIGNED = "dfg + d(f + ff + fff)*g + gd"


@pytest.fixture(scope="session")
def assigned():
    return run_pipeline(ASSIGNED)
