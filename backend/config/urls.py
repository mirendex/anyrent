from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView

api_urlpatterns = [
    path('', include('users.urls')),
    path('', include('items.urls')),
    path('', include('reviews.urls')),
    path('', include('messaging.urls')),
    path('', include('wishlist.urls')),
    path('', include('core.urls')),
    path('', include('faq.urls')),
    path('bookings/', include('bookings.urls')),
    path('notifications/', include('notifications.urls')),
    path('webpush/', include('webpush.urls')),
]

urlpatterns = [
    path(f'{settings.ADMIN_PATH}/', admin.site.urls),
    path(settings.ADMIN_PATH, RedirectView.as_view(pattern_name='admin:index')),
    path('api/v1/', include(api_urlpatterns)),
    *static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT),
    # Pages of the SPA. They include a catch-all route, so this must stay last.
    path('', include('seo.urls')),
]
