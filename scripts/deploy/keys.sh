# Sourced by publish.sh and freshness.sh: the read-only keys the build and the check use.
GEN_API_KEY=$(infisical-get /prod/api-docs PROD__API_DOCS__MCP_PAT)
GITEA_NPM_TOKEN=${GEN_DEPLOYD_GITEA_NPM_READ_TOKEN:-$(infisical-get /prod/gen-deployd PROD__GEN_DEPLOYD__GITEA_NPM_READ_TOKEN)}
export GEN_API_KEY GITEA_NPM_TOKEN
