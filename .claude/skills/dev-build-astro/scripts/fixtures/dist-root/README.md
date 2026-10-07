# dist-root negative fixtures
file-not-dir/ - dist_root argument resolves to a plain file (DIST_ROOT_NOT_DIRECTORY)
empty/ - pointer published but dist/ intentionally untracked: git cannot store an empty dir; the harness must mkdir dist-root/empty/dist before exercising DIST_ROOT_EMPTY (zero-file coverage also lives in the dist-dir unit test)
foreign/ - populated dist/ whose .build-origin.json build_id differs from the published pointer (DIST_ROOT_FOREIGN_BUILD)
project-root-html/ - project root holds unrelated html and a pointer to a nonexistent dist; readers never fall back to the project root (DIST_ROOT_NOT_FOUND)
