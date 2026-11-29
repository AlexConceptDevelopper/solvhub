export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Supprime les accents
    .replace(/[^a-z0-9 -]/g, "")     // Supprime les caractères spéciaux
    .replace(/\s+/g, "-")            // Remplace les espaces par des tirets
    .replace(/-+/g, "-")             // Évite les tirets multiples
    .trim();
}

export function getProblemUrl(
  problemOrId: { idProblem: number; slug?: string | null; title?: string } | number,
  title?: string
): string {
  if (typeof problemOrId === "number") {
    const fallbackSlug = title ? slugify(title) : "";
    return fallbackSlug ? `/problem/${fallbackSlug}` : `/problem/${problemOrId}`;
  }
  if (problemOrId.slug && problemOrId.slug.trim()) {
    return `/problem/${problemOrId.slug.trim()}`;
  }
  const fallbackSlug = problemOrId.title ? slugify(problemOrId.title) : "";
  return fallbackSlug ? `/problem/${fallbackSlug}` : `/problem/${problemOrId.idProblem}`;
}

export function getSolutionUrl(
  solutionOrId: { idSolution: number; slug?: string | null; title?: string } | number,
  title?: string
): string {
  if (typeof solutionOrId === "number") {
    const fallbackSlug = title ? slugify(title) : "";
    return fallbackSlug ? `/solution/${fallbackSlug}` : `/solution/${solutionOrId}`;
  }
  if (solutionOrId.slug && solutionOrId.slug.trim()) {
    return `/solution/${solutionOrId.slug.trim()}`;
  }
  const fallbackSlug = solutionOrId.title ? slugify(solutionOrId.title) : "";
  return fallbackSlug ? `/solution/${fallbackSlug}` : `/solution/${solutionOrId.idSolution}`;
}

export function getCategoryUrl(
  categoryOrId: { idCategory: number; slug?: string | null; name?: string } | number,
  name?: string
): string {
  if (typeof categoryOrId === "number") {
    const fallbackSlug = name ? slugify(name) : "";
    return fallbackSlug ? `/categories/${fallbackSlug}` : `/categories/${categoryOrId}`;
  }
  if (categoryOrId.slug && categoryOrId.slug.trim()) {
    return `/categories/${categoryOrId.slug.trim()}`;
  }
  const fallbackSlug = categoryOrId.name ? slugify(categoryOrId.name) : "";
  return fallbackSlug ? `/categories/${fallbackSlug}` : `/categories/${categoryOrId.idCategory}`;
}