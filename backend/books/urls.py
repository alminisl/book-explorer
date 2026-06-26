from rest_framework.routers import DefaultRouter

from .views import BookViewSet, NoteViewSet

router = DefaultRouter()
router.register("books", BookViewSet, basename="book")
router.register("notes", NoteViewSet, basename="note")

urlpatterns = router.urls
