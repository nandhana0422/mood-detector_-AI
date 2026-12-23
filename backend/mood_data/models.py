from django.db import models


class MoodMessage(models.Model):
    MOOD_CHOICES = [
        ("positive", "Positive"),
        ("negative", "Negative"),
        ("neutral", "Neutral"),
    ]

    message = models.TextField()
    mood = models.CharField(max_length=8, choices=MOOD_CHOICES)
    score = models.FloatField()
    reply = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.mood}: {self.message[:40]}"