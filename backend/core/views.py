from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .client_ip import get_client_ip
from .geoip import get_city_by_ip
from .models import City, District
from .serializers import CitySerializer, DistrictSerializer


class CityListView(generics.ListAPIView):
    queryset = City.objects.order_by('id')
    serializer_class = CitySerializer
    permission_classes = [AllowAny]


class CityDetailView(generics.RetrieveAPIView):
    queryset = City.objects.all()
    serializer_class = CitySerializer
    permission_classes = [AllowAny]


class DistrictListView(generics.ListAPIView):
    """Districts, optionally filtered with ?city=<id>."""

    queryset = District.objects.order_by('name')
    serializer_class = DistrictSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['city']


class GeoIPCityView(APIView):
    """City of the visitor, detected by IP address."""

    permission_classes = [AllowAny]

    def get(self, request):
        city = get_city_by_ip(get_client_ip(request))
        if city is None:
            return Response(
                {'detail': "Couldn't detect your city."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(CitySerializer(city).data)
