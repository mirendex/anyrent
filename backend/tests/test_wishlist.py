from items.models import Item

from .base import ApiTestCase
from .factories import make_item, make_user


class WishlistTests(ApiTestCase):
    url = '/api/v1/wishlist/'

    def setUp(self):
        super().setUp()
        self.item = make_item(make_user())
        self.login(make_user())

    def test_add_list_remove(self):
        entry = self.client.post(self.url, {'item': self.item.pk})
        self.assertEqual(entry.status_code, 201)
        self.assertEqual(entry.data['item_details']['name'], self.item.name)
        self.assertEqual(self.client.post(self.url, {'item': self.item.pk}).data['code'], 'already_in_wishlist')
        self.assertEqual(len(self.client.get(self.url).data), 1)

        owner, stranger = self.client.handler._force_user, make_user()
        self.login(stranger)
        self.assertEqual(self.client.get(self.url).data, [])
        self.assertEqual(self.client.delete(f"{self.url}{entry.data['id']}/").status_code, 404)
        self.login(owner)
        self.assertEqual(self.client.delete(f"{self.url}{entry.data['id']}/").status_code, 204)

    def test_hidden_items_cannot_be_added(self):
        hidden = make_item(make_user(), is_published=False)
        self.assertEqual(self.client.post(self.url, {'item': hidden.pk}).status_code, 400)

    def test_description_of_an_unpublished_item_is_not_exposed(self):
        self.client.post(self.url, {'item': self.item.pk})
        Item.objects.update(is_published=False)
        details = self.client.get(self.url).data[0]['item_details']
        self.assertEqual((details['is_published'], details['description']), (False, ''))
