# Integration tests for deleting an account: everything it owns goes, the password is checked again, other
# accounts are untouched, and the daily abuse limits cannot be reset by deleting and registering again.

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.analysis import Analysis
from app.models.cv_document import CvDocument
from app.models.job_description import JobDescription
from app.models.resume import Resume
from app.models.usage_event import UsageEvent
from app.models.user import User
from tests.conftest import SAMPLE_JOB, SAMPLE_RESUME, register_user

PASSWORD = "correct-horse-battery"


def _fill_account(client, headers) -> None:
    """One of everything an account can own: a CV, a posting, a finished analysis and a CV document."""
    resume = client.post(
        "/resumes", json={"title": "CV", "text": SAMPLE_RESUME}, headers=headers
    ).json()
    job = client.post(
        "/job-descriptions", json={"title": "Backend", "text": SAMPLE_JOB}, headers=headers
    ).json()
    analysis = client.post(
        "/analyses",
        json={"resume_id": resume["id"], "job_description_id": job["id"]},
        headers=headers,
    )
    assert analysis.status_code == 202, analysis.text
    document = client.post(f"/resumes/{resume['id']}/cv-documents", json={}, headers=headers)
    assert document.status_code == 201, document.text


def _count(engine, model, **filters) -> int:
    with Session(engine) as session:
        stmt = select(func.count()).select_from(model)
        for column, value in filters.items():
            stmt = stmt.where(getattr(model, column) == value)
        return session.scalar(stmt)


def test_deleting_the_account_removes_everything_it_owns(client, engine):
    headers = register_user(client, "leaving@example.com")
    _fill_account(client, headers)

    response = client.request("DELETE", "/me", json={"password": PASSWORD}, headers=headers)

    assert response.status_code == 204, response.text
    assert client.get("/me", headers=headers).status_code == 401
    login = client.post("/auth/login", json={"email": "leaving@example.com", "password": PASSWORD})
    assert login.status_code == 401
    for model in (Resume, JobDescription, Analysis, CvDocument):
        assert _count(engine, model) == 0, model.__name__
    assert _count(engine, User, email="leaving@example.com") == 0


def test_the_abuse_counters_outlive_the_account(client, engine):
    headers = register_user(client, "leaving@example.com")
    _fill_account(client, headers)
    events_before = _count(engine, UsageEvent)
    assert events_before > 0

    client.request("DELETE", "/me", json={"password": PASSWORD}, headers=headers)

    # Kept, without the link to the deleted account, so registering again does not reset the daily limits.
    assert _count(engine, UsageEvent) == events_before
    with Session(engine) as session:
        assert session.scalars(select(UsageEvent.user_id)).all() == [None] * events_before


def test_a_wrong_password_keeps_the_account(client, engine):
    headers = register_user(client, "staying@example.com")
    _fill_account(client, headers)

    response = client.request(
        "DELETE", "/me", json={"password": "not-my-password"}, headers=headers
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "wrong_password"
    assert client.get("/me", headers=headers).status_code == 200
    assert _count(engine, Resume) == 1


def test_password_guesses_share_the_sign_in_limit(client):
    headers = register_user(client, "guessed@example.com")
    for _ in range(10):
        client.request("DELETE", "/me", json={"password": "guess"}, headers=headers)

    response = client.request("DELETE", "/me", json={"password": PASSWORD}, headers=headers)

    assert response.status_code == 429
    assert client.get("/me", headers=headers).status_code == 200


def test_another_accounts_data_is_untouched(client, engine):
    leaving = register_user(client, "leaving@example.com")
    staying = register_user(client, "staying@example.com")
    _fill_account(client, leaving)
    _fill_account(client, staying)

    client.request("DELETE", "/me", json={"password": PASSWORD}, headers=leaving)

    assert client.get("/me", headers=staying).status_code == 200
    assert len(client.get("/resumes", headers=staying).json()) == 1
    assert len(client.get("/analyses", headers=staying).json()) == 1
    assert len(client.get("/cv-documents", headers=staying).json()) == 1
