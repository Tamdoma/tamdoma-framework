import { postRender } from '../../scripts/post-render';

export function assertNoExternalResources(html: string): void {
  postRender(html);
}
