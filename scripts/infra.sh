#!/usr/bin/env bash
# Create/update the S3 + CloudFront stack. Usage: AWS_PROFILE=rklikh AWS_REGION=eu-central-1 npm run infra
set -euo pipefail
source "$(dirname "$0")/require-profile.sh"

# CAPABILITY_IAM: the stack can create the GitHub Actions deploy role.
aws cloudformation deploy --template-file infra/site.yml --stack-name "${STACK:-rudolf-site}" --capabilities CAPABILITY_IAM "$@"
