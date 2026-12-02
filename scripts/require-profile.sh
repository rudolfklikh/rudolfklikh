# The machine's default AWS credentials belong to another account.
# Refuse to run unless a profile is chosen explicitly.
if [[ -z "${AWS_PROFILE:-}" ]]; then
  echo "Set AWS_PROFILE to the rklikh account profile, e.g. AWS_PROFILE=rklikh npm run deploy" >&2
  exit 1
fi
echo "Using AWS profile: $AWS_PROFILE ($(aws sts get-caller-identity --query Account --output text))"
read -r -p "Continue with this account? [y/N] " answer
[[ "$answer" == "y" || "$answer" == "Y" ]] || exit 1
