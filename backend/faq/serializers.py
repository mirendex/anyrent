from rest_framework import serializers

from .models import FAQCategory, FAQItem


class FAQItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQItem
        fields = ['id', 'question', 'answer', 'order']


class FAQCategorySerializer(serializers.ModelSerializer):
    items = FAQItemSerializer(many=True)

    class Meta:
        model = FAQCategory
        fields = ['id', 'name', 'order', 'items']
