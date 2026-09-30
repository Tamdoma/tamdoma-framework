export async function featured() {
  return getEmDashCollection("pages", {
    where: { id: ["hero", "contact"] },
    limit: 2,
  });
}
