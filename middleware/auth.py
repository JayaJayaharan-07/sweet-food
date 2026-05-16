"""
Sweet Food — middleware/auth.py
JWT authentication helpers using PyJWT + Flask
"""

import os
import jwt
from functools import wraps
from flask import request, jsonify, current_app, g

SECRET = os.environ.get('JWT_SECRET', 'sweetfood_dev_secret_CHANGE_IN_PROD')


def _decode_token(token):
    """Decode JWT. Raises jwt.PyJWTError on failure."""
    return jwt.decode(token, SECRET, algorithms=['HS256'])


def _get_bearer():
    """Extract Bearer token from Authorization header, or None."""
    header = request.headers.get('Authorization', '')
    if header.startswith('Bearer '):
        return header[7:]
    return None


def require_auth(f):
    """
    Decorator: blocks unauthenticated requests (401).
    Sets g.user = decoded payload on success.
    """
    @wraps(f)
    def wrapper(*args, **kwargs):
        token = _get_bearer()
        if not token:
            return jsonify(error='Authentication required. Please sign in.'), 401
        try:
            g.user = _decode_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify(error='Session expired. Please sign in again.'), 401
        except jwt.PyJWTError:
            return jsonify(error='Invalid token. Please sign in again.'), 401
        return f(*args, **kwargs)
    return wrapper


def optional_auth(f):
    """
    Decorator: attaches g.user if valid token present.
    Always continues — g.user is None if no/invalid token.
    """
    @wraps(f)
    def wrapper(*args, **kwargs):
        token = _get_bearer()
        g.user = None
        if token:
            try:
                g.user = _decode_token(token)
            except jwt.PyJWTError:
                pass  # Invalid token — anonymous request
        return f(*args, **kwargs)
    return wrapper