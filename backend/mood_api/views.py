import json

from django.db.models import Count
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods, require_POST
from mood_data.models import MoodMessage
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer


analyzer = SentimentIntensityAnalyzer()
SUGGESTIONS = {
    "positive": [
        "Write down one thing you want to remember about today.",
        "Share a little of this good energy with someone you care about.",
        "Take a moment to enjoy what is going well, without rushing ahead.",
    ],
    "negative": [
        "Try taking three slow breaths and letting your shoulders soften.",
        "A short walk or a glass of water can be a gentle place to start.",
        "Consider reaching out to someone you trust. You do not have to solve everything at once.",
    ],
    "neutral": [
        "Step away for a few minutes and notice what is around you.",
        "Choose one small thing you would like to make time for today.",
        "A stretch, a sip of water, or a quiet pause can help reset your attention.",
    ],
}


@csrf_exempt
@require_POST
def chat(request):
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Send a valid JSON message."}, status=400)

    message = payload.get("message") if isinstance(payload, dict) else None
    if not isinstance(message, str) or not message.strip():
        return JsonResponse({"error": "Please enter a message."}, status=400)

    compound = analyzer.polarity_scores(message)["compound"]
    if compound >= 0.05:
        mood = "positive"
        reply = "That sounds like a bright moment. What has been going well?"
    elif compound <= -0.05:
        mood = "negative"
        reply = "That sounds difficult. Would you like to share a little more?"
    else:
        mood = "neutral"
        reply = "I hear you. What else has been on your mind?"

    score = round(compound, 3)
    saved = MoodMessage.objects.create(
        message=message.strip(), mood=mood, score=score, reply=reply
    )
    return JsonResponse(
        {
            "id": saved.id,
            "mood": mood,
            "score": score,
            "reply": reply,
            "created_at": saved.created_at.isoformat(),
        }
    )


@csrf_exempt
@require_http_methods(["GET", "DELETE"])
def history(request):
    if request.method == "DELETE":
        MoodMessage.objects.all().delete()
        return JsonResponse({"deleted": True})

    messages = MoodMessage.objects.order_by("-created_at", "-id")
    return JsonResponse(
        {
            "messages": [
                {
                    "id": item.id,
                    "message": item.message,
                    "mood": item.mood,
                    "score": item.score,
                    "reply": item.reply,
                    "created_at": item.created_at.isoformat(),
                }
                for item in messages
            ]
        }
    )


@require_http_methods(["GET"])
def stats(request):
    counts = {mood: 0 for mood in SUGGESTIONS}
    counts.update(
        dict(
            MoodMessage.objects.values_list("mood")
            .annotate(total=Count("id"))
            .values_list("mood", "total")
        )
    )
    return JsonResponse({"positive": counts["positive"], "negative": counts["negative"], "neutral": counts["neutral"]})


@require_http_methods(["GET"])
def suggestion(request):
    mood = request.GET.get("mood", "").lower()
    if mood not in SUGGESTIONS:
        return JsonResponse(
            {"error": "Mood must be positive, negative, or neutral."}, status=400
        )
    import random

    return JsonResponse({"mood": mood, "suggestion": random.choice(SUGGESTIONS[mood])})