# nginx does not inherit add_header in a location that has its own add_header, so such locations include this file.
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
# Empty, and therefore not sent, on plain HTTP.
add_header Strict-Transport-Security $hsts always;

# Django sends the same headers, sometimes with other values.
proxy_hide_header X-Frame-Options;
proxy_hide_header X-Content-Type-Options;
proxy_hide_header Referrer-Policy;
proxy_hide_header Strict-Transport-Security;
