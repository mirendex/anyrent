"""Client-side routes of the SPA. The list has to match frontend/src/router.tsx.

Django serves the same index.html for all of them, only the injected SEO tags differ.
"""
from django.contrib.sitemaps.views import sitemap
from django.urls import path, re_path

from . import pages
from .sitemaps import SITEMAPS
from .views import FrontendPageView, robots


def page(route, builder):
    """The trailing slash is optional, as in the client-side router."""
    return re_path(rf'^{route}/?$', FrontendPageView.as_view(build_page=builder))


def noindex_page(route, title, description):
    return page(route, pages.static_page(title, description, robots=pages.NOINDEX))


urlpatterns = [
    path('sitemap.xml', sitemap, {'sitemaps': SITEMAPS}, name='sitemap'),
    path('robots.txt', robots),

    path('', FrontendPageView.as_view(build_page=pages.home)),
    page('catalog', pages.catalog),
    page('search', pages.catalog),
    page('rent-out', pages.rent_out),
    page(r'product/(\d{1,9})', pages.product),
    page(r'public-profiles/(\d{1,9})', pages.profile),
    page('categories', pages.static_page('All categories', 'Everything you can rent on AnyRent, by category.')),
    page('faq', pages.static_page('Questions and answers', 'How renting on AnyRent works.')),
    page('about', pages.static_page('About', 'AnyRent helps people rent things from each other.')),

    noindex_page('auth', 'Sign in', 'Sign in to AnyRent or create an account.'),
    noindex_page('reset-password', 'Reset your password', 'Get back into your AnyRent account.'),
    noindex_page('profile(?:/.*)?', 'My profile', 'Your details, listings and bookings.'),
    noindex_page('create', 'New listing', 'Rent out your item on AnyRent.'),
    noindex_page(r'edit/\d+', 'Edit listing', 'Change your listing on AnyRent.'),
    noindex_page(r'messages(?:/\d+)?', 'Messages', 'Your chats with owners and renters.'),
    noindex_page('support', 'Support', 'Contact AnyRent support.'),

    re_path(r'', FrontendPageView.as_view(build_page=pages.not_found), name='not-found'),
]
