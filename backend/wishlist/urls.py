from rest_framework.routers import SimpleRouter

from .views import WishlistViewSet

router = SimpleRouter()
router.register('wishlist', WishlistViewSet, basename='wishlist')

urlpatterns = router.urls
