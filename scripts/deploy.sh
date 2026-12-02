#!/usr/bin/env bash
# Build the static site and push it to the S3 bucket behind CloudFront.
# Usage: AWS_PROFILE=rklikh AWS_REGION=eu-central-1 npm run deploy
set -euo pipefail
source "$(dirname "$0")/require-profile.sh"

STACK="${STACK:-rudolf-site}"
output() {
  aws cloudformation describe-stacks --stack-name "$STACK" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

BUCKET="$(output BucketName)"
DISTRIBUTION="$(output DistributionId)"

# Canonical links, social cards and the sitemap must name the address the site is really served from:
# the custom domain once the stack has one, the CloudFront address until then.
VITE_SITE_URL="$(output SiteUrl)" npm run build

# Hashed assets never change: cache them forever everywhere.
aws s3 sync build/client/assets "s3://$BUCKET/assets" --delete \
  --cache-control "public, max-age=31536000, immutable"

# Pages and route data: CloudFront keeps them until the invalidation below, browsers always revalidate.
aws s3 sync build/client "s3://$BUCKET" --delete --exclude "assets/*" \
  --cache-control "public, max-age=0, s-maxage=31536000, must-revalidate"

# One wildcard path per deploy; the first 1,000 paths a month are free.
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION" --paths "/*" \
  --query "Invalidation.Id" --output text

echo "Deployed: $(output SiteUrl)"
