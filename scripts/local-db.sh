#!/usr/bin/env bash
set -eu
if docker container inspect somdat-db >/dev/null 2>&1; then
  docker start somdat-db >/dev/null
else
  docker run --name somdat-db -d -p 127.0.0.1:27017:27017 mongo:8
fi
for attempt in {1..30}; do
  if docker exec somdat-db mongosh --quiet --eval 'quit(db.adminCommand({ping:1}).ok === 1 ? 0 : 1)' >/dev/null 2>&1; then
    exit 0
  fi
  sleep 1
done
echo "Local MongoDB failed to respond" >&2
exit 1
