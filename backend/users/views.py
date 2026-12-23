from contextlib import suppress

from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenViewBase

from core.exceptions import DomainError

from . import serializers, services, throttling
from .cookies import delete_refresh_cookie, set_refresh_cookie
from .models import UserProfile

User = get_user_model()


class RegistrationView(APIView):
    """First step: validate the data and send a confirmation code."""

    permission_classes = [AllowAny]
    throttle_classes = [throttling.RegistrationThrottle]

    def post(self, request):
        serializer = serializers.RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        channel = services.start_registration(request.session, **serializer.validated_data)
        return Response({'detail': 'The code has been sent.', 'sent_via': channel})


class RegistrationConfirmView(APIView):
    """Second step: create the account when the code matches."""

    permission_classes = [AllowAny]
    throttle_classes = [throttling.RegistrationThrottle]

    def post(self, request):
        serializer = serializers.RegistrationConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.confirm_registration(request.session, serializer.validated_data['code'])
        return Response({'detail': 'The account has been created.'}, status=status.HTTP_201_CREATED)


class LoginView(TokenObtainPairView):
    """Returns the access token in the body and the refresh token in a cookie."""

    serializer_class = serializers.LoginSerializer
    throttle_classes = [throttling.LoginThrottle]

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        set_refresh_cookie(response, response.data.pop('refresh'))
        return response


class TokenRefreshView(TokenViewBase):
    """Issues a new access token and replaces the refresh token in the cookie."""

    throttle_classes = [throttling.TokenRefreshThrottle]

    def post(self, request, *args, **kwargs):
        token = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        if not token:
            raise InvalidToken('Refresh token not found in cookie.')
        serializer = TokenRefreshSerializer(data={'refresh': token})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as error:
            raise InvalidToken(str(error)) from error
        response = Response({'access': serializer.validated_data['access']})
        set_refresh_cookie(response, serializer.validated_data['refresh'])
        return response


class LogoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        token = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        if token:
            # The token may be expired or revoked already.
            with suppress(TokenError):
                RefreshToken(token).blacklist()
        response = Response({'detail': 'Signed out.'})
        delete_refresh_cookie(response)
        return response


class MyProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = serializers.UserProfileSerializer

    def get_object(self):
        return generics.get_object_or_404(
            UserProfile.objects.select_related('user', 'city'), user=self.request.user,
        )


class MyAccountView(generics.UpdateAPIView):
    serializer_class = serializers.UserSerializer

    def get_object(self):
        return self.request.user


class PublicUserProfileView(generics.RetrieveAPIView):
    queryset = User.objects.filter(is_active=True).select_related('profile__city')
    serializer_class = serializers.PublicUserProfileSerializer
    permission_classes = [AllowAny]


class PasswordChangeView(APIView):
    def post(self, request):
        serializer = serializers.PasswordChangeSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        services.set_password(request.user, serializer.validated_data['new_password'])
        response = Response({'detail': 'Your password has been changed.'})
        # All the old refresh tokens are revoked, this device gets a new one and stays signed in.
        set_refresh_cookie(response, str(RefreshToken.for_user(request.user)))
        return response


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [throttling.PasswordResetRequestThrottle]

    def post(self, request):
        serializer = serializers.PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.start_password_reset(request.session, serializer.validated_data['phone_number'])
        return Response({'detail': 'The code has been sent to your phone.'})


class PasswordResetVerifyView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [throttling.PasswordResetVerifyThrottle]

    def post(self, request):
        serializer = serializers.PasswordResetVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.check_password_reset_code(request.session, **serializer.validated_data)
        return Response({'detail': 'The code is correct.'})


class PasswordResetSetView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [throttling.PasswordResetVerifyThrottle]

    def post(self, request):
        serializer = serializers.PasswordResetSetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        services.reset_password(request.session, data['phone_number'], data['code'], data['new_password1'])
        return Response({'detail': 'Your password has been changed. You can sign in now.'})


class AccountDeleteView(APIView):
    """Deletes the account after a password check."""

    def delete(self, request):
        serializer = serializers.AccountDeleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data['password']):
            raise DomainError('Wrong password.', 'invalid_password')
        services.delete_account(request.user)
        response = Response(status=status.HTTP_204_NO_CONTENT)
        delete_refresh_cookie(response)
        return response
