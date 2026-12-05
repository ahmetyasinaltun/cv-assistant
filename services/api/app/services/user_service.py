# Account use cases for the signed-in user: the preferred language and deleting the account with all its data.

from sqlalchemy.orm import Session

from app.core.errors import ForbiddenError
from app.core.rate_limit import LOGIN_FAILURES
from app.core.security import verify_password
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserPreferencesUpdate
from app.services.usage_service import UsageService


class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)

    def update_preferences(self, user: User, payload: UserPreferencesUpdate) -> User:
        user.preferred_language = payload.preferred_language
        return self.users.save(user)

    def delete_account(self, user: User, password: str) -> None:
        """Deletes the account and everything it owns: CVs, postings, analyses and CV documents.

        The password is checked again, and wrong guesses count towards the same limit as sign-in, so a stolen
        session cannot be used to guess it. An analysis still running stops quietly when its row disappears.
        """
        LOGIN_FAILURES.check(user.email)
        if not verify_password(password, user.password_hash):
            LOGIN_FAILURES.record(user.email)
            raise ForbiddenError("The password is not correct.", code="wrong_password")
        UsageService(self.db).detach_user(user.id)
        self.users.delete(user)
