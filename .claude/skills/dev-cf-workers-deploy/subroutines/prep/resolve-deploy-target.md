# Resolve Deploy Target

Validate that the prep handoff names the intended Cloudflare account label, GitHub repository identity, Worker name, project config path, and static output directory. Do not infer missing repository ids or account labels. Return the resolved fields to `prep/emit-deploy-config`.
