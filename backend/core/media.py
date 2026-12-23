import logging
import os
from uuid import uuid4

from django.conf import settings
from django.core.files.storage import default_storage
from django.utils.deconstruct import deconstructible

logger = logging.getLogger(__name__)


@deconstructible
class RandomFileName:
    """`upload_to` that hides the original name: it may be private and makes the address guessable."""

    def __init__(self, directory):
        self.directory = directory

    def __call__(self, instance, filename):
        extension = os.path.splitext(filename)[1].lower()
        return f'{self.directory}/{uuid4().hex}{extension}'


def media_url(file):
    """URL of an uploaded file or a generated thumbnail, None when there is no file."""
    try:
        # Checking a thumbnail for truth already generates it, so it has to be inside the try block.
        return file.url if file else None
    except (OSError, ValueError):
        # The database row outlived the file, so a thumbnail cannot be generated.
        logger.warning('Media file is missing or broken: %s', file)
        return None


def delete_media(name):
    """Delete an uploaded file together with its thumbnails."""
    if not name:
        return
    default_storage.delete(name)
    # ImageKit keeps the thumbnails of "dir/photo.jpg" in "CACHE/images/dir/photo/".
    thumbnails = f'{settings.IMAGEKIT_CACHEFILE_DIR}/{os.path.splitext(name)[0]}'
    if default_storage.exists(thumbnails):
        for thumbnail in default_storage.listdir(thumbnails)[1]:
            default_storage.delete(f'{thumbnails}/{thumbnail}')
        default_storage.delete(thumbnails)
