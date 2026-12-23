from django.http import Http404
from rest_framework import status
from rest_framework.exceptions import APIException, NotFound, Throttled
from rest_framework.views import exception_handler as drf_exception_handler


class DomainError(APIException):
    """Business rule violation, rendered as {"detail": <message>, "code": <machine-readable code>}."""

    status_code = status.HTTP_400_BAD_REQUEST

    def __init__(self, message, code, status_code=None):
        super().__init__(detail={'detail': message, 'code': code}, code=code)
        self.message = message
        self.code = code
        if status_code is not None:
            self.status_code = status_code

    def __str__(self):
        return self.message


def exception_handler(error, context):
    # The default texts are technical: "No Item matches the given query."
    if isinstance(error, Http404):
        error = NotFound('Not found.')
    elif isinstance(error, Throttled):
        error.detail = 'Too many requests. Try again later.'
    return drf_exception_handler(error, context)
