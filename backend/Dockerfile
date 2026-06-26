FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    POETRY_VIRTUALENVS_CREATE=false \
    POETRY_NO_INTERACTION=1

WORKDIR /app

RUN pip install --no-cache-dir poetry

# Install dependencies first (cached unless pyproject/lock change).
# The postgres group brings in the psycopg driver used by docker-compose.
COPY pyproject.toml poetry.lock ./
RUN poetry install --with postgres

COPY . .

EXPOSE 8000

# Apply migrations (also seeds books), ensure the demo user exists, then serve.
CMD ["sh", "-c", "python manage.py migrate && python manage.py create_demo_user && python manage.py runserver 0.0.0.0:8000"]
