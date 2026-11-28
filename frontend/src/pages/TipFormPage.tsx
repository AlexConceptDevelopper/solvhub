import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createTip, getTipBySlug, updateTip } from "../api/tips";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Tip, TipCreate } from "../types/tip";

interface CategoryOption {
  idCategory: number;
  name: string;
}

export default function TipFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const isEditMode = Boolean(slug);

  const [editingTip, setEditingTip] = useState<Tip | null>(null);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoryId, setCategoryId] = useState<number>(0);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");

  // Équipement : ID interne conservé si existant + saisie marque / modèle / année
  const [equipmentId, setEquipmentId] = useState<number | undefined>(undefined);
  const [equipmentBrand, setEquipmentBrand] = useState("");
  const [equipmentModel, setEquipmentModel] = useState("");
  const [equipmentYear, setEquipmentYear] = useState("");

  // Médias
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [mediaUrlsText, setMediaUrlsText] = useState("");

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentUserId =
    (user as { idUsers?: number; id?: number } | null)?.idUsers ??
    (user as { idUsers?: number; id?: number } | null)?.id;

  const isAuthenticated = Boolean(user && currentUserId);

  useEffect(() => {
    let cancelled = false;

    const loadInitialData = async () => {
      setLoadingInitial(true);
      setError(null);
      try {
        const fetchedCategories = await apiFetch<CategoryOption[]>("/categories").catch(() => []);
        if (!cancelled && Array.isArray(fetchedCategories)) {
          setCategories(fetchedCategories);
          if (!isEditMode && fetchedCategories.length > 0) {
            setCategoryId(fetchedCategories[0].idCategory);
          }
        }

        if (isEditMode && slug) {
          const existing = await getTipBySlug(slug);
          if (!cancelled) {
            setEditingTip(existing);
            setTitle(existing.title ?? "");
            setSummary(existing.summary ?? "");
            setContent(existing.content ?? "");
            setCategoryId(existing.categoryId ?? 0);
            setYoutubeUrl(existing.youtubeUrl ?? "");
            setMediaUrlsText((existing.mediaUrls ?? []).join("\n"));

            const eq = existing.equipment as
              | (Tip["equipment"] & {
                  idEquipment?: number;
                  brand?: string;
                  model?: string;
                  year?: number | null;
                })
              | null
              | undefined;

            setEquipmentId(eq?.idEquipment);
            if (eq?.brand) setEquipmentBrand(eq.brand);
            if (eq?.model) setEquipmentModel(eq.model);
            if (eq?.year) setEquipmentYear(String(eq.year));
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Erreur lors du chargement du formulaire");
        }
      } finally {
        if (!cancelled) {
          setLoadingInitial(false);
        }
      }
    };

    loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [isEditMode, slug]);

  const canEditExisting =
    !isEditMode ||
    (isAuthenticated &&
      editingTip !== null &&
      (Boolean(isAdmin) || editingTip.authorId === currentUserId));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAuthenticated || !currentUserId) {
      setError("Vous devez être connecté pour publier ou modifier une astuce.");
      return;
    }

    if (isEditMode && !canEditExisting) {
      setError("Vous n'êtes pas autorisé à modifier cette astuce.");
      return;
    }

    if (!title.trim() || !content.trim()) {
      setError("Le titre et le contenu de l'astuce sont obligatoires.");
      return;
    }

    if (!categoryId) {
      setError("Veuillez sélectionner une catégorie.");
      return;
    }

    const parsedMediaUrls = mediaUrlsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const parsedYear = equipmentYear.trim() ? Number(equipmentYear.trim()) : undefined;

    const payload: TipCreate = {
      title: title.trim(),
      summary: summary.trim() || undefined,
      content: content.trim(),
      categoryId,
      userId: isEditMode ? (editingTip?.authorId ?? currentUserId) : currentUserId,
      equipmentId,
      equipmentBrand: equipmentBrand.trim() || undefined,
      equipmentModel: equipmentModel.trim() || undefined,
      equipmentYear: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : undefined,
      youtubeUrl: youtubeUrl.trim() || undefined,
      mediaUrls: parsedMediaUrls.length > 0 ? parsedMediaUrls : undefined,
    };

    setSubmitting(true);
    try {
      const saved =
        isEditMode && editingTip
          ? await updateTip(editingTip.idTip, payload)
          : await createTip(payload);

      navigate(`/tips/${saved.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enregistrement impossible");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return (
      <main className="max-w-3xl mx-auto px-4 md:px-6 py-8">
        <div className="h-96 bg-white border border-slate-200 rounded-2xl p-6 animate-pulse" />
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate(isEditMode && slug ? `/tips/${slug}` : "/tips")}
            className="text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors cursor-pointer mb-2 inline-block"
          >
            ← Retour
          </button>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
            {isEditMode ? "Modifier l'astuce" : "Partager une astuce"}
          </h1>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 text-sm px-4 py-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span className="font-medium">
            Connexion requise : connectez-vous pour publier une astuce.
          </span>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="bg-amber-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl hover:bg-amber-700 transition-colors shrink-0 cursor-pointer"
          >
            Se connecter
          </button>
        </div>
      )}

      {isAuthenticated && isEditMode && !canEditExisting && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-4 py-3 rounded-2xl">
          Vous n'avez pas les droits nécessaires pour modifier cette astuce.
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-4 py-3 rounded-2xl">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-xs space-y-5"
      >
        {/* CATÉGORIE */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Catégorie *
          </label>
          {categories.length > 0 ? (
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
            >
              {categories.map((cat) => (
                <option key={cat.idCategory} value={cat.idCategory}>
                  {cat.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="number"
              min={1}
              value={categoryId || ""}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              placeholder="ID de catégorie (ex: 1)"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
            />
          )}
        </div>

        {/* TITRE */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Titre *
          </label>
          <input
            type="text"
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : Purger un circuit de frein sans outil spécial"
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        {/* RÉSUMÉ */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Résumé court
          </label>
          <input
            type="text"
            maxLength={320}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="En 1 ou 2 phrases, ce que permet cette astuce..."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        {/* CONTENU */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Contenu détaillé *
          </label>
          <textarea
            required
            rows={7}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Étapes, points de vigilance, réglages recommandés..."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        {/* ÉQUIPEMENT (OPTIONNEL) */}
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Équipement concerné (optionnel)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={equipmentBrand}
              onChange={(e) => setEquipmentBrand(e.target.value)}
              placeholder="Marque (ex: Volkswagen)"
              className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
            />
            <input
              type="text"
              value={equipmentModel}
              onChange={(e) => setEquipmentModel(e.target.value)}
              placeholder="Modèle (ex: Golf 7)"
              className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
            />
            <input
              type="number"
              value={equipmentYear}
              onChange={(e) => setEquipmentYear(e.target.value)}
              placeholder="Année (ex: 2016)"
              className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
        </div>

        {/* MÉDIAS */}
        <div className="border-t border-slate-100 pt-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Lien ou ID vidéo YouTube (optionnel)
            </label>
            <input
              type="text"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              URLs d'images (une URL par ligne, optionnel)
            </label>
            <textarea
              rows={3}
              value={mediaUrlsText}
              onChange={(e) => setMediaUrlsText(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(isEditMode && slug ? `/tips/${slug}` : "/tips")}
            className="px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={submitting || !isAuthenticated || (isEditMode && !canEditExisting)}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors cursor-pointer"
          >
            {submitting
              ? "Enregistrement..."
              : isEditMode
                ? "Enregistrer les modifications"
                : "Publier l'astuce"}
          </button>
        </div>
      </form>
    </main>
  );
}