"""Validation of user uploads: only real images and PDFs may end up in /media/."""
import os

from django.core.exceptions import ValidationError
from PIL import Image

MAX_IMAGE_SIZE = 10 * 1024 * 1024
MAX_ATTACHMENT_SIZE = 15 * 1024 * 1024
# A small file can hold a huge picture, which takes a lot of memory when it is opened.
MAX_PIXELS = 50_000_000

# Pillow format -> allowed file extensions
IMAGE_FORMATS = {
    'JPEG': {'.jpg', '.jpeg'},
    # JPEG with several pictures inside, some phones save photos this way.
    'MPO': {'.jpg', '.jpeg'},
    'PNG': {'.png'},
    'WEBP': {'.webp'},
    'GIF': {'.gif'},
}


def _extension(file):
    return os.path.splitext(file.name or '')[1].lower()


def validate_image_upload(file):
    """Accept JPEG, PNG, WEBP and GIF. SVG and HTML are rejected, since they can carry scripts."""
    if file.size > MAX_IMAGE_SIZE:
        raise ValidationError('The file is too large. The limit is 10 MB.')

    file.seek(0)
    try:
        with Image.open(file) as image:
            image_format, (width, height) = image.format, image.size
            image.verify()
    except Exception as error:  # Pillow raises many different errors on broken files
        raise ValidationError("This file isn't a valid image.") from error
    finally:
        file.seek(0)

    if _extension(file) not in IMAGE_FORMATS.get(image_format, ()):
        raise ValidationError("This image format isn't supported.")
    if width * height > MAX_PIXELS:
        raise ValidationError('The image resolution is too high.')


def validate_chat_attachment(file):
    """A chat attachment is either an image or a PDF."""
    if file.size > MAX_ATTACHMENT_SIZE:
        raise ValidationError('The file is too large. The limit is 15 MB.')

    if _extension(file) != '.pdf':
        validate_image_upload(file)
        return

    file.seek(0)
    signature = file.read(5)
    file.seek(0)
    if signature != b'%PDF-':
        raise ValidationError("This file isn't a valid PDF.")
