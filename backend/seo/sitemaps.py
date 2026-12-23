from urllib.parse import urlsplit

from django.conf import settings
from django.contrib.sitemaps import Sitemap
from django.db.models import Max

from core.models import City
from items.models import Item
from users.models import CustomUser


class FrontendSitemap(Sitemap):
    def get_protocol(self, protocol=None):
        return urlsplit(settings.SITE_URL).scheme

    def get_domain(self, site=None):
        return urlsplit(settings.SITE_URL).netloc


class StaticPageSitemap(FrontendSitemap):
    changefreq = 'weekly'
    priority = 0.5

    def items(self):
        return ['/', '/about', '/faq', '/catalog', '/categories']

    def location(self, path):
        return path


class ItemSitemap(FrontendSitemap):
    changefreq = 'daily'
    priority = 0.9

    def items(self):
        return Item.objects.public()

    def lastmod(self, item):
        return item.created_at

    def location(self, item):
        return f'/product/{item.pk}/'


class UserProfileSitemap(FrontendSitemap):
    changefreq = 'monthly'
    priority = 0.6

    def items(self):
        """Users with at least one published listing."""
        return CustomUser.objects.filter(
            is_active=True, items__is_published=True,
        ).annotate(latest_item_at=Max('items__created_at')).order_by('pk')

    def lastmod(self, user):
        return user.latest_item_at

    def location(self, user):
        return f'/public-profiles/{user.pk}/'


class CatalogSitemap(FrontendSitemap):
    """Catalog pages that have at least one listing, one for every combination of `params`."""

    changefreq = 'weekly'
    priority = 0.75
    params = ()

    def items(self):
        filled = {f'{param}__isnull': False for param in self.params}
        return Item.objects.public().filter(**filled).values(*self.params).annotate(
            latest_item_at=Max('created_at'),
        ).order_by(*self.params)

    def lastmod(self, row):
        return row['latest_item_at']

    def location(self, row):
        return '/catalog?' + '&'.join(f'{param}={row[param]}' for param in self.params)


class CityCatalogSitemap(CatalogSitemap):
    priority = 0.8
    params = ('city',)


class CategoryCatalogSitemap(CatalogSitemap):
    params = ('category', 'city')


class SubcategoryCatalogSitemap(CatalogSitemap):
    params = ('category', 'subcategory', 'city')


class RentOutSitemap(FrontendSitemap):
    changefreq = 'monthly'
    priority = 0.6

    def items(self):
        return City.objects.all()

    def location(self, city):
        return f'/rent-out?city={city.pk}'


SITEMAPS = {
    'static': StaticPageSitemap,
    'items': ItemSitemap,
    'profiles': UserProfileSitemap,
    'cities': CityCatalogSitemap,
    'categories': CategoryCatalogSitemap,
    'subcategories': SubcategoryCatalogSitemap,
    'rent_out': RentOutSitemap,
}
