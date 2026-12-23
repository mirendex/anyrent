from django.conf import settings
from django.db.models import Prefetch
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from items.models import Item

from . import services
from .models import Chat, Message
from .serializers import ChatCreateSerializer, ChatSerializer, MessageCreateSerializer, MessageSerializer


def user_chats(user):
    return Chat.objects.filter(participants=user).prefetch_related(
        'participants__profile',
        Prefetch('item', Item.objects.with_details()),
        Prefetch(
            'messages',
            # DISTINCT ON keeps only the newest message of every chat.
            Message.objects.order_by('chat_id', '-created_at').distinct('chat_id'),
            to_attr='last_messages',
        ),
    )


class ChatListView(generics.ListCreateAPIView):
    serializer_class = ChatSerializer

    def get_queryset(self):
        user = self.request.user
        chats = user_chats(user)
        if settings.SUPPORT_USER_ID and user.pk != settings.SUPPORT_USER_ID:
            # Users open the support chat on its own page, see SupportChatView.
            support_chats = Chat.objects.filter(item=None, participants=settings.SUPPORT_USER_ID)
            chats = chats.exclude(pk__in=support_chats)
        return chats

    def create(self, request, *args, **kwargs):
        serializer = ChatCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        chat, created = services.open_item_chat(
            request.user, serializer.validated_data['recipient'], serializer.validated_data['item'],
        )
        return Response(
            self.get_serializer(user_chats(request.user).get(pk=chat.pk)).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ChatDetailView(generics.RetrieveAPIView):
    serializer_class = ChatSerializer

    def get_queryset(self):
        return user_chats(self.request.user)


class SupportChatView(APIView):
    """The chat of the current user with support, created on the first visit."""

    def get(self, request):
        chat, _ = services.open_support_chat(request.user)
        return Response(ChatSerializer(user_chats(request.user).get(pk=chat.pk), context={'request': request}).data)


class MessageListView(generics.ListCreateAPIView):
    """Messages of a chat, newest first. Text usually comes through the WebSocket, files come here."""

    serializer_class = MessageSerializer

    def get_chat(self):
        return generics.get_object_or_404(Chat, pk=self.kwargs['chat_id'], participants=self.request.user)

    def get_queryset(self):
        return self.get_chat().messages.select_related('sender__profile')

    def create(self, request, *args, **kwargs):
        chat = self.get_chat()
        serializer = MessageCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = services.send_message(chat, request.user, **serializer.validated_data)
        return Response(self.get_serializer(message).data, status=status.HTTP_201_CREATED)
