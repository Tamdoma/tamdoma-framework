/**
 * Boot deadline for the dev and production EmDash servers these tests start.
 * The kit default is sized for one cold boot under CPUQuota=15%; under the
 * parallel directory run up to four files cold-compile astro servers at once
 * on the same quota-capped host, so a single boot can take more than double
 * the one-boot time. Doubling the default keeps the deadline a deadline
 * (a stuck boot still fails) without flaking on scheduling noise.
 */
export const DEV_BOOT_DEADLINE_MS = 480_000;
