from django.db import models


class City(models.Model):
    name = models.CharField(max_length=255)
    region = models.CharField(max_length=255)
    country = models.CharField(max_length=255)

    class Meta:
        verbose_name_plural = "cities"
        ordering = ['name']

    def __str__(self):
        return self.name


class District(models.Model):
    name = models.CharField(max_length=255)
    city = models.ForeignKey(City, on_delete=models.CASCADE, related_name='districts')

    class Meta:
        ordering = ['name']
        unique_together = ('city', 'name')

    def __str__(self):
        return f"{self.name} ({self.city.name})"
