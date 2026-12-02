import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createTip, getTipBySlug, updateTip, uploadTipImage } from "../api/tips";
import { getCategories } from "../api/category.api";
import {
  findEquipmentByCriteria,
  getBrandsByCategory,
  getModelsByCategoryAndBrand,
} from "../api/equipment.api";
import { useAuth } from "../context/AuthContext";
import type { Category } from "../types/category";
import type { Equipment } from "../types/equipment";
import type { Tip, TipCreate } from "../types/tip";

const OTHER_VALUE = "__OTHER__";
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function TipFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const isEditMode = Boolean(slug);

  const [editingTip, setEditingTip] = useState<Tip | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number>(0);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");

  // Équipement : listes existantes + création si absent
  const [brands, setBrands] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);

  const [equipmentId, setEquipmentId] = useState<number | undefined>(undefined);
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [customBrand, setCustomBrand] = useState<string>("");
  const [isNewBrand, setIsNewBrand] = useState<boolean>(false);

  const [selectedModel, setSelectedModel] = useState<string>("");
  const [customModel, setCustomModel] = useState<string>("");
  const [isNewModel, setIsNewModel] = useState<boolean>(false);

  const [equipmentYear, setEquipmentYear] = useState<string>("");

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

  // 1. Chargement initial : catégories + astuce si édition
  useEffect(() => {
    let cancelled = false;

    const loadInitialData = async () => {
      setLoadingInitial(true);
      setError(null);
      try {
        const fetchedCategories = await getCategories().catch(() => []);
        if (!cancelled) {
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

            const eq: Equipment | null | undefined = existing.equipment;
            if (eq?.idEquipment) setEquipmentId(eq.idEquipment);
            if (eq?.brand) {
              setSelectedBrand(eq.brand);
              setCustomBrand(eq.brand);
            }
            if (eq?.model) {
              setSelectedModel(eq.model);
              setCustomModel(eq.model);
            }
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

  // 2. Marques existantes pour la catégorie choisie
  useEffect(() => {
    if (!categoryId) {
      setBrands([]);
      setModels([]);
      return;
    }

    let cancelled = false;
    getBrandsByCategory(categoryId)
      .then((list) => {
        if (!cancelled) setBrands(list);
      })
      .catch(() => {
        if (!cancelled) setBrands([]);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  const activeBrandValue = isNewBrand ? customBrand.trim() : selectedBrand.trim();

  // 3. Modèles existants pour la catégorie + la marque choisie
  useEffect(() => {
    if (!categoryId || !activeBrandValue || isNewBrand) {
      setModels([]);
      return;
    }

    let cancelled = false;
    getModelsByCategoryAndBrand(categoryId, activeBrandValue)
      .then((list) => {
        if (!cancelled) setModels(list);
      })
      .catch(() => {
        if (!cancelled) setModels([]);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId, activeBrandValue, isNewBrand]);

  // 4. Si marque existante + modèle existant sélectionnés, récupérer l'équipement en base
  useEffect(() => {
    const cleanBrand = selectedBrand.trim();
    const cleanModel = selectedModel.trim();

    if (!categoryId || isNewBrand || isNewModel || !cleanBrand || !cleanModel) {
      return;
    }

    let cancelled = false;
    findEquipmentByCriteria(categoryId, cleanBrand, cleanModel)
      .then((match) => {
        if (!cancelled && match?.idEquipment) {
          setEquipmentId(match.idEquipment);
        }
      })
      .catch(() => {
        // Si non trouvé, le backend créera l'équipement via marque/modèle
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId, selectedBrand, selectedModel, isNewBrand, isNewModel]);

  const handleCategoryChange = (newCatId: number) => {
    setCategoryId(newCatId);
    setEquipmentId(undefined);
    setSelectedBrand("");
    setCustomBrand("");
    setIsNewBrand(false);
    setSelectedModel("");
    setCustomModel("");
    setIsNewModel(false);
    setEquipmentYear("");
  };

  const handleBrandSelectChange = (val: string) => {
    setEquipmentId(undefined);
    setSelectedModel("");
    setCustomModel("");
    setIsNewModel(false);

    if (val === OTHER_VALUE) {
      setIsNewBrand(true);
      setSelectedBrand("");
      setIsNewModel(true);
    } else {
      setIsNewBrand(false);
      setSelectedBrand(val);
      setCustomBrand("");
    }
  };

  const handleModelSelectChange = (val: string) => {
    setEquipmentId(undefined);
    if (val === OTHER_VALUE) {
      setIsNewModel(true);
      setSelectedModel("");
    } else {
      setIsNewModel(false);
      setSelectedModel(val);
      setCustomModel("");
    }
  };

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
          `Format non pris en charge pour "${file.name}" (JPG, PNG, WEBP ou GIF uniquement).`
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
        const url = await uploadTipImage(file);
        uploadedUrls.push(url);
      }
      setMediaUrls((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Impossible d'importer la photo sur Cloudinary."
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

    const finalBrand = (isNewBrand ? customBrand : selectedBrand).trim();
    const finalModel = (isNewModel || isNewBrand ? customModel : selectedModel).trim();

    if ((finalBrand && !finalModel) || (!finalBrand && finalModel)) {
      setError("Veuillez renseigner à la fois la marque et le modèle, ou laisser les deux vides.");
      return;
    }

    const parsedYear = equipmentYear.trim() ? Number(equipmentYear.trim()) : undefined;
    const hasBrandAndModel = Boolean(finalBrand && finalModel);
    const usingExistingById = Boolean(equipmentId && !isNewBrand && !isNewModel);

    const payload: TipCreate = {
      title: title.trim(),
      summary: summary.trim() || undefined,
      content: content.trim(),
      categoryId,
      userId: isEditMode ? (editingTip?.authorId ?? currentUserId) : currentUserId,
      equipmentId: usingExistingById ? equipmentId : undefined,
      equipmentBrand: !usingExistingById && hasBrandAndModel ? finalBrand : undefined,
      equipmentModel: !usingExistingById && hasBrandAndModel ? finalModel : undefined,
      equipmentYear:
        hasBrandAndModel && parsedYear && !Number.isNaN(parsedYear) ? parsedYear : undefined,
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
              onChange={(e) => handleCategoryChange(Number(e.target.value))}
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
              onChange={(e) => handleCategoryChange(Number(e.target.value))}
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            {/* MARQUE */}
            <div className="space-y-2">
              <select
                value={isNewBrand ? OTHER_VALUE : selectedBrand}
                onChange={(e) => handleBrandSelectChange(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
              >
                <option value="">-- Choisir une marque --</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
                <option value={OTHER_VALUE}>+ Autre (Créer une marque)</option>
              </select>

              {isNewBrand && (
                <input
                  type="text"
                  value={customBrand}
                  onChange={(e) => setCustomBrand(e.target.value)}
                  placeholder="Marque (ex: Volkswagen)"
                  className="w-full px-3.5 py-2 bg-white border border-blue-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500"
                />
              )}
            </div>

            {/* MODÈLE */}
            <div className="space-y-2">
              <select
                value={isNewModel || isNewBrand ? OTHER_VALUE : selectedModel}
                disabled={!isNewBrand && !selectedBrand}
                onChange={(e) => handleModelSelectChange(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 disabled:opacity-50 focus:outline-none focus:border-blue-500 focus:bg-white"
              >
                <option value="">-- Choisir un modèle --</option>
                {models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value={OTHER_VALUE}>+ Autre (Créer un modèle)</option>
              </select>

              {(isNewModel || isNewBrand) && (
                <input
                  type="text"
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  placeholder="Modèle (ex: Golf 7)"
                  className="w-full px-3.5 py-2 bg-white border border-blue-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500"
                />
              )}
            </div>

            {/* ANNÉE */}
            <div>
              <input
                type="number"
                value={equipmentYear}
                onChange={(e) => setEquipmentYear(e.target.value)}
                placeholder="Année (ex: 2016)"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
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