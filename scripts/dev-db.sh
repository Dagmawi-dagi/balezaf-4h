#!/usr/bin/env bash
set -euo pipefail

# Project-local MariaDB/MySQL instance for development.
#
# The machine may already have a system MySQL/MariaDB on 3306 that requires
# root credentials. This script runs a separate, user-owned instance on the
# port configured in .env (3307 by default), with its data in ~/tmp/balezaf-mysql.
#
# Usage:
#   bash scripts/dev-db.sh init     # create data dir + database/user, then start
#   bash scripts/dev-db.sh start
#   bash scripts/dev-db.sh stop
#   bash scripts/dev-db.sh status
#   bash scripts/dev-db.sh reset    # DANGER: delete the local dev database

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT_DIR/.env"
  set +a
fi

DATA_DIR="${DEV_DB_DATA_DIR:-$HOME/tmp/balezaf-mysql}"
SOCKET="$DATA_DIR/mysql.sock"
PID_FILE="$DATA_DIR/mysql.pid"
LOG_FILE="$DATA_DIR/error.log"
PORT="${DB_PORT:-3307}"
DB_NAME="${DB_NAME:-balezaf}"
DB_USER="${DB_USER:-balezaf}"
DB_PASSWORD="${DB_PASSWORD:-balezaf_dev}"
BIND_HOST="127.0.0.1"

MARIADB_BIN="$(command -v mariadbd || command -v mysqld || true)"
INSTALL_BIN="$(command -v mariadb-install-db || command -v mysql_install_db || true)"
MYSQL_BIN="$(command -v mysql || command -v mariadb || true)"
MYSQLADMIN_BIN="$(command -v mysqladmin || command -v mariadb-admin || true)"

if [ -z "$MARIADB_BIN" ] || [ -z "$INSTALL_BIN" ]; then
  echo "MariaDB/MySQL server binaries were not found."
  echo "Install MariaDB first, for example: sudo apt install mariadb-server"
  exit 1
fi

is_running() {
  [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null
}

wait_ready() {
  for _ in $(seq 1 60); do
    if "$MYSQLADMIN_BIN" --protocol=TCP -h "$BIND_HOST" -P "$PORT" -u root ping >/dev/null 2>&1; then
      return 0
    fi
    sleep 0.5
  done
  return 1
}

start_db() {
  if is_running; then
    echo "Dev database is already running on $BIND_HOST:$PORT (PID $(cat "$PID_FILE"))."
    return 0
  fi

  mkdir -p "$DATA_DIR"

  echo "Starting dev database on $BIND_HOST:$PORT..."
  nohup "$MARIADB_BIN" \
    --datadir="$DATA_DIR" \
    --port="$PORT" \
    --bind-address="$BIND_HOST" \
    --socket="$SOCKET" \
    --pid-file="$PID_FILE" \
    --skip-networking=0 \
    --log-error="$LOG_FILE" \
    >/dev/null 2>&1 &

  if ! wait_ready; then
    echo "Dev database did not become ready."
    echo "Last lines from $LOG_FILE:"
    tail -20 "$LOG_FILE" 2>/dev/null || true
    exit 1
  fi

  echo "Dev database is ready (PID $(cat "$PID_FILE"))."
  echo "  host:     $BIND_HOST"
  echo "  port:     $PORT"
  echo "  database: $DB_NAME"
  echo "  user:     $DB_USER"
}

stop_db() {
  if ! is_running; then
    echo "Dev database is not running."
    return 0
  fi

  echo "Stopping dev database..."
  if ! "$MYSQLADMIN_BIN" --protocol=TCP -h "$BIND_HOST" -P "$PORT" -u root shutdown >/dev/null 2>&1; then
    kill "$(cat "$PID_FILE")" 2>/dev/null || true
  fi

  for _ in $(seq 1 20); do
    if ! is_running; then
      echo "Dev database stopped."
      return 0
    fi
    sleep 0.5
  done

  echo "Dev database did not stop cleanly; sending SIGKILL."
  kill -9 "$(cat "$PID_FILE")" 2>/dev/null || true
  rm -f "$PID_FILE" "$SOCKET"
}

sql_escape() {
  printf '%s' "$1" | sed "s/'/''/g"
}

init_db() {
  if [ ! -d "$DATA_DIR/mysql" ]; then
    echo "Initializing a new dev database in $DATA_DIR..."
    mkdir -p "$DATA_DIR"
    "$INSTALL_BIN" \
      --datadir="$DATA_DIR" \
      --auth-root-authentication-method=normal \
      --skip-test-db >/dev/null
  else
    echo "Dev database data directory already exists."
  fi

  start_db

  local safe_name safe_user safe_password
  safe_name="$(sql_escape "$DB_NAME")"
  safe_user="$(sql_escape "$DB_USER")"
  safe_password="$(sql_escape "$DB_PASSWORD")"

  echo "Ensuring database and user exist..."
  "$MYSQL_BIN" --protocol=TCP -h "$BIND_HOST" -P "$PORT" -u root <<SQL
CREATE DATABASE IF NOT EXISTS \`$safe_name\`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$safe_user'@'localhost' IDENTIFIED BY '$safe_password';
CREATE USER IF NOT EXISTS '$safe_user'@'127.0.0.1' IDENTIFIED BY '$safe_password';
GRANT ALL PRIVILEGES ON \`$safe_name\`.* TO '$safe_user'@'localhost';
GRANT ALL PRIVILEGES ON \`$safe_name\`.* TO '$safe_user'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

  echo "Dev database is ready for Prisma."
  echo "Run: npm run prisma:migrate && npm run prisma:seed"
}

status_db() {
  echo "Data dir: $DATA_DIR"
  echo "Log file: $LOG_FILE"
  if is_running; then
    echo "Status:   running on $BIND_HOST:$PORT (PID $(cat "$PID_FILE"))"
  else
    echo "Status:   stopped"
  fi

  if "$MYSQLADMIN_BIN" --protocol=TCP -h "$BIND_HOST" -P "$PORT" -u root ping >/dev/null 2>&1; then
    echo "Ping:     OK"
  else
    echo "Ping:     failed"
  fi
}

reset_db() {
  echo "This deletes the entire local development database at:"
  echo "  $DATA_DIR"
  read -r -p "Type 'reset' to continue: " answer
  if [ "$answer" != "reset" ]; then
    echo "Cancelled."
    return 0
  fi

  stop_db
  rm -rf "$DATA_DIR"
  init_db
}

case "${1:-}" in
  init) init_db ;;
  start) start_db ;;
  stop) stop_db ;;
  status) status_db ;;
  reset) reset_db ;;
  *)
    echo "Usage: bash scripts/dev-db.sh {init|start|stop|status|reset}"
    exit 1
    ;;
esac
