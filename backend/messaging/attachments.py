"""Private files of chats.

<img> and <a> cannot send the access token, so the serializer gives chat participants a signed link that works
for a day or two. In production the file itself is sent by nginx, see deploy/nginx/site.inc.template.
"""
import time

from django.conf import settings
from django.core.signing import BadSignature, Signer
from django.http import FileResponse, Http404, HttpResponse
from django.urls import reverse
from django.utils.http import content_disposition_header

from .models import Message

DAY = 60 * 60 * 24

_signer = Signer(salt='chat-attachment')


def get_attachment_url(message):
    if not message.attachment:
        return None
    # The link stays the same during a day, so the browser can cache the file.
    expires_at = (int(time.time()) // DAY + 2) * DAY
    token = _signer.sign_object([message.pk, expires_at], compress=False)
    return reverse('message-attachment', args=[token])


def serve_attachment(request, token):
    try:
        message_id, expires_at = _signer.unsign_object(token)
    except BadSignature as error:
        raise Http404 from error
    message = Message.objects.filter(pk=message_id).first()
    if message is None or not message.attachment or time.time() > expires_at:
        raise Http404

    if settings.DEBUG:
        response = FileResponse(message.attachment.open('rb'))
    else:
        response = HttpResponse(headers={'X-Accel-Redirect': message.attachment.url})
    response['Content-Type'] = message.attachment_mime_type
    response['Content-Disposition'] = content_disposition_header(False, message.attachment_filename)
    response['Cache-Control'] = f'private, max-age={DAY}'
    return response
