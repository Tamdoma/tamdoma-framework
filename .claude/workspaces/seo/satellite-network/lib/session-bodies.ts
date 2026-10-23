// Rebuild one site's 04-content/bodies/<slug>.body.md staging from the
// committed recorded weave: the weave never recorded the writer's bodies/
// staging, so a bound session body is derived per manifest page. A client
// link the weave emitted re-enters the body file as the [[BODY_LINK_HOST]]
// sentinel, matching the transform a real writer body took. Body-binding
// asserts over this staging (assertBodyBindings) accept the recorded network.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const rebuildSessionBodies = (contentDir: string): void => {
	const manifest = JSON.parse(readFileSync(join(contentDir, 'weave-manifest.json'), 'utf8')) as {
		pages?: Array<{ slug: string; links?: Array<{ kind: string; anchor_text?: string; target_url: string; position?: string }> }>;
	};
	for (const entry of manifest.pages ?? []) {
		const pagePath = join(contentDir, 'pages', entry.slug + '.md');
		if (!existsSync(pagePath)) continue;
		const raw = readFileSync(pagePath, 'utf8');
		const bodyStart = raw.indexOf('\n---\n');
		if (bodyStart < 0) continue;
		let sessionBody = raw.slice(bodyStart + 5);
		const clientLink = (entry.links ?? []).find((link) => link.kind === 'client');
		if (clientLink !== undefined) {
			sessionBody = sessionBody.replace(`[${clientLink.anchor_text}](${clientLink.target_url})`, '[[BODY_LINK_HOST]]');
		}
		mkdirSync(join(contentDir, 'bodies'), { recursive: true });
		writeFileSync(join(contentDir, 'bodies', entry.slug + '.body.md'), sessionBody);
	}
};
