from io import BytesIO
from pathlib import Path

from django.core.files.base import ContentFile
from PIL import Image, ImageOps


def compress_image(file, max_side, quality):
    """Turn a photo into a JPEG of a limited size. Also removes the metadata: photos often contain GPS coordinates."""
    with Image.open(file) as image:
        image = ImageOps.exif_transpose(image)
        if image.mode in ('RGBA', 'LA', 'P'):
            # JPEG has no transparency, so put the picture on a white background.
            image = image.convert('RGBA')
            background = Image.new('RGB', image.size, 'white')
            background.paste(image, mask=image.getchannel('A'))
            image = background
        else:
            image = image.convert('RGB')
        image.thumbnail((max_side, max_side))
        output = BytesIO()
        image.save(output, format='JPEG', quality=quality, optimize=True)
    return ContentFile(output.getvalue(), name=f'{Path(file.name).stem}.jpg')
