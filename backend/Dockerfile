FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# Utilisateur sans privilèges
RUN useradd --create-home appuser \
    && mkdir -p /data/media /data/static \
    && chown -R appuser /app /data
USER appuser

ENV DJANGO_MEDIA_ROOT=/data/media \
    DJANGO_STATIC_ROOT=/data/static

EXPOSE 8000

CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--access-logfile", "-"]
