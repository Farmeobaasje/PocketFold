#!/bin/sh
# Starts PocketFold on Mac or Linux. Needs Python 3.
cd "$(dirname "$0")/app" && exec python3 server.py
