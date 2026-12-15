# Serves the SPA build; run `pnpm nx build web` first.
# The digest pins the exact image, so a rebuild of the same commit gives the same nginx; the tag only
# says which version that is. Update both together, on purpose.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY build/client /usr/share/nginx/html
