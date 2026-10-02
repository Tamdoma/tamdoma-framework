#!/usr/bin/env bash
# ad hoc: gives the scratch hub clone an origin whose credentials come from the env var named TAMDOMA_GITHUB_REPO_TOKEN (never stored)
set -euo pipefail
cd /var/tmp/akrogon-1000/emdash-offer-join-f0ee7f4284af/u7/proj
git remote add origin https://github.com/Tamdoma/emdash-offer-join-u7.git
git config --local credential.helper ''
git config --local --add credential.helper '!f() { echo username=x-access-token; echo "password=${TAMDOMA_GITHUB_REPO_TOKEN}"; }; f'
git remote -v
