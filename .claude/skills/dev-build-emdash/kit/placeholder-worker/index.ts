// Inert placeholder Worker deployed by launch recovery (launch-core.ts
// recoverGateClose) under the consumer's Worker name after a failed bring-up.
// Every route answers 200 with the marker header so recovery can prove the
// serving version is this placeholder and not an EmDash setup surface. The
// marker string must stay identical to PLACEHOLDER_MARKER in
// scripts/launch-core.ts.
export default {
  fetch: (): Response =>
    new Response("emdash launch placeholder", {
      status: 200,
      headers: {
        "content-type": "text/plain",
        "x-launch-placeholder": "emdash-launch-placeholder",
      },
    }),
};
