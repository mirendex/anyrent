"""Titles, descriptions, structured data and initial JSON for every page of the site."""
import re
from dataclasses import dataclass, field
from urllib.parse import urlencode

from django.core.paginator import Paginator
from django.db.models import Avg, Count, Min

from core.models import City
from core.text import count, format_price
from items.filters import ItemFilter
from items.models import Category, Item, Subcategory
from items.serializers import ItemSerializer, OwnItemSerializer
from items.views import ItemPagination
from users.models import CustomUser
from users.serializers import PublicUserProfileSerializer

from . import schema
from .links import absolute_url

NOINDEX = 'noindex, follow'


@dataclass
class Page:
    title: str
    description: str
    canonical_url: str
    robots: str = ''
    og_type: str = 'website'
    og_image: str = ''
    og_image_alt: str = ''
    schemas: list = field(default_factory=list)
    # Saves the client its first API request. Has the same format as the matching API response.
    data: dict | None = None
    status: int = 200


def _find(queryset, pk):
    """Object by an id from the query string, None when there is no such object or the id is not a number."""
    return queryset.filter(pk=int(pk)).first() if pk and re.fullmatch(r'\d{1,9}', pk) else None


def _in_city(city):
    return f' in {city.name}' if city else ''


def home(request):
    url = absolute_url('/')
    return Page(
        title='AnyRent: rent things from people nearby',
        description='Rent tools, camping gear, cameras and games from people in your city, or earn money by renting '
                    'out things you rarely use.',
        canonical_url=url,
        schemas=[schema.website(url)],
    )


def product(request, pk):
    item = Item.objects.public().with_details().filter(pk=pk).first()
    if item is None:
        return None

    published = item.reviews.filter(status='published')
    rating = published.aggregate(average=Avg('rating'), count=Count('id'))
    data = OwnItemSerializer(item, context={'request': request}).data
    images = [absolute_url(image['large_url']) for image in data['images'] if image['large_url']]
    url = absolute_url(f'/product/{item.pk}/')
    deposit = f'Deposit: {format_price(item.deposit)}.' if item.deposit else 'No deposit.'
    return Page(
        title=f'{item.name} for rent{_in_city(item.city)}, {format_price(item.price_per_day)} per day | AnyRent',
        description=f'Rent this item{_in_city(item.city)} for {format_price(item.price_per_day)} per day. {deposit} '
                    'See the photos, reviews and available dates.',
        canonical_url=url,
        og_type='product',
        og_image=images[0] if images else '',
        og_image_alt=item.name,
        schemas=[schema.product(
            item, url, images,
            rating=(rating['average'], rating['count']),
            reviews=published.select_related('reviewer__profile')[:3],
        )],
        data=data,
    )


def profile(request, pk):
    user = CustomUser.objects.filter(
        pk=pk, is_active=True,
    ).select_related('profile__city').first()
    if user is None:
        return None

    data = PublicUserProfileSerializer(user, context={'request': request}).data
    name, city = data['first_name'], user.profile.city
    rating, reviews_count, listings_count = data['average_rating'], data['reviews_count'], data['active_listings_count']
    in_city = _in_city(city)
    listings = count(listings_count, 'active listing')
    if reviews_count:
        title = f'{name}, rated {rating}: reviews and listings{in_city} | AnyRent'
        description = f'{name} on AnyRent: {rating} out of 5 from {count(reviews_count, "review")}, {listings}.'
    else:
        title = f"{name}'s listings{in_city} | AnyRent"
        description = f'See what {name} rents out{in_city}: {listings}.'

    url = absolute_url(f'/public-profiles/{user.pk}/')
    avatar = absolute_url(data['avatar_medium_url']) if data['avatar_medium_url'] else ''
    return Page(
        title=title,
        description=description,
        canonical_url=url,
        og_type='profile',
        og_image=avatar,
        schemas=[
            schema.breadcrumbs(('Home', absolute_url('/')), (name, url)),
            schema.person(name, url, avatar, city, (rating, reviews_count)),
        ],
        data=data,
    )


def catalog(request):
    """Both /catalog and /search."""
    params = request.GET
    # Unlike in the API, invalid filter values are just ignored here.
    items = ItemFilter(params, queryset=Item.objects.public().with_details()).qs
    paginator = Paginator(items, ItemPagination.page_size)
    page = paginator.get_page(params.get('page'))
    city = _find(City.objects, params.get('city'))
    category = _find(Category.objects, params.get('category'))
    subcategory = _find(Subcategory.objects.select_related('category'), params.get('subcategory'))
    if subcategory and category is None:
        category = subcategory.category
    search = params.get('search', '').strip()
    min_price = items.aggregate(value=Min('price_per_day'))['value']

    title, description = _catalog_texts(search, category, subcategory, city, min_price, items)
    if page.number > 1:
        title += f' (page {page.number})'
        description += f' (page {page.number})'

    # Without the page number, the ordering and unknown parameters like utm_source.
    canonical_params = {
        name: value for name, value in params.items() if name in ItemFilter.base_filters and name != 'ordering'
    }
    query = f'?{urlencode(canonical_params)}' if canonical_params else ''
    url = absolute_url(request.path + query)

    schemas = [_catalog_breadcrumbs(request, url, search, category, subcategory)]
    if paginator.count:
        schemas.append(schema.item_list(title, description, url))
    return Page(
        title=title,
        description=description,
        canonical_url=url,
        robots=NOINDEX if page.number > 1 or not paginator.count else '',
        schemas=schemas,
        data={
            'count': paginator.count,
            'next': f'?page={page.next_page_number()}' if page.has_next() else None,
            'previous': f'?page={page.previous_page_number()}' if page.has_previous() else None,
            'results': ItemSerializer(page.object_list, many=True, context={'request': request}).data,
        },
    )


def _catalog_texts(search, category, subcategory, city, min_price, items):
    """Return (title, description) for the most specific filter."""
    in_city = _in_city(city)
    from_price = f', from {format_price(min_price)} per day' if min_price else ''
    if search:
        return (
            f'"{search}" for rent{in_city} | AnyRent',
            f'Listings that match "{search}"{in_city}. Compare prices and pick the dates you need.',
        )
    if subcategory:
        return (
            f'{subcategory.name} for rent{in_city}{from_price} | AnyRent',
            f'{subcategory.name} to rent from people{in_city or " nearby"}{from_price}. '
            'Check the available dates and message the owner.',
        )
    if category:
        popular = Subcategory.objects.filter(items__in=items.order_by()).annotate(
            items_count=Count('items'),
        ).order_by('-items_count')[:3]
        examples = ', '.join(sub.name.lower() for sub in popular)
        examples = f': {examples}' if examples else ''
        return (
            f'{category.name} for rent{in_city}{from_price} | AnyRent',
            f'{category.name} to rent from people{in_city or " nearby"}{examples}.',
        )
    return (
        f'All listings{in_city} | AnyRent',
        f'Everything you can rent from people{in_city or " nearby"}: tools, camping gear, cameras, games and more.',
    )


def _catalog_breadcrumbs(request, url, search, category, subcategory):
    crumbs = [('Home', absolute_url('/'))]
    if search:
        crumbs.append(('Search', absolute_url('/search')))
        crumbs.append((f'Results for "{search}"', url))
        return schema.breadcrumbs(*crumbs)

    catalog_url = absolute_url('/catalog')
    crumbs.append(('Catalog', catalog_url))
    if category:
        crumbs.append((category.name, f'{catalog_url}?category={category.pk}'))
    if subcategory:
        crumbs.append((subcategory.name, None))
    return schema.breadcrumbs(*crumbs)


RENT_OUT_STEPS = [
    ('Create a listing', 'Add photos, a price per day, your city and the rental terms.'),
    ('Answer messages', 'People ask about the item in the chat before they send a request.'),
    ('Approve the request', 'Agree on when and where to meet. You can download a rental agreement right after that.'),
    ('Hand over the item', 'Sign the agreement and take the payment and the deposit. You settle directly.'),
    ('Confirm the return', 'Check the item, mark the rental as completed and leave a review.'),
]
RENT_OUT_FAQ = [
    ('How much does it cost?', 'Nothing. AnyRent takes no commission.'),
    ('How do I get paid?', 'The renter pays you directly when you hand over the item, in any way you both agree on.'),
    ('What if the item is damaged or not returned?',
     'Ask for a deposit and sign the rental agreement. They are your main protection.'),
]


def rent_out(request):
    city = _find(City.objects, request.GET.get('city'))
    in_city = _in_city(city)
    url = absolute_url(request.path) + (f'?city={city.pk}' if city else '')
    title = f'Rent out your things{in_city} | AnyRent'
    description = f"Earn money{in_city} from things you rarely use. Listings are free, and there's no commission."
    return Page(
        title=title,
        description=description,
        canonical_url=url,
        schemas=[
            schema.breadcrumbs(('Home', absolute_url('/')), ('Rent out your things', url)),
            schema.webpage(title, description, url),
            schema.how_to(
                'How to rent out an item on AnyRent',
                'From the first listing to the return of the item.',
                RENT_OUT_STEPS,
            ),
            schema.faq(RENT_OUT_FAQ),
        ],
    )


def static_page(title, description, robots=''):
    """Page builder for a page with fixed texts."""
    def build(request, *args):
        url = absolute_url(request.path)
        return Page(
            title=f'{title} | AnyRent',
            description=description,
            canonical_url=url,
            robots=robots,
            schemas=[schema.breadcrumbs(('Home', absolute_url('/')), (title, url))],
        )
    return build


def not_found(request):
    return Page(
        title='Page not found | AnyRent',
        description='The address may be wrong, or the page has been removed.',
        canonical_url=absolute_url(request.path),
        robots=NOINDEX,
        status=404,
    )
