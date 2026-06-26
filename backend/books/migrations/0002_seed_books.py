"""Data migration: populate the catalogue with a curated set of classic books."""

from django.db import migrations

BOOKS = [
    {
        "title": "1984",
        "author": "George Orwell",
        "publication_year": 1949,
        "isbn": "9780451524935",
        "page_count": 328,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg",
        "description": (
            "A dystopian novel set in a totalitarian superstate where the "
            "Party, led by Big Brother, controls every aspect of life and "
            "rewrites history at will."
        ),
    },
    {
        "title": "Brave New World",
        "author": "Aldous Huxley",
        "publication_year": 1932,
        "isbn": "9780060850524",
        "page_count": 311,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780060850524-L.jpg",
        "description": (
            "A futuristic society engineered for stability and happiness "
            "through conditioning, consumerism, and the drug soma — at the "
            "cost of individuality and truth."
        ),
    },
    {
        "title": "Fahrenheit 451",
        "author": "Ray Bradbury",
        "publication_year": 1953,
        "isbn": "9781451673319",
        "page_count": 256,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9781451673319-L.jpg",
        "description": (
            "In a future where books are outlawed and burned, fireman Guy "
            "Montag begins to question the censorship he is paid to enforce."
        ),
    },
    {
        "title": "Dune",
        "author": "Frank Herbert",
        "publication_year": 1965,
        "isbn": "9780441013593",
        "page_count": 412,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780441013593-L.jpg",
        "description": (
            "On the desert planet Arrakis, young Paul Atreides becomes "
            "entangled in a struggle for control of the galaxy's most "
            "valuable substance: the spice melange."
        ),
    },
    {
        "title": "Foundation",
        "author": "Isaac Asimov",
        "publication_year": 1951,
        "isbn": "9780553293357",
        "page_count": 244,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780553293357-L.jpg",
        "description": (
            "Mathematician Hari Seldon foresees the fall of the Galactic "
            "Empire and founds the Foundation to preserve knowledge and "
            "shorten the coming dark age."
        ),
    },
    {
        "title": "The Hobbit",
        "author": "J.R.R. Tolkien",
        "publication_year": 1937,
        "isbn": "9780547928227",
        "page_count": 300,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg",
        "description": (
            "Bilbo Baggins is swept into an epic quest to reclaim the dwarf "
            "kingdom of Erebor from the dragon Smaug."
        ),
    },
    {
        "title": "Project Hail Mary",
        "author": "Andy Weir",
        "publication_year": 2021,
        "isbn": "9780593135204",
        "page_count": 476,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780593135204-L.jpg",
        "description": (
            "Ryland Grace wakes alone on a spaceship with no memory of how he "
            "got there, and must piece together a desperate, last-chance "
            "mission to save humanity from extinction."
        ),
    },
    {
        "title": "Mistborn: The Final Empire",
        "author": "Brandon Sanderson",
        "publication_year": 2006,
        "isbn": "9780765311788",
        "page_count": 541,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780765311788-L.jpg",
        "description": (
            "In a world where ash falls from the sky and a god-emperor rules, "
            "a street thief named Vin discovers her Allomantic powers and "
            "joins a crew plotting the impossible: overthrowing the Lord Ruler."
        ),
    },
    {
        "title": "The Well of Ascension",
        "author": "Brandon Sanderson",
        "publication_year": 2007,
        "isbn": "9780765316882",
        "page_count": 590,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780765316882-L.jpg",
        "description": (
            "With the Lord Ruler gone, Vin and Elend struggle to hold a "
            "fragile new kingdom together as armies close in and a deeper, "
            "ancient threat begins to stir. Book two of the Mistborn trilogy."
        ),
    },
    {
        "title": "The Hero of Ages",
        "author": "Brandon Sanderson",
        "publication_year": 2008,
        "isbn": "9780765316899",
        "page_count": 572,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780765316899-L.jpg",
        "description": (
            "As the world itself collapses, Vin and Elend race to uncover the "
            "secret of the Hero of Ages and stop the destructive force they "
            "unwittingly released. The conclusion of the Mistborn trilogy."
        ),
    },
    {
        "title": "Neuromancer",
        "author": "William Gibson",
        "publication_year": 1984,
        "isbn": "9780441569595",
        "page_count": 271,
        "cover_image_url": "https://covers.openlibrary.org/b/isbn/9780441569595-L.jpg",
        "description": (
            "A washed-up computer hacker is hired for one last job that "
            "pulls him into a web of artificial intelligence and cyberspace "
            "intrigue — the novel that defined cyberpunk."
        ),
    },
]


def seed_books(apps, schema_editor):
    Book = apps.get_model("books", "Book")
    for data in BOOKS:
        Book.objects.update_or_create(isbn=data["isbn"], defaults=data)


def unseed_books(apps, schema_editor):
    Book = apps.get_model("books", "Book")
    Book.objects.filter(isbn__in=[b["isbn"] for b in BOOKS]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("books", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_books, unseed_books),
    ]
