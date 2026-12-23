from django.urls import path

from mood_api.views import chat, history, stats, suggestion


urlpatterns = [
	path("api/chat/", chat, name="chat"),
	path("api/history/", history, name="history"),
	path("api/stats/", stats, name="stats"),
	path("api/suggestion/", suggestion, name="suggestion"),
]