"""Schema.org objects (JSON-LD) for search engines."""
from core.text import CURRENCY

CONTEXT = 'https://schema.org'


def breadcrumbs(*crumbs):
    """Each crumb is a (name, url) pair, the url may be None for the last one."""
    items = []
    for position, (name, url) in enumerate(crumbs, start=1):
        item = {'@type': 'ListItem', 'position': position, 'name': name}
        if url:
            item['item'] = url
        items.append(item)
    return {'@context': CONTEXT, '@type': 'BreadcrumbList', 'itemListElement': items}


def website(url):
    return {
        '@context': CONTEXT,
        '@type': 'WebSite',
        'name': 'AnyRent',
        'url': url,
        'potentialAction': {
            '@type': 'SearchAction',
            'target': {'@type': 'EntryPoint', 'urlTemplate': f'{url}search?search={{search_term_string}}'},
            'query-input': 'required name=search_term_string',
        },
    }


def webpage(name, description, url):
    return {'@context': CONTEXT, '@type': 'WebPage', 'name': name, 'url': url, 'description': description}


def item_list(name, description, url):
    return {'@context': CONTEXT, '@type': 'ItemList', 'name': name, 'url': url, 'description': description}


def aggregate_rating(average, count):
    return {'@type': 'AggregateRating', 'ratingValue': str(round(average, 1)), 'reviewCount': str(count)}


def review(obj):
    return {
        '@type': 'Review',
        'author': {'@type': 'Person', 'name': obj.reviewer.display_name},
        'datePublished': f'{obj.created_at:%Y-%m-%d}',
        'reviewRating': {'@type': 'Rating', 'ratingValue': str(obj.rating)},
        'reviewBody': obj.comment,
    }


def product(item, url, images, rating, reviews):
    """`rating` is an (average, count) pair."""
    schema = {
        '@context': CONTEXT,
        '@type': 'Product',
        'name': item.name,
        'description': item.description,
        'sku': item.pk,
        'image': images,
        'offers': {
            '@type': 'Offer',
            'url': url,
            'price': str(item.price_per_day),
            'priceCurrency': CURRENCY,
            'availability': 'https://schema.org/InStock',
            'areaServed': {'@type': 'City', 'name': item.city.name},
            'businessFunction': 'http://purl.org/goodrelations/v1#LeaseOut',
        },
    }
    if reviews:
        schema['aggregateRating'] = aggregate_rating(*rating)
        schema['review'] = [review(obj) for obj in reviews]
    return schema


def person(name, url, image, city, rating):
    schema = {
        '@context': CONTEXT,
        '@type': 'Person',
        'name': name,
        'url': url,
    }
    if image:
        schema['image'] = image
    if city:
        schema['address'] = {'@type': 'PostalAddress', 'addressLocality': city.name}
    if rating[1]:
        schema['aggregateRating'] = aggregate_rating(*rating)
    return schema


def how_to(name, description, steps):
    """Each step is a (name, text) pair."""
    return {
        '@context': CONTEXT,
        '@type': 'HowTo',
        'name': name,
        'description': description,
        'step': [{'@type': 'HowToStep', 'name': step, 'text': text} for step, text in steps],
    }


def faq(questions):
    """Each question is a (question, answer) pair."""
    return {
        '@context': CONTEXT,
        '@type': 'FAQPage',
        'mainEntity': [
            {'@type': 'Question', 'name': question, 'acceptedAnswer': {'@type': 'Answer', 'text': answer}}
            for question, answer in questions
        ],
    }
