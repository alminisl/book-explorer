from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Book, Note

User = get_user_model()


class SeedDataTests(APITestCase):
    """The data migration should have populated the catalogue."""

    def test_books_were_seeded(self):
        self.assertGreaterEqual(Book.objects.count(), 8)


class BookListTests(APITestCase):
    def setUp(self):
        # Start from a known catalogue (the seed migration also populates the test DB).
        Book.objects.all().delete()
        Book.objects.create(title="Dune", author="Frank Herbert", publication_year=1965, isbn="A1")
        Book.objects.create(title="1984", author="George Orwell", publication_year=1949, isbn="A2")
        Book.objects.create(
            title="Animal Farm", author="George Orwell", publication_year=1945, isbn="A3"
        )

    def test_search_matches_title_and_author(self):
        res = self.client.get("/api/books/", {"search": "orwell"})
        titles = {b["title"] for b in res.data["results"]}
        self.assertEqual(titles, {"1984", "Animal Farm"})

    def test_filter_by_author(self):
        res = self.client.get("/api/books/", {"author": "herbert"})
        self.assertEqual(res.data["count"], 1)
        self.assertEqual(res.data["results"][0]["title"], "Dune")

    def test_ordering_by_publication_year(self):
        res = self.client.get("/api/books/", {"ordering": "publication_year"})
        years = [b["publication_year"] for b in res.data["results"]]
        self.assertEqual(years, sorted(years))

    def test_year_range_filter(self):
        res = self.client.get("/api/books/", {"year_min": 1950})
        titles = {b["title"] for b in res.data["results"]}
        self.assertEqual(titles, {"Dune"})


class AuthTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="demo", password="pw12345pw")

    def test_obtain_token(self):
        res = self.client.post(
            "/api/auth/token/", {"username": "demo", "password": "pw12345pw"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_me_requires_auth(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)


class RegistrationTests(APITestCase):
    def test_register_creates_user_and_can_login(self):
        res = self.client.post(
            "/api/auth/register/",
            {"username": "newbie", "email": "n@example.com", "password": "s3curePass!"},
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertNotIn("password", res.data)  # never echo the password back
        self.assertTrue(User.objects.filter(username="newbie").exists())

        login = self.client.post(
            "/api/auth/token/",
            {"username": "newbie", "password": "s3curePass!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertIn("access", login.data)

    def test_duplicate_username_rejected(self):
        User.objects.create_user(username="taken", password="pw12345pw")
        res = self.client.post(
            "/api/auth/register/",
            {"username": "taken", "password": "s3curePass!"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("username", res.data)

    def test_weak_password_rejected(self):
        res = self.client.post(
            "/api/auth/register/",
            {"username": "weakling", "password": "123"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("password", res.data)


class NotePermissionTests(APITestCase):
    """The core of the complex feature: notes are strictly per-user."""

    def setUp(self):
        self.alice = User.objects.create_user(username="alice", password="pw12345pw")
        self.bob = User.objects.create_user(username="bob", password="pw12345pw")
        self.book = Book.objects.create(title="Dune", author="Herbert", isbn="B1")
        self.alice_note = Note.objects.create(user=self.alice, book=self.book, body="alice note")

    def test_anonymous_cannot_list_notes(self):
        self.assertEqual(self.client.get("/api/notes/").status_code, 401)

    def test_create_attaches_authenticated_user(self):
        self.client.force_authenticate(self.bob)
        res = self.client.post(
            "/api/notes/", {"book": self.book.id, "body": "bob note"}, format="json"
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Note.objects.get(id=res.data["id"]).user, self.bob)

    def test_cannot_set_user_via_payload(self):
        self.client.force_authenticate(self.bob)
        res = self.client.post(
            "/api/notes/",
            {"book": self.book.id, "body": "spoof", "user": self.alice.id},
            format="json",
        )
        self.assertEqual(Note.objects.get(id=res.data["id"]).user, self.bob)

    def test_user_only_sees_own_notes(self):
        self.client.force_authenticate(self.bob)
        res = self.client.get("/api/notes/")
        self.assertEqual(res.data["count"], 0)

    def test_cannot_retrieve_foreign_note(self):
        self.client.force_authenticate(self.bob)
        self.assertEqual(self.client.get(f"/api/notes/{self.alice_note.id}/").status_code, 404)

    def test_cannot_edit_foreign_note(self):
        self.client.force_authenticate(self.bob)
        res = self.client.patch(
            f"/api/notes/{self.alice_note.id}/", {"body": "hacked"}, format="json"
        )
        self.assertEqual(res.status_code, 404)
        self.alice_note.refresh_from_db()
        self.assertEqual(self.alice_note.body, "alice note")

    def test_cannot_delete_foreign_note(self):
        self.client.force_authenticate(self.bob)
        res = self.client.delete(f"/api/notes/{self.alice_note.id}/")
        self.assertEqual(res.status_code, 404)
        self.assertTrue(Note.objects.filter(id=self.alice_note.id).exists())

    def test_owner_can_update_own_note(self):
        self.client.force_authenticate(self.alice)
        res = self.client.patch(
            f"/api/notes/{self.alice_note.id}/", {"body": "updated"}, format="json"
        )
        self.assertEqual(res.status_code, 200)
        self.alice_note.refresh_from_db()
        self.assertEqual(self.alice_note.body, "updated")

    def test_filter_notes_by_book(self):
        other_book = Book.objects.create(title="1984", author="Orwell", isbn="B2")
        Note.objects.create(user=self.alice, book=other_book, body="other")
        self.client.force_authenticate(self.alice)
        res = self.client.get("/api/notes/", {"book": self.book.id})
        self.assertEqual(res.data["count"], 1)
        self.assertEqual(res.data["results"][0]["body"], "alice note")
