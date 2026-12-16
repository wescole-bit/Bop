#!/bin/sh
set -eu
cd "$(dirname "$0")"
unset BB_CLI BB_ENVIRONMENT_ID BB_HOST_DAEMON_PORT BB_PROJECT_ID BB_SERVER_URL BB_THREAD_ID BB_THREAD_STORAGE
exec pnpm start:worktree
