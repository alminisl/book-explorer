from django_filters import rest_framework as filters

from .models import Book


class BookFilter(filters.FilterSet):
    """Field filters for the book list.

    `?author=` and `?title=` are case-insensitive partial matches; the year
    range narrows by publication date. Free-text search across title+author is
    handled separately by DRF's SearchFilter (`?search=`).
    """

    author = filters.CharFilter(field_name="author", lookup_expr="icontains")
    title = filters.CharFilter(field_name="title", lookup_expr="icontains")
    year_min = filters.NumberFilter(field_name="publication_year", lookup_expr="gte")
    year_max = filters.NumberFilter(field_name="publication_year", lookup_expr="lte")

    class Meta:
        model = Book
        fields = ["author", "title", "publication_year", "year_min", "year_max"]
