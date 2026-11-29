import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createTip, getTipBySlug, updateTip } from "../api/tips";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Tip, TipCreate } from "../types/tip";

interface CategoryOption {
  idCategory: number;
  name: string;
}

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as
  | string
  | undefined;

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

async function uploadImageToCloudinary(file: File): Promise<string> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      "Configuration Cloudinary manquante (VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET).",
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", "solvhub/tips");

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    const message =
      (errBody as { error?: { message?: string } } | null)?.error?.message ||
      `Échec de l'envoi vers Cloudinary (HTTP ${response.status})`;
    throw new Error(message);
  }

  const data = (await response.json()) as { secure_url?: string; url?: string };
  const uploadedUrl = data.secure_url || data.url;
  if (!uploadedUrl) {
    throw new Error("Cloudinary n'a pas retourné d'URL d'image.");
  }

  return uploadedUrl;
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
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentUserId =
    (user as { idUsers?: number; id?: number } | null)?.idUsers ??
    (user as { idUsers?: number; id?: number } | null)?.id;

  const isAuthenticated = Boolean(user && currentUserId);

  useEffect(() => {
    document.title = isEditMode
      ? "Modifier un Truc & Astuce | SolvHub"
      : "Partager un Truc & Astuce | SolvHub";
  }, [isEditMode]);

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
            setMediaUrls(existing.mediaUrls ?? []);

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

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = "";

    if (selectedFiles.length === 0) return;
    setUploadError(null);

    const validFiles: File[] = [];
    for (const file of selectedFiles) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        setUploadError(
          `Format non pris en charge pour "${file.name}" (JPG, PNG, WEBP ou GIF uniquement).`,
        );
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setUploadError(`"${file.name}" dépasse la limite de 5 Mo.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploadingMedia(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of validFiles) {
        const url = await uploadImageToCloudinary(file);
        uploadedUrls.push(url);
      }
      setMediaUrls((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Impossible d'importer la photo sur Cloudinary.",
      );
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleRemoveMedia = (indexToRemove: number) => {
    setMediaUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAuthenticated || !currentUserId) {
      setError("Vous devez être connecté pour publier ou modifier un Truc & Astuce.");
      return;
    }

    if (isEditMode && !canEditExisting) {
      setError("Vous n'êtes pas autorisé à modifier ce Truc & Astuce.");
      return;
    }

    if (uploadingMedia) {
      setError("Veuillez patienter pendant l'envoi des photos vers Cloudinary.");
      return;
    }

    if (!title.trim() || !content.trim()) {
      setError("Le titre et le contenu du Truc & Astuce sont obligatoires.");
      return;
    }

    if (!categoryId) {
      setError("Veuillez sélectionner une catégorie.");
      return;
    }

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
      mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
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
            {isEditMode ? "Modifier le Truc & Astuce" : "Partager un Truc & Astuce"}
          </h1>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 text-sm px-4 py-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span className="font-medium">
            Connexion requise : connectez-vous pour publier un Truc & Astuce.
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
          Vous n'avez pas les droits nécessaires pour modifier ce Truc & Astuce.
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
            placeholder="En 1 ou 2 phrases, ce que permet ce Truc & Astuce..."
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
            placeholder="Retour d'expérience, diagnostic, points de vigilance, réglages..."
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

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Importer des photos (stockées sur Cloudinary, optionnel)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              disabled={uploadingMedia || !isAuthenticated}
              onChange={handleFilesSelected}
              className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border file:border-slate-200 file:text-xs file:font-bold file:bg-slate-50 file:text-slate-700 hover:file:bg-blue-50 hover:file:text-blue-700 hover:file:border-blue-200 file:cursor-pointer cursor-pointer"
            />
            <p className="text-xs text-slate-400">
              JPG, PNG, WEBP ou GIF — 5 Mo maximum par image. Aucun compte Cloudinary requis pour les membres.
            </p>

            {uploadingMedia && (
              <p className="text-xs font-semibold text-blue-600">
                Envoi des photos vers Cloudinary en cours...
              </p>
            )}

            {uploadError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-medium px-3.5 py-2.5 rounded-xl">
                {uploadError}
              </div>
            )}

            {mediaUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {mediaUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative group rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
                  >
                    <img
                      src={url}
                      alt={`Aperçu ${idx + 1}`}
                      className="w-full h-28 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(idx)}
                      className="mt-1 w-full py-1.5 text-xs font-bold text-red-600 bg-white border-t border-slate-200 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      Retirer
                    </button>
                  </div>
                ))}
              </div>
            )}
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
            disabled={
              submitting ||
              uploadingMedia ||
              !isAuthenticated ||
              (isEditMode && !canEditExisting)
            }
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors cursor-pointer"
          >
            {submitting
              ? "Enregistrement..."
              : isEditMode
                ? "Enregistrer les modifications"
                : "Publier le Truc & Astuce"}
          </button>
        </div>
      </form>
    </main>
  );
}