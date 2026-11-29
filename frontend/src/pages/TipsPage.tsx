import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import TipCard from "../components/TipCard";
import { getAllPublishedTips } from "../api/tips";
import { toggleTipHelpful } from "../api/tipsVote";
import type { Tip } from "../types/tip";

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(
        dp[j] + 1,
        dp[j - 1] + 1,
        prev + cost,
      );
      prev = temp;
    }
  }

  return dp[n];
}

function getTipHaystack(tip: Tip): string {
  const eq = tip.equipment as
    | (Tip["equipment"] & {
        brand?: string;
        model?: string;
        year?: number | null;
        name?: string;
      })
    | null
    | undefined;

  return normalizeText(
    [
      tip.title,
      tip.summary,
      tip.content,
      tip.categoryName,
      tip.authorUsername,
      eq?.brand,
      eq?.model,
      eq?.year ? String(eq.year) : "",
      eq?.name,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

function matchesTipQueryWithTolerance(tip: Tip, rawQuery: string): boolean {
  const cleanedQuery = normalizeText(rawQuery.trim());
  if (!cleanedQuery) return true;

  const haystack = getTipHaystack(tip);
  if (haystack.includes(cleanedQuery)) return true;

  const queryWords = cleanedQuery.split(/\s+/).filter(Boolean);
  const haystackWords = haystack.match(/[a-z0-9]{3,}/g) ?? [];

  return queryWords.every((qWord) => {
    if (haystack.includes(qWord)) return true;
    if (qWord.length < 4) return false;

    const maxErrors = qWord.length >= 7 ? 2 : 1;
    return haystackWords.some((hWord) => {
      if (Math.abs(hWord.length - qWord.length) > maxErrors) return false;
      return levenshteinDistance(qWord, hWord) <= maxErrors;
    });
  });
}

function findClosestSuggestions(tips: Tip[], rawQuery: string): string[] {
  const q = normalizeText(rawQuery.trim());
  if (q.length < 3) return [];

  const candidates = new Set<string>();
  for (const tip of tips) {
    const eq = tip.equipment as
      | (Tip["equipment"] & { brand?: string; model?: string; name?: string })
      | null
      | undefined;

    for (const item of [tip.categoryName, eq?.brand, eq?.model, eq?.name]) {
      if (item && item.trim().length >= 3) {
        candidates.add(item.trim());
      }
    }

    const titleWords = (tip.title ?? "").match(/[A-Za-zÀ-ÿ0-9]{4,}/g) ?? [];
    for (const w of titleWords) {
      candidates.add(w);
    }
  }

  const maxAllowed = Math.max(2, Math.ceil(q.length * 0.5));

  return Array.from(candidates)
    .map((candidate) => ({
      candidate,
      dist: levenshteinDistance(q, normalizeText(candidate)),
    }))
    .filter((entry) => entry.dist > 0 && entry.dist <= maxAllowed)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3)
    .map((entry) => entry.candidate);
}

export default function TipsPage() {
  const navigate = useNavigate();
  const [tips, setTips] = useState<Tip[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [sortByHelpful, setSortByHelpful] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title =
      "Trucs & Astuces – Réparation, Entretien & Dépannage | SolvHub";
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchTips = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getAllPublishedTips({ sortByHelpful });
        if (!cancelled) {
          setTips(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Impossible de charger les Trucs & Astuces",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchTips();

    return () => {
      cancelled = true;
    };
  }, [sortByHelpful]);

  const filteredTips = useMemo(() => {
    return tips.filter((tip) => matchesTipQueryWithTolerance(tip, searchInput));
  }, [tips, searchInput]);

  const suggestions = useMemo(() => {
    if (filteredTips.length > 0 || !searchInput.trim()) return [];
    return findClosestSuggestions(tips, searchInput);
  }, [tips, filteredTips.length, searchInput]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchInput((prev) => prev.trim());
  };

  const handleResetSearch = () => {
    setSearchInput("");
  };

  const handleMarkHelpful = async (idTip: number) => {
    try {
      const result = await toggleTipHelpful(idTip);
      setTips((prev) =>
        prev.map((item) =>
          item.idTip === idTip
            ? {
                ...item,
                helpfulCount: result.helpfulCount,
                helpfulByCurrentUser: result.helpfulByCurrentUser,
              }
            : item,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Action impossible pour le moment",
      );
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
            Trucs & Astuces
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Retours terrain, réglages rapides et bonnes pratiques partagés par la
            communauté.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/tips/new")}
          className="bg-blue-600 text-white text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-blue-700 shadow-sm transition-colors shrink-0 cursor-pointer"
        >
          + Partager un Truc & Astuce
        </button>
      </div>

      {/* BARRE DE RECHERCHE & TRI */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 flex-1"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Rechercher un Truc & Astuce, un modèle, un symptôme..."
              className="w-full px-3.5 py-2 pr-16 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Effacer
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors shrink-0 cursor-pointer"
          >
            Rechercher
          </button>
        </form>

        <button
          type="button"
          onClick={() => setSortByHelpful((prev) => !prev)}
          className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors shrink-0 cursor-pointer ${
            sortByHelpful
              ? "bg-blue-50 text-blue-700 border-blue-200"
              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
          }`}
        >
          {sortByHelpful ? "Tri : Plus utiles" : "Tri : Plus récentes"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-4 py-3 rounded-2xl">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-48 bg-white border border-slate-200 rounded-2xl p-5 animate-pulse"
            />
          ))}
        </div>
      ) : filteredTips.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-bold text-slate-800">
            Aucun Truc & Astuce trouvé
          </p>
          <p className="text-sm text-slate-500">
            Essaie un autre mot-clé ou sois le premier à en publier un.
          </p>

          {suggestions.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <span className="text-xs text-slate-500">Essayez plutôt :</span>
              {suggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => setSearchInput(sug)}
                  className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-100 transition-colors cursor-pointer"
                >
                  {sug}
                </button>
              ))}
            </div>
          )}

          {searchInput.trim() && (
            <div>
              <button
                type="button"
                onClick={handleResetSearch}
                className="text-blue-600 font-semibold hover:underline cursor-pointer text-sm"
              >
                Réinitialiser la recherche
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTips.map((tip) => (
            <TipCard
              key={tip.idTip}
              tip={tip}
              onSelect={(selected) => navigate(`/tips/${selected.slug}`)}
              onMarkHelpful={handleMarkHelpful}
            />
          ))}
        </div>
      )}
    </main>
  );
}