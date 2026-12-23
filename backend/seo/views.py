import json
import logging

from django.conf import settings
from django.http import HttpResponse
from django.template.loader import render_to_string
from django.views.decorators.http import require_safe
from django.views.generic import View
from rest_framework.utils.encoders import JSONEncoder

from . import pages
from .links import absolute_url

logger = logging.getLogger(__name__)

PLACEHOLDER = '<!-- SEO_META_TAGS -->'
# Without these replacements a user could close the <script> tag from a listing description.
SCRIPT_ESCAPES = {ord('<'): '\\u003c', ord('>'): '\\u003e', ord('&'): '\\u0026', 0x2028: '\\u2028', 0x2029: '\\u2029'}


def json_for_script(data):
    return json.dumps(data, ensure_ascii=False, cls=JSONEncoder).translate(SCRIPT_ESCAPES)


class FrontendPageView(View):
    """Serves index.html of the SPA with the meta tags, JSON-LD and initial data of the requested page."""

    build_page = None

    def get(self, request, *args, **kwargs):
        # A builder returns None when the object of the page does not exist.
        page = self.build_page(request, *args) or pages.not_found(request)
        try:
            index_html = (settings.FRONTEND_BUILD_DIR / 'index.html').read_text(encoding='utf-8')
        except FileNotFoundError:
            logger.error('index.html was not found in %s', settings.FRONTEND_BUILD_DIR)
            return HttpResponse("Frontend isn't built.", status=503, content_type='text/plain')

        tags = render_to_string('seo/head.html', {
            'page': page,
            'image': page.og_image or absolute_url('/icons/icon-512x512.png'),
            'schemas_json': json_for_script(page.schemas) if page.schemas else None,
            'data_json': json_for_script(page.data) if page.data else None,
        })
        return HttpResponse(index_html.replace(PLACEHOLDER, tags), status=page.status)


@require_safe
def robots(request):
    return HttpResponse(
        render_to_string('seo/robots.txt', {'sitemap_url': absolute_url('/sitemap.xml')}), content_type='text/plain',
    )
