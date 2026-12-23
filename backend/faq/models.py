import bleach
from django.db import models

ALLOWED_TAGS = ['p', 'b', 'i', 'u', 'strong', 'em', 'ul', 'ol', 'li', 'a']
ALLOWED_ATTRIBUTES = {'a': ['href', 'title']}


class FAQCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    order = models.PositiveIntegerField(default=0, help_text="Categories with lower numbers come first.")

    class Meta:
        verbose_name = "FAQ category"
        verbose_name_plural = "FAQ categories"
        ordering = ['order']

    def __str__(self):
        return self.name


class FAQItem(models.Model):
    category = models.ForeignKey(FAQCategory, on_delete=models.CASCADE, related_name='items')
    question = models.CharField(max_length=255)
    answer = models.TextField(help_text="Simple HTML is allowed.")
    is_published = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0, help_text="Questions with lower numbers come first.")

    class Meta:
        verbose_name = "FAQ item"
        verbose_name_plural = "FAQ items"
        ordering = ['category__order', 'order']

    def __str__(self):
        return self.question

    def save(self, *args, **kwargs):
        self.answer = bleach.clean(self.answer, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRIBUTES)
        super().save(*args, **kwargs)
