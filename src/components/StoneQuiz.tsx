import { useMemo, useState } from "react";

type Card = {
  slug: string;
  name: string;
  priceText: string;
  img: string;
  plainDescription?: string;
};

type StoneKey = "pearl" | "agate" | "jasper" | "aventurine";

const STONES: Record<StoneKey, { name: string; title: string; blurb: string }> = {
  pearl: {
    name: "Freshwater Pearl",
    title: "The Serene Soul",
    blurb:
      "Calm, classic and quietly confident. Pearls suit you — timeless, luminous and effortless to wear every day.",
  },
  agate: {
    name: "Agate",
    title: "The Grounded Balancer",
    blurb:
      "Steady and harmonious, you bring balance wherever you go. Banded agate mirrors your calm, protective nature.",
  },
  jasper: {
    name: "Jasper",
    title: "The Nurturer",
    blurb:
      "Warm, strong and down-to-earth. Earthy jasper matches your grounding presence and quiet strength.",
  },
  aventurine: {
    name: "Aventurine",
    title: "The Optimist",
    blurb:
      "Hopeful and open to new things. Green aventurine — the stone of luck and growth — is a natural fit for you.",
  },
};

const ORDER: StoneKey[] = ["pearl", "agate", "jasper", "aventurine"];

// Gradient tuned to each stone's real colour, used for the result title text.
const STONE_GRADIENT: Record<StoneKey, string> = {
  pearl: "linear-gradient(90deg, #b8a4d9, #8fb3d9)",
  agate: "linear-gradient(90deg, #e29aa0, #b89bd6)",
  jasper: "linear-gradient(90deg, #cf946e, #9c6d7e)",
  aventurine: "linear-gradient(90deg, #7fc39a, #5fa6c9)",
};

const QUESTIONS: { q: string; options: { label: string; stone: StoneKey }[] }[] = [
  {
    q: "Your ideal way to recharge?",
    options: [
      { label: "A quiet evening with a good book", stone: "pearl" },
      { label: "A slow morning, everything in its place", stone: "agate" },
      { label: "Cooking or crafting with your hands", stone: "jasper" },
      { label: "A walk somewhere green and wild", stone: "aventurine" },
    ],
  },
  {
    q: "Pick a colour that feels like you",
    options: [
      { label: "Soft ivory & moonlight", stone: "pearl" },
      { label: "Banded blush & grey", stone: "agate" },
      { label: "Warm terracotta & sand", stone: "jasper" },
      { label: "Fresh sage green", stone: "aventurine" },
    ],
  },
  {
    q: "Friends come to you for…",
    options: [
      { label: "Calm, level-headed advice", stone: "pearl" },
      { label: "Balance and a sense of stability", stone: "agate" },
      { label: "Warmth and encouragement", stone: "jasper" },
      { label: "Optimism and fresh ideas", stone: "aventurine" },
    ],
  },
  {
    q: "What do you want from a piece of jewellery?",
    options: [
      { label: "Timeless elegance", stone: "pearl" },
      { label: "A sense of protection & harmony", stone: "agate" },
      { label: "Comfort and grounding", stone: "jasper" },
      { label: "A little luck and possibility", stone: "aventurine" },
    ],
  },
  {
    q: "Choose a word to carry with you",
    options: [
      { label: "Serenity", stone: "pearl" },
      { label: "Balance", stone: "agate" },
      { label: "Strength", stone: "jasper" },
      { label: "Hope", stone: "aventurine" },
    ],
  },
];

export default function StoneQuiz({ products = [] as Card[] }: { products?: Card[] }) {
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [scores, setScores] = useState<Record<StoneKey, number>>({
    pearl: 0,
    agate: 0,
    jasper: 0,
    aventurine: 0,
  });

  const done = step >= QUESTIONS.length;

  const result = useMemo<StoneKey>(() => {
    let best: StoneKey = ORDER[0];
    for (const k of ORDER) if (scores[k] > scores[best]) best = k;
    return best;
  }, [scores]);

  const matches = useMemo(() => {
    const key = result;
    return products
      .filter((p) => `${p.name} ${p.plainDescription ?? ""}`.toLowerCase().includes(key))
      .slice(0, 3);
  }, [result, products, done]);

  // Random tilt (1–3° either direction) per option, regenerated each question.
  const rotations = useMemo(
    () => Array.from({ length: 4 }, () => 2 * Math.random() - 1),
    [step]
  );

  function choose(stone: StoneKey) {
    if (leaving) return; // ignore clicks mid-transition
    setLeaving(true); // play the staggered leave animation first
    window.setTimeout(() => {
      setScores((s) => ({ ...s, [stone]: s[stone] + 1 }));
      setStep((n) => n + 1);
      setLeaving(false);
    }, 400);
  }

  function restart() {
    setScores({ pearl: 0, agate: 0, jasper: 0, aventurine: 0 });
    setStep(0);
  }

  if (!done) {
    const current = QUESTIONS[step];
    return (
      <div className="quiz">
        <div className="quiz-progress">
          Question {step + 1} of {QUESTIONS.length}
          <span className="quiz-bar">
            <span style={{ width: `${(step / QUESTIONS.length) * 100}%` }} />
          </span>
        </div>
        <h3 className={"quiz-q" + (leaving ? " leaving" : "")} style={{ ["--i" as any]: 0 }}>
          {current.q}
        </h3>
        <div className="quiz-options">
          {current.options.map((o, i) => (
            <button
              key={o.label}
              className={"quiz-option" + (leaving ? " leaving" : "")}
              style={{ ["--rot" as any]: `${rotations[i]}deg`, ["--i" as any]: i + 1 }}
              onClick={() => choose(o.stone)}
            >
              {o.label}
            </button>
          ))}
        </div>
        <QuizStyles />
      </div>
    );
  }

  const stone = STONES[result];
  return (
    <div className="quiz">
      <div className="quiz-result">
        <span className="eyebrow">Your stone</span>
        <h3 className="quiz-result-title" style={{ backgroundImage: STONE_GRADIENT[result] }}>
          {stone.name}
        </h3>
        <p className="quiz-result-sub">{stone.title}</p>
        <p className="quiz-result-blurb">{stone.blurb}</p>

        {matches.length > 0 ? (
          <>
            <p className="quiz-picks-label">Pieces for you</p>
            <div className="product-grid quiz-picks">
              {matches.map((p) => (
                <a className="card" href={`/product/${p.slug}`} key={p.slug}>
                  <div className="card-media">
                    {p.img ? <img src={p.img} alt={p.name} /> : <div className="ph-block">Petal &amp; Stone</div>}
                  </div>
                  <div className="card-body">
                    <span className="card-name">{p.name}</span>
                    <span className="card-price">{p.priceText}</span>
                  </div>
                </a>
              ))}
            </div>
          </>
        ) : (
          <p className="quiz-result-blurb">
            We don't have {stone.name.toLowerCase()} pieces in stock right now — browse the full collection below.
          </p>
        )}

        <div className="quiz-actions">
          <a href="/shop" className="btn btn-primary">Shop the collection</a>
          <button className="btn btn-ghost" onClick={restart}>Retake the quiz</button>
        </div>
      </div>
      <QuizStyles />
    </div>
  );
}

function QuizStyles() {
  return (
    <style>{`
      .quiz { max-width: 720px; margin: 0 auto; }
      .quiz-progress { font-weight: 800; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1.5px; color: var(--ink-soft); display: flex; align-items: center; gap: 14px; margin-bottom: 22px; }
      .quiz-bar { flex: 1; height: 8px; background: #fff; border: var(--border); position: relative; overflow: hidden; }
      .quiz-bar > span { position: absolute; left: 0; top: 0; bottom: 0; background: var(--accent); transition: width 0.3s ease; }
      .quiz-q { font-size: 2rem; margin: 0 0 24px; }
      .quiz-options { display: flex; flex-direction: column; gap: 14px; }
      .quiz-option {
        text-align: left; background: #fff; border: var(--border); border-radius: 0;
        padding: 18px 20px; font-family: var(--font-body); font-weight: 700; font-size: 1.05rem;
        color: var(--ink); cursor: pointer;
        box-shadow: 6px 6px 0 var(--ink);
        transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.15s ease, color 0.15s ease;
      }
      /* Random per-option tilt (via --rot from JS); straightens + "presses" on hover. */
      .quiz-option { transform: rotate(var(--rot, 0deg)); }
      .quiz-option:hover {
        transform: translate(4px, 4px) rotate(0deg);
        box-shadow: 2px 2px 0 var(--ink);
        background: var(--accent); color: #fff;
      }
      .quiz-option:active { transform: translate(6px, 6px) rotate(0deg); box-shadow: 0 0 0 var(--ink); }

      /* Staggered enter / leave — question first (--i:0), then options (--i:1..4). */
      .quiz-q, .quiz-option {
        animation: quizIn 0.4s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
        animation-delay: calc(var(--i, 0) * 0.07s);
      }
      .quiz-q.leaving, .quiz-option.leaving {
        animation: quizOut 0.25s ease forwards;
        animation-delay: calc(var(--i, 0) * 0.04s);
      }
      @keyframes quizIn {
        from { opacity: 0; transform: translateY(16px) rotate(var(--rot, 0deg)); }
        to   { opacity: 1; transform: translateY(0) rotate(var(--rot, 0deg)); }
      }
      @keyframes quizOut {
        from { opacity: 1; transform: translateY(0) rotate(var(--rot, 0deg)); }
        to   { opacity: 0; transform: translateY(-16px) rotate(var(--rot, 0deg)); }
      }
      @media (prefers-reduced-motion: reduce) {
        .quiz-q, .quiz-option, .quiz-result, .quiz-result > * { animation: none; }
      }
      /* Comic-style result panel: thick border, hard offset shadow, pops in. */
      .quiz-result {
        text-align: center;
        background: #fff;
        border: var(--border);
        box-shadow: 10px 10px 0 var(--ink);
        padding: 42px 34px;
        animation: cardPop 0.42s cubic-bezier(0.2, 0.8, 0.25, 1) backwards;
      }
      @keyframes cardPop {
        from { opacity: 0; transform: scale(0.9) rotate(-2deg); }
        to   { opacity: 1; transform: scale(1) rotate(0deg); }
      }
      /* Staggered reveal of the result contents. */
      .quiz-result > * { animation: quizIn 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) backwards; animation-delay: 0.05s; }
      .quiz-result > *:nth-child(2) { animation-delay: 0.12s; }
      .quiz-result > *:nth-child(3) { animation-delay: 0.19s; }
      .quiz-result > *:nth-child(4) { animation-delay: 0.26s; }
      .quiz-result > *:nth-child(5) { animation-delay: 0.33s; }
      .quiz-result > *:nth-child(6) { animation-delay: 0.40s; }
      .quiz-result-title {
        font-size: 2.6rem; margin: 10px 0 4px;
        background-size: 100%;
        -webkit-background-clip: text; background-clip: text;
        -webkit-text-fill-color: transparent; color: transparent;
      }
      .quiz-result-sub { font-weight: 800; color: var(--accent); text-transform: uppercase; letter-spacing: 2px; font-size: 0.9rem; margin: 0 0 18px; }
      .quiz-result-blurb { color: var(--ink-soft); font-size: 1.12rem; max-width: 560px; margin: 0 auto 30px; }
      .quiz-picks-label { font-weight: 800; text-transform: uppercase; letter-spacing: 2px; font-size: 0.8rem; color: var(--ink-soft); margin: 0 0 18px; }
      .quiz-picks { margin-bottom: 34px; }
      .quiz-actions { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
      @media (max-width: 560px) { .quiz-q { font-size: 1.5rem; } .quiz-result-title { font-size: 2rem; } }
    `}</style>
  );
}
