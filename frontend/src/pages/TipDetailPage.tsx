import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { deleteTip, getTipById, getTipBySlug } from "../api/tips";
import { checkTipHelpful, toggleTipHelpful } from "../api/tipsVote";
import { useAuth } from "../context/AuthContext";
import type { Tip } from "../types/tip";

const SITE_DOMAIN = "https://www.solvhub.fr";

function formatEquipmentLabel(tip: Tip): string | null {
  const eq = tip.equipment as
    | (Tip["equipment"] & {
        brand?: string;
        model?: string;
        year?: number | null;
        name?: string;
      })
    | null
    | undefined;

  if (!eq) return null;

  const parts = [eq.brand, eq.model].filter(Boolean).join(" ");
  if (parts) {
    return eq.year ? `${parts} (${eq.year})` : parts;
  }
  return eq.name ?? null;
}

function getYoutubeEmbedUrl(url?: string | null): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube.com/embed/${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "").trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      const parts = parsed.pathname.split("/");
      const embedIndex = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (embedIndex !== -1 && parts[embedIndex + 1]) {
        return `https://www.youtube.com/embed/${parts[embedIndex + 1]}`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

function formatDateFr(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function TipDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [tip, setTip] = useState<Tip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!slug) {
      setError("Trucs & Astuces introuvable");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadTip = async () => {
      setLoading(true);
      setError(null);
      try {
        const numericId = /^\d+$/.test(slug) ? Number(slug) : null;
        const data =
          numericId !== null ? await getTipById(numericId) : await getTipBySlug(slug);

        if (!cancelled) {
          if (data.slug && slug !== data.slug) {
            navigate(`/tips/${data.slug}`, { replace: true });
          }

          let hasVoted = false;
          if (user) {
            try {
              hasVoted = await checkTipHelpful(data.idTip);
            } catch {
              hasVoted = false;
            }
          }
          setTip({ ...data, helpfulByCurrentUser: hasVoted });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Impossible de charger ce Truc & Astuce");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadTip();

    return () => {
      cancelled = true;
    };
  }, [slug, user, navigate]);

  useEffect(() => {
    if (!isDeleteModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !actionLoading) {
        setIsDeleteModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDeleteModalOpen, actionLoading]);

  const currentUserId =
    (user as { idUsers?: number; id?: number } | null)?.idUsers ??
    (user as { idUsers?: number; id?: number } | null)?.id;

  const canModify =
    Boolean(tip) &&
    Boolean(user) &&
    (Boolean(isAdmin) ||
      (currentUserId !== undefined && tip?.authorId === currentUserId));

  const handleMarkHelpful = async () => {
    if (!tip) return;
    try {
      const result = await toggleTipHelpful(tip.idTip);
      setTip((prev) =>
        prev
          ? {
              ...prev,
              helpfulCount: result.helpfulCount,
              helpfulByCurrentUser: result.helpfulByCurrentUser,
            }
          : prev,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de marquer le truc & astuce comme utile");
    }
  };

  const handleConfirmDelete = async () => {
    if (!tip || actionLoading) return;

    setActionLoading(true);
    setError(null);
    try {
      await deleteTip(tip.idTip);
      setIsDeleteModalOpen(false);
      navigate("/tips");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible");
      setActionLoading(false);
      setIsDeleteModalOpen(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8 space-y-4">
        <div className="h-6 w-32 bg-slate-200 rounded-xl animate-pulse" />
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 animate-pulse">
          <div className="h-5 w-40 bg-slate-200 rounded-full" />
          <div className="h-8 w-3/4 bg-slate-200 rounded-xl" />
          <div className="h-24 w-full bg-slate-100 rounded-xl" />
        </div>
      </main>
    );
  }

  if (error && !tip) {
    return (
      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8 space-y-4">
        <button
          type="button"
          onClick={() => navigate("/tips")}
          className="text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
        >
          ← Retour aux Trucs & Astuces
        </button>
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-5 py-4 rounded-2xl">
          {error}
        </div>
      </main>
    );
  }

  if (!tip) return null;

  const equipmentLabel = formatEquipmentLabel(tip);
  const embedUrl = getYoutubeEmbedUrl(tip.youtubeUrl);
  const createdLabel = formatDateFr(tip.createdAt);
  const canonicalUrl = `${SITE_DOMAIN}/tips/${tip.slug}`;
  const seoTitle = `${
    equipmentLabel ? `${equipmentLabel} : ` : ""
  }${tip.title} | Trucs & Astuces - SolvHub`;
  const seoDescription =
    tip.summary?.trim() ||
    `${tip.content.trim().slice(0, 150)}... Découvrez cette astuce sur SolvHub.`;

  return (
    <>
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonicalUrl} />
        <link rel="canonical" href={canonicalUrl} />
      </Helmet>

      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/tips")}
            className="text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
          >
            ← Retour aux Trucs & Astuces
          </button>

          {canModify && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(`/tips/${tip.slug}/edit`)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Modifier
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setIsDeleteModalOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-4 py-3 rounded-2xl">
            {error}
          </div>
        )}

        <article className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-xs space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                <span>💡</span>
                <span>{tip.categoryName || "Truc & Astuce"}</span>
              </span>

              {equipmentLabel && (
                <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                  {equipmentLabel}
                </span>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
              {tip.title}
            </h1>

            {tip.summary?.trim() && (
              <p className="text-base font-medium text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-3">
                {tip.summary.trim()}
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 pt-5">
            <div className="text-sm md:text-base text-slate-800 whitespace-pre-line leading-relaxed">
              {tip.content}
            </div>
          </div>

          {tip.mediaUrls && tip.mediaUrls.length > 0 && (
            <div className="space-y-3 pt-2">
              <h2 className="text-sm font-bold text-slate-800">Photos & schémas</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {tip.mediaUrls.map((url, idx) => (
                  <a
                    key={`${url}-${idx}`}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50 hover:border-blue-300 transition-colors"
                  >
                    <img
                      src={url}
                      alt={`${tip.title} - média ${idx + 1}`}
                      className="w-full h-56 object-cover"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {embedUrl && (
            <div className="space-y-3 pt-2">
              <h2 className="text-sm font-bold text-slate-800">Vidéo explicative</h2>
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                <iframe
                  src={embedUrl}
                  title={tip.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-xs text-slate-500 space-y-0.5">
              <div>
                Partagé par{" "}
                <span className="font-bold text-slate-800">
                  {tip.authorUsername || "Membre"}
                </span>
                {tip.authorBadge && (
                  <span className="text-slate-500"> • {tip.authorBadge}</span>
                )}
              </div>
              {createdLabel && <div>Publié le {createdLabel}</div>}
            </div>

            <button
              type="button"
              onClick={handleMarkHelpful}
              className={
                tip.helpfulByCurrentUser
                  ? "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white border border-blue-600 hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
                  : "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
              }
            >
              <span>👍 Utile</span>
              <span>({tip.helpfulCount ?? 0})</span>
            </button>
          </div>
        </article>

        {/* MODALE DE CONFIRMATION DE SUPPRESSION */}
        {isDeleteModalOpen && (
          <div
            onClick={() => !actionLoading && setIsDeleteModalOpen(false)}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-5"
            >
              <div className="space-y-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600 border border-red-100">
                  Suppression définitive
                </span>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Supprimer ce Truc & Astuce ?
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Le Truc & Astuce <span className="font-semibold text-slate-800">« {tip.title} »</span> sera retirée définitivement. Cette action est irréversible.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
                >
                  {actionLoading ? "Suppression..." : "Oui, supprimer"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}