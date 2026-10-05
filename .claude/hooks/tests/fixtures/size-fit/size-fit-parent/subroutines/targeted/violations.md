# Subroutine: targeted/violations

Fixture repair subroutine for size-fit tests. Kept small and fixed for the
same reason as units/service-page: only its presence matters to the render.

1. Read the existing artifact at path.
2. Change only what repair.items flags.
3. Write the result to output_path.
