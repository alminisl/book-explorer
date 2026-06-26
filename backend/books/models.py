from django.conf import settings
from django.db import models


class Book(models.Model):
    """A book available in the explorer. Populated via a data migration."""

    title = models.CharField(max_length=255)
    author = models.CharField(max_length=255)
    publication_year = models.PositiveIntegerField(null=True, blank=True)
    isbn = models.CharField(max_length=20, unique=True, blank=True)
    description = models.TextField(blank=True)
    page_count = models.PositiveIntegerField(null=True, blank=True)
    cover_image_url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["title"]

    def __str__(self) -> str:
        return f"{self.title} by {self.author}"


class Note(models.Model):
    """A personal, private note a user writes about a book.

    Notes are strictly per-user: the API only ever exposes notes belonging to
    the requesting user (enforced in NoteViewSet.get_queryset).
    """

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notes",
    )
    book = models.ForeignKey(
        Book,
        on_delete=models.CASCADE,
        related_name="notes",
    )
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"Note by {self.user} on {self.book.title}"
