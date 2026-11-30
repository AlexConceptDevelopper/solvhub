import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";

import { getProblemById, getProblemBySlug } from "../api/problem.api";
import { getSolutionsByProblem } from "../api/solution.api";

import SolutionCard from "../components/SolutionCard";

import type { Problem } from "../types/problem";
import type { Solution } from "../types/solution";

import useAsync from "../hooks/useAsync";
import ErrorMessage from "../components/ErrorMessage";
import BackButton from "../components/BackButton";
import PrimaryButton from "../components/PrimaryButton";
import LoadingState from "../components/LoadingState";
import { getProblemUrl } from "../utils/slug";
import SimilarProblemsBlock from "../components/SimilarProblemsBlock";

const SITE_DOMAIN = "https://www.solvhub.fr";

export default function ProblemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [problem, setProblem] = useState<Problem | null>(null);
  const [solutions, setSolutions] = useState<Solution[]>([]);

  const {
    loading: loadingProblem,
    error: errorProblem,
    execute: executeProblem,
  } = useAsync<Problem | null>();

  const {
    loading: loadingSolutions,
    error: errorSolutions,
    execute: executeSolutions,
  } = useAsync<Solution[]>();

  const state = location.state as {
    returnTo?: string;
    returnLabel?: string;
  } | null;
  const backTo = state?.returnTo ?? -1;
  const backLabel = state?.returnLabel ?? "Retour";

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      const isNumeric = /^\d+$/.test(id);
      const problemData = await executeProblem(() =>
        isNumeric ? getProblemById(Number(id)) : getProblemBySlug(id),
      );

      if (problemData) {
        setProblem(problemData);

        if (problemData.slug && id !== problemData.slug) {
          navigate(getProblemUrl(problemData), { replace: true });
        }

        const solutionsData = await executeSolutions(() =>
          getSolutionsByProblem(problemData.idProblem),
        );
        if (solutionsData) {
          setSolutions(solutionsData);
        }
      } else {
        setProblem(null);
        setSolutions([]);
      }
    };

    load();
  }, [id]);

 useEffect(() => {
    if (!problem) return;

    const canonicalProblemUrl = `${SITE_DOMAIN}${getProblemUrl(problem)}`;

    const structuredData = {
      "@context": "https://schema.org",
      "@type": "QAPage",
      mainEntity: {
        "@type": "Question",
        name: problem.title,
        text: problem.description,
        answerCount: solutions.length,
        datePublished: problem.createdAt
          ? new Date(problem.createdAt).toISOString()
          : undefined,
        author: {
          "@type": "Person",
          name: problem.user?.username || "Communauté SolvHub",
          url: SITE_DOMAIN,
        },
        suggestedAnswer: solutions.map((s) => ({
          "@type": "Answer",
          name: s.title,
          text: s.steps,
          url: `${canonicalProblemUrl}#solution-${s.idSolution}`,
          datePublished: s.createdAt
            ? new Date(s.createdAt).toISOString()
            : undefined,
          upvoteCount: s.score ?? 0,
          author: {
            "@type": "Person",
            name: s.user?.username || "Communauté SolvHub",
            url: SITE_DOMAIN,
          },
        })),
      },
    };

    let scriptTag = document.getElementById(
      "structured-data-qa",
    ) as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement("script");
      scriptTag.id = "structured-data-qa";
      scriptTag.type = "application/ld+json";
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(structuredData);

    return () => {
      scriptTag?.remove();
    };
  }, [problem, solutions]);

  if (loadingProblem) {
    return <LoadingState label="Chargement du problème..." />;
  }

  if (errorProblem) {
    return (
      <div className="max-w-5xl mx-auto px-4 mt-6">
        <ErrorMessage
          message={errorProblem}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="max-w-5xl mx-auto text-center py-16 bg-white rounded-2xl border border-slate-200 shadow-xs px-6 mt-6">
        <span className="text-3xl block mb-3">🔍</span>

        <p className="text-slate-700 font-semibold text-lg">
          Le problème demandé est introuvable ou n'existe pas.
        </p>

        <p className="text-slate-500 text-sm mt-1">
          L'identifiant dans l'URL est peut-être incorrect ou la fiche a été
          supprimée.
        </p>

        <button
          onClick={() => navigate(-1)}
          className="
            mt-6 
            inline-flex 
            bg-slate-900 
            text-white 
            hover:bg-slate-800 
            px-5 
            py-2.5 
            rounded-xl 
            font-bold 
            text-sm 
            shadow-sm
            hover:-translate-y-0.5
            transition-all 
            cursor-pointer
          "
        >
          Retourner à la page précédente
        </button>
      </div>
    );
  }

  const canonicalUrl = `${SITE_DOMAIN}${getProblemUrl(problem)}`;

  const equipmentSummary = problem.equipment
    ? [
        problem.equipment.brand,
        problem.equipment.model,
        problem.equipment.year,
      ]
        .filter(Boolean)
        .join(" ")
    : "";

  const generateProblemSeoTitle = () => {
    if (!problem) return "Problème technique | SolvHub";
    let prefix = "";
    if (problem.equipment?.brand && problem.equipment?.model) {
      prefix = `${problem.equipment.brand} ${problem.equipment.model}${
        problem.equipment.year ? ` (${problem.equipment.year})` : ""
      } : `;
    } else if (problem.category?.name) {
      prefix = `[${problem.category.name}] `;
    }
    return `${prefix}${problem.title} : Cause et Solution | SolvHub`;
  };

  const generateProblemSeoDescription = () => {
    if (!problem) return "Consultez ce problème technique sur SolvHub.";
    const cleanDesc = problem.description ? problem.description.trim() : "";
    if (cleanDesc.length > 0) {
      return `Problème : ${cleanDesc.slice(0, 140)}... Découvrez les solutions de la communauté.`;
    }
    return `Consultez les étapes de résolution pour : ${problem.title} sur SolvHub.`;
  };

  return (
    <>
      <Helmet>
        <title>{generateProblemSeoTitle()}</title>
        <meta name="description" content={generateProblemSeoDescription()} />
        <meta property="og:title" content={generateProblemSeoTitle()} />
        <meta
          property="og:description"
          content={generateProblemSeoDescription()}
        />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonicalUrl} />
        <link rel="canonical" href={canonicalUrl} />
      </Helmet>

      <div className="max-w-6xl px-4 md:px-6 mx-auto mt-6 space-y-12">
        <article className="relative bg-white rounded-xl p-5 md:p-8 z-10 space-y-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md">
              <span>{problem.category?.icon || "❓"}</span>
              <span>{problem.category?.name || "Sans catégorie"}</span>
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 wrap-break-word flex-1">
                {problem.title}
              </h1>
              <div className="self-start sm:self-auto">
                <BackButton to={backTo} label={backLabel} />
              </div>
            </div>

            {problem.createdAt && (
              <p className="text-xs text-slate-500">
                Publié le{" "}
                {new Date(problem.createdAt).toLocaleDateString("fr-FR")}
              </p>
            )}
          </div>

          {equipmentSummary && (
            <div className="flex items-center gap-4 bg-slate-900 text-white px-5 py-4 rounded-xl shadow-md">
              <span className="text-2xl bg-slate-800 p-2.5 rounded-lg">
                {problem.category?.icon || "🔧"}
              </span>
              <div>
                <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                  {problem.category?.name
                    ? `${problem.category.name} concerné(e)`
                    : "Équipement concerné"}
                </div>
                <div className="text-lg md:text-xl font-extrabold tracking-wide">
                  {problem.equipment?.brand}{" "}
                  <span className="text-blue-400">
                    {problem.equipment?.model}
                  </span>
                  {problem.equipment?.year ? (
                    <span className="text-slate-300 font-semibold ml-2">
                      ({problem.equipment.year})
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          )}

          <div className="h-px bg-linear-to-r from-slate-200 via-slate-300 to-transparent w-full" />

          <div
            className="
              text-slate-700 
              text-sm 
              md:text-base 
              leading-relaxed 
              space-y-4 
              whitespace-pre-wrap 
              wrap-break-word 
              pt-2
              font-normal
            "
          >
            {problem.description}
          </div>

          <div className="pt-6 flex justify-start">
            <PrimaryButton
              onClick={() =>
                navigate(`/problem/${problem.idProblem}/create-solution`)
              }
            >
              Proposer une solution
            </PrimaryButton>
          </div>
        </article>

        <section className="space-y-6 pt-10 border-t border-slate-200">
          <div className="flex bg-white rounded-xl p-5 justify-between items-baseline gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-black tracking-tight text-slate-900">
                Solutions proposées
              </h2>
              <p className="text-slate-500 text-xs md:text-sm mt-1">
                Consultez ou comparez les correctifs apportés par les autres
                développeurs.
              </p>
            </div>

            <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200 shadow-xs shrink-0">
              {solutions.length}{" "}
              {solutions.length > 1 ? "solutions" : "solution"}
            </span>
          </div>

          {loadingSolutions && (
            <LoadingState label="Chargement des pistes de résolution..." />
          )}

          {errorSolutions && (
            <ErrorMessage
              message={errorSolutions}
              onRetry={() => window.location.reload()}
            />
          )}

          {!loadingSolutions && solutions.length === 0 && (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 py-16 text-center shadow-xs">
              <span className="text-2xl block mb-2">💡</span>
              <p className="text-slate-700 text-sm font-medium">
                Aucune solution n'a encore été indexée.
              </p>
              <p className="text-slate-500 text-xs mt-1">
                Votre expérience sur ce problème peut aider quelqu'un.
              </p>
            </div>
          )}

          <div className="space-y-4">
            {solutions.map((solution) => (
              <SolutionCard
                key={solution.idSolution}
                solution={solution}
                originTo={backTo}
                originLabel={backLabel}
              />
            ))}
          </div>
        </section>

        {problem && (
          <SimilarProblemsBlock
            currentProblemId={problem.idProblem}
            title={problem.title}
          />
        )}
      </div>
    </>
  );
}