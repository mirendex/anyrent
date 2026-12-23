from django.urls import path

from . import views

urlpatterns = [
    path('register/', views.RegistrationView.as_view(), name='registration'),
    path('register/confirm/', views.RegistrationConfirmView.as_view(), name='registration-confirm'),

    path('token/', views.LoginView.as_view(), name='login'),
    path('token/refresh/', views.TokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', views.LogoutView.as_view(), name='logout'),

    path('password/reset/request/', views.PasswordResetRequestView.as_view(), name='password-reset-request'),
    path('password/reset/verify/', views.PasswordResetVerifyView.as_view(), name='password-reset-verify'),
    path('password/reset/set-password/', views.PasswordResetSetView.as_view(), name='password-reset-set'),

    path('users/me/', views.MyAccountView.as_view(), name='my-account'),
    path('users/me/change-password/', views.PasswordChangeView.as_view(), name='password-change'),
    path('users/me/delete/', views.AccountDeleteView.as_view(), name='account-delete'),
    path('userprofiles/me/', views.MyProfileView.as_view(), name='my-profile'),
    path('public-profiles/<int:pk>/', views.PublicUserProfileView.as_view(), name='public-profile'),
]
