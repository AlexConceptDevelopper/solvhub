import RecentProblems from "../components/RecentProblems";
import TipCard from "../components/TipCard";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import type { Category } from "../types/category";
import type { Tip } from "../types/tip";
import { getCategoriesWithCount } from "../api/category.api";
import { getAllPublishedTips, markTipAsHelpful } from "../api/tips";
import { useEffect, useState, type FormEvent } from "react";
import useAsync from "../hooks/useAsync";
import { getCategoryUrl } from "../utils/slug";

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const [categories, setCategories] = useState<Category[]>([]);
  const [latestTips, setLatestTips] = useState<Tip[]>([]);
  const { execute } = useAsync<Category[]>();

  useEffect(() => {
    const loadCategories = async () => {
      const data = await execute(() => getCategoriesWithCount());
      if (data) {
        const sorted = [...data].sort(
          (a, b) => b.problemCount - a.problemCount,
        );
        setCategories(sorted);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadLatestTips = async () => {
      try {
        const tips = await getAllPublishedTips();
        if (!cancelled && Array.isArray(tips)) {
          setLatestTips(tips.slice(0, 3));
        }
      } catch {
        // Silencieux sur la home si aucune astuce ou erreur réseau passagère
      }
    };

    loadLatestTips();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/problems?search=${encodeURIComponent(searchQuery)}`);
  };

  const handleMarkTipHelpful = async (idTip: number) => {
    try {
      const updated = await markTipAsHelpful(idTip);
      setLatestTips((prev) =>
        prev.map((item) => (item.idTip === idTip ? updated : item)),
      );
    } catch {
      // Ignoré silencieusement sur la home
    }
  };

  const currentUrl = window.location.href;

  return (
    <>
      <Helmet>
        <title>SolvHub | Plateforme d'entraide, de diagnostic et de résolution de pannes</title>
        <meta
          name="description"
          content="Rejoignez la communauté SolvHub pour diagnostiquer et résoudre vos pannes mécaniques, problèmes informatiques et défis techniques du quotidien."
        />
        <meta property="og:title" content="SolvHub | Plateforme d'entraide & diagnostic de pannes" />
        <meta
          property="og:description"
          content="Trouvez des guides de réparation, partagez vos tutoriels et résolvez tous vos problèmes techniques sur SolvHub."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={currentUrl} />
        <link rel="canonical" href={currentUrl} />
      </Helmet>

      <div className="max-w-6xl px-4 md:px-6 mx-auto space-y-16 mt-6 mb-16">
        {/* HERO SECTION AVEC RECHERCHE */}
        <section
          className="
            relative
            overflow-visible
            rounded-3xl
            bg-linear-to-b
            from-slate-50
            to-white
            text-slate-900
            p-8
            md:p-16
            shadow-sm
            border
            border-slate-200
          "
        >
          <div className="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative max-w-3xl z-10">
            <span
              className="
                inline-flex
                items-center
                gap-2
                px-3
                py-1
                rounded-full
                bg-blue-50
                border
                border-blue-200
                text-blue-700
                text-xs
                font-semibold
                uppercase
                tracking-wider
                mb-6
              "
            >
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              Entraide & Resolution de Pannes
            </span>

            <h1
              className="
                text-4xl
                md:text-6xl
                font-black
                tracking-tight
                leading-tight
                text-slate-900
              "
            >
              Des solutions pour <br />
              chaque{" "}
              <span className="bg-linear-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                panne technique
              </span>
              .
            </h1>

            <p
              className="
                mt-6
                text-slate-600
                text-base
                md:text-lg
                leading-relaxed
                max-w-xl
              "
            >
              Trouvez un diagnostic rapide, partagez vos trucs & astuces de réparation et résolvez vos problèmes de mécanique, d'informatique et de bricolage avec la communauté{" "}
              <span className="text-slate-900 font-semibold">SolvHub</span>.
            </p>

            <form onSubmit={handleSearch} className="mt-8 flex flex-col sm:flex-row items-center gap-3 max-w-xl">
              <div className="relative w-full">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  🔍
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher par mot-clé (ex: voyant moteur, écran noir, freins)..."
                  className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-slate-800 placeholder-slate-400 text-sm font-medium shadow-xs focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto bg-blue-600 text-white px-6 py-3.5 rounded-2xl font-bold text-sm shadow-md shadow-blue-600/20 hover:bg-blue-700 hover:shadow-lg transition-all duration-200 cursor-pointer shrink-0"
              >
                Rechercher
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4 mt-6">
              <Link
                to="/problems"
                className="text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
              >
                Ou parcourir tous les problèmes →
              </Link>

              <span className="text-slate-300">•</span>

              <Link
                to="/problem/create"
                state={{ returnTo: "/", returnLabel: "Retour à l'accueil" }}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                + Poser un problème
              </Link>

              <span className="text-slate-300">•</span>

              <Link
                to="/tips"
                className="text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
              >
                Découvrir les trucs & astuces
              </Link>
            </div>
          </div>
        </section>

        {/* BLOC VISUEL : COMMENT ÇA MARCHE ? (Boost d'UX + Sémantique SEO) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-start space-y-3">
            <span className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 text-xl font-black flex items-center justify-center">
              1
            </span>
            <h3 className="text-lg font-bold text-slate-900">Décrivez la panne</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Indiquez la marque, le modèle et les symptômes précis de votre problème matériel, auto ou informatique.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-start space-y-3">
            <span className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 text-xl font-black flex items-center justify-center">
              2
            </span>
            <h3 className="text-lg font-bold text-slate-900">Comparez les diagnostics</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Consultez les étapes de résolution proposées et validées par les membres de la communauté.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-start space-y-3">
            <span className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 text-xl font-black flex items-center justify-center">
              3
            </span>
            <h3 className="text-lg font-bold text-slate-900">Réparez & Votez</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Appliquez la solution, donnez votre retour d'expérience et aidez les prochains utilisateurs en détresse.
            </p>
          </div>
        </section>

        {/* SECTION DES DERNIERS PROBLÈMES */}
        <section
          className="
            bg-slate-50/80
            border
            border-slate-100
            rounded-3xl
            p-6
            md:p-10
            shadow-sm
          "
        >
          <RecentProblems returnTo="/" returnLabel="Retour à l'accueil" />

          <div className="flex justify-center mt-10">
            <Link
              to="/problems"
              className="
                text-sm
                font-bold
                text-slate-700
                hover:text-blue-600
                flex
                items-center
                gap-1.5
                group
                cursor-pointer
                bg-white
                border
                border-slate-200
                px-5
                py-2.5
                rounded-xl
                shadow-xs
                hover:border-blue-200
                hover:bg-blue-50/20
                hover:shadow-sm
                transition-all
              "
            >
              Voir tous les problèmes{" "}
              <span className="transform group-hover:translate-x-1 transition-transform">
                →
              </span>
            </Link>
          </div>
        </section>

        {/* NOUVEAU PILIER : DERNIÈRES ASTUCES & BONS RÉFLEXES */}
        {latestTips.length > 0 && (
          <section
            className="
              bg-slate-50/80
              border
              border-slate-100
              rounded-3xl
              p-6
              md:p-10
              shadow-sm
            "
          >
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
              <div className="max-w-xl">
                <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                  Nouveau • Prévention & Raccourcis
                </span>
                <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 mt-3">
                  Derniers trucs & astuces partagés
                </h2>
                <p className="text-slate-500 text-sm md:text-base mt-2">
                  Conseils pratiques et retours terrain pour éviter les pannes et gagner du temps.
                </p>
              </div>

              <Link
                to="/tips/new"
                className="text-xs font-bold text-blue-600 hover:underline shrink-0"
              >
                + Partager un truc & astuce
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestTips.map((tip) => (
                <TipCard
                  key={tip.idTip}
                  tip={tip}
                  onSelect={(selected) => navigate(`/tips/${selected.slug}`)}
                  onMarkHelpful={handleMarkTipHelpful}
                />
              ))}
            </div>

            <div className="flex justify-center mt-10">
              <Link
                to="/tips"
                className="
                  text-sm
                  font-bold
                  text-slate-700
                  hover:text-blue-600
                  flex
                  items-center
                  gap-1.5
                  group
                  cursor-pointer
                  bg-white
                  border
                  border-slate-200
                  px-5
                  py-2.5
                  rounded-xl
                  shadow-xs
                  hover:border-blue-200
                  hover:bg-blue-50/20
                  hover:shadow-sm
                  transition-all
                "
              >
                Tous les trucs & astuces{" "}
                <span className="transform group-hover:translate-x-1 transition-transform">
                  →
                </span>
              </Link>
            </div>
          </section>
        )}

        {/* CATEGORIES POPULAIRES */}
        <section
          className="
            bg-slate-50/80
            border
            border-slate-100
            rounded-3xl
            p-6
            md:p-10
            shadow-sm
          "
        >
          <div className="max-w-xl mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
              Exploration
            </span>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 mt-3">
              Catégories populaires
            </h2>
            <p className="text-slate-500 text-sm md:text-base mt-2">
              Naviguez par thématique pour cibler les solutions de la communauté.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {categories.slice(0, 6).map((category) => (
              <Link
                key={category.idCategory}
                to={getCategoryUrl(category)}
                state={{ returnTo: "/", returnLabel: "Retour à l'accueil" }}
                className="
                  group
                  relative
                  bg-white
                  rounded-2xl
                  p-8
                  border
                  border-slate-200
                  hover:border-blue-300
                  hover:-translate-y-1.5
                  transition-all
                  duration-300
                  cursor-pointer
                  flex
                  flex-col
                  items-center
                  justify-center
                  text-center
                  overflow-hidden
                  shadow-sm
                  hover:shadow-[0_0_25px_rgba(59,130,246,0.12)]
                "
              >
                <div className="absolute inset-0 bg-linear-to-b from-blue-500/0 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                <div
                  className="
                    text-3xl
                    w-16
                    h-16
                    rounded-2xl
                    bg-blue-50
                    border
                    border-blue-100
                    group-hover:border-blue-300
                    group-hover:scale-110
                    flex
                    items-center
                    justify-center
                    transition-all
                    duration-300
                  "
                >
                  {category.icon}
                </div>

                <h3 className="text-lg font-bold tracking-tight mt-5 text-slate-900 group-hover:text-blue-600 transition-colors">
                  {category.name}
                </h3>

                <span
                  className="
                    mt-4
                    inline-flex
                    items-center
                    px-3
                    py-1
                    rounded-full
                    bg-slate-100
                    border
                    border-slate-200
                    text-slate-500
                    text-xs
                    font-bold
                    group-hover:bg-blue-50
                    group-hover:text-blue-600
                    group-hover:border-blue-200
                    transition-all
                    duration-300
                  "
                >
                  {category.problemCount} problème
                  {category.problemCount > 1 ? "s" : ""}
                </span>
              </Link>
            ))}
          </div>

          {categories.length > 6 && (
            <div className="flex justify-center mt-10">
              <Link
                to="/categories"
                className="
                  text-sm
                  font-bold
                  text-slate-700
                  hover:text-blue-600
                  flex
                  items-center
                  gap-1.5
                  group
                  cursor-pointer
                  bg-white
                  border
                  border-slate-200
                  px-5
                  py-2.5
                  rounded-xl
                  shadow-xs
                  hover:border-blue-200
                  hover:bg-blue-50/20
                  hover:shadow-sm
                  transition-all
                "
              >
                Toutes les catégories{" "}
                <span className="transform group-hover:translate-x-1 transition-transform">
                  →
                </span>
              </Link>
            </div>
          )}
        </section>

        {/* NOUVEAU BLOC ÉDITORIAL SEO : LE MONSTRE DE MOTS-CLÉS GOOGLE */}
        <section className="bg-slate-900 text-white rounded-3xl p-8 md:p-12 space-y-8 shadow-xl">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-400 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              Centre d'expertise & Entraide
            </span>
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              Pourquoi utiliser SolvHub pour vos dépannages ?
            </h2>
            <p className="text-slate-400 text-sm md:text-base leading-relaxed">
              SolvHub est la plateforme collaborative pensée pour centraliser les diagnostics d'erreurs, les voyants de pannes et les guides de réparation étape par étape.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-800">
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-blue-400 flex items-center gap-2">
                🚗 Pannes Automobiles
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Diagnostics de voyants moteur, bruits mécaniques, dysfonctionnements électroniques et pannes courantes classés par marque et modèle de véhicule.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-indigo-400 flex items-center gap-2">
                💻 Hardware & Informatique
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Résolution de bugs logiciels, pannes d'écran, soucis de composants informatiques, systèmes d'exploitation et configuration réseau.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-emerald-400 flex items-center gap-2">
                🛠️ Maison & Bricolage
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Guides Pratiques pour réparer l'électroménager, les outils de jardinage, les vélos et résoudre les tracas techniques du quotidien.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}