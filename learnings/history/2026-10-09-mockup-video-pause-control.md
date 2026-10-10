# Browser playback checks must reach visitor controls

Date: 2026-10-09
Case: mockup-video-delivery initial review B, head 4c9030990dea41deca9b945b21dfff1c443ec814.
Evidence: both real builder-produced pages autoplayed with native controls false, the toggle hidden and invisible, and the video aria-hidden. The passing acceptance test called video.pause() through page.evaluate, bypassing that missing visitor action. See issues/open/mockup-delivery/mockup-build/mockup-video-delivery/review-B.md F1.
Learning: when a criterion names a visitor action, exercise the reachable visitor control before checking the resulting state. A direct DOM method can prove state handling while missing an inaccessible control.
