from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Book, Note

User = get_user_model()


class BookSerializer(serializers.ModelSerializer):
    class Meta:
        model = Book
        fields = [
            "id",
            "title",
            "author",
            "publication_year",
            "isbn",
            "description",
            "page_count",
            "cover_image_url",
            "created_at",
        ]


class NoteSerializer(serializers.ModelSerializer):
    # The owner is always the authenticated user; it is never client-supplied.
    user = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Note
        fields = ["id", "user", "book", "body", "created_at", "updated_at"]
        read_only_fields = ["created_at", "updated_at"]


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email"]


class RegisterSerializer(serializers.ModelSerializer):
    # Password is write-only and run through Django's configured validators
    # (length, common-password, numeric-only, etc.).
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]

    def create(self, validated_data):
        # create_user hashes the password (never store it in plain text).
        return User.objects.create_user(**validated_data)
