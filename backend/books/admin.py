from django.contrib import admin

from .models import Book, Note


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ("title", "author", "publication_year", "isbn")
    search_fields = ("title", "author", "isbn")
    list_filter = ("publication_year",)


@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = ("user", "book", "updated_at")
    search_fields = ("body",)
    list_filter = ("user",)
