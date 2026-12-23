from django.urls import path

from . import views
from .attachments import serve_attachment

urlpatterns = [
    path('chats/', views.ChatListView.as_view(), name='chat-list'),
    path('chats/<int:pk>/', views.ChatDetailView.as_view(), name='chat-detail'),
    path('chats/<int:chat_id>/messages/', views.MessageListView.as_view(), name='message-list'),
    path('chat-attachments/<str:token>/', serve_attachment, name='message-attachment'),
    path('support-chat/', views.SupportChatView.as_view(), name='support-chat'),
]
