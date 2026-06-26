from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters as drf_filters
from rest_framework import generics, permissions, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .filters import BookFilter
from .models import Book, Note
from .serializers import (
    BookSerializer,
    NoteSerializer,
    RegisterSerializer,
    UserSerializer,
)


class BookViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only browsing of the book catalogue.

    Supports:
      - ?search=<term>          partial match on title/author
      - ?author=&?title=        case-insensitive partial field filters
      - ?year_min=&?year_max=   publication-year range
      - ?ordering=title|author|publication_year|created_at (prefix '-' to reverse)
    """

    queryset = Book.objects.all()
    serializer_class = BookSerializer
    filter_backends = [
        DjangoFilterBackend,
        drf_filters.SearchFilter,
        drf_filters.OrderingFilter,
    ]
    filterset_class = BookFilter
    search_fields = ["title", "author"]
    ordering_fields = ["title", "author", "publication_year", "created_at"]
    ordering = ["title"]


class NoteViewSet(viewsets.ModelViewSet):
    """Full CRUD for the authenticated user's private notes.

    The queryset is hard-scoped to request.user, so a user can never list,
    retrieve, edit, or delete another user's note — a foreign note simply 404s.
    Optionally filter to a single book with ?book=<id>.
    """

    serializer_class = NoteSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [drf_filters.OrderingFilter]
    ordering_fields = ["created_at", "updated_at"]

    def get_queryset(self):
        qs = Note.objects.filter(user=self.request.user)
        book_id = self.request.query_params.get("book")
        if book_id is not None:
            qs = qs.filter(book_id=book_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class RegisterView(generics.CreateAPIView):
    """Open endpoint for creating a new user account."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def me(request):
    """Return the currently authenticated user (used by the frontend header)."""
    return Response(UserSerializer(request.user).data)
